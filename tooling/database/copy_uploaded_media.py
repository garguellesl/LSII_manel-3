"""Inventory or copy published ProTube uploads into the private Supabase bucket."""
import argparse
import csv
import hashlib
import http.client
import json
import re
from pathlib import Path
import subprocess
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
VIDEO = re.compile(r"uploads/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}/video\.mp4")
TYPES = {"video.mp4": ("video/mp4", 50_000_000), "thumbnail.jpg": ("image/jpeg", 5 * 1024**2),
         "thumbnail.png": ("image/png", 5 * 1024**2)}


class MigrationError(Exception):
    pass


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class Storage:
    def __init__(self, environment):
        match = re.fullmatch(r"[^.]+\.([a-z0-9]{20})", environment.get("ENV_PROTUBE_DB_USER", ""))
        if not match:
            raise MigrationError("Se necesita un usuario del Session pooler (rol.referencia).")
        self.base = f"https://{match[1]}.supabase.co"
        self.key = environment["SUPABASE_PUBLISHABLE_KEY"]
        self.password = environment["SUPABASE_STORAGE_PASSWORD"]
        self.token = None
        self.opener = urllib.request.build_opener(NoRedirect())

    def request(self, method, path, *, data=None, headers=None, authenticated=True):
        if authenticated and self.token is None:
            payload = json.dumps({"email": "protube-storage@protube.local", "password": self.password}).encode()
            with self.request("POST", "/auth/v1/token?grant_type=password", data=payload,
                              headers={"Content-Type": "application/json"}, authenticated=False) as response:
                self.token = json.load(response)["access_token"]
        request_headers = {"apikey": self.key, **(headers or {})}
        if authenticated:
            request_headers["Authorization"] = f"Bearer {self.token}"
        try:
            return self.opener.open(urllib.request.Request(
                self.base + path, method=method, data=data, headers=request_headers), timeout=60)
        except urllib.error.HTTPError as error:
            status = error.code
            try:
                payload = json.loads(error.read(4096))
                code = payload.get("code", payload.get("error")) if isinstance(payload, dict) else None
            except (ValueError, OSError):
                code = None
            finally:
                error.close()
            if authenticated and method in ("GET", "HEAD") and (status == 404 or code == "NoSuchKey"):
                return None
            if authenticated and method == "POST" and (status == 409 or code in ("Duplicate", "ResourceAlreadyExists")):
                return None
            raise MigrationError(f"Supabase respondió HTTP {status}.") from None

    def digest(self, key):
        response = self.request("GET", "/storage/v1/object/authenticated/protube-media/" + key)
        if response is None:
            return None
        with response:
            return hashlib.file_digest(response, "sha256").hexdigest()

    def exists(self, key):
        response = self.request("HEAD", "/storage/v1/object/authenticated/protube-media/" + key)
        if response is None:
            return False
        with response:
            return True

    def put(self, key, file, content_type):
        with file.open("rb") as source:
            response = self.request("POST", "/storage/v1/object/protube-media/" + key, data=source,
                                    headers={"Content-Type": content_type, "x-upsert": "false",
                                             "Content-Length": str(file.stat().st_size), "Cache-Control": "no-store"})
            if response is not None:
                response.close()


def compose_environment(env_file):
    result = subprocess.run(
        ["docker", "compose", "--env-file", str(env_file), "-f", str(ROOT / "compose.yaml"),
         "config", "--format", "json"], cwd=ROOT, capture_output=True, check=False)
    if result.returncode:
        raise MigrationError("Completa el .env y valida con docker compose config --quiet.")
    environment = json.loads(result.stdout)["services"]["app"]["environment"]
    # Compose's rendered configuration escapes literal dollar signs for reuse as input.
    return {key: value.replace("$$", "$") for key, value in environment.items()}


def objects(inventory):
    with inventory.open(encoding="utf-8-sig", newline="") as source:
        rows = csv.DictReader(source)
        if not {"media_path", "thumbnail_path"}.issubset(rows.fieldnames or ()):
            raise MigrationError("El CSV debe tener las columnas media_path y thumbnail_path.")
        paths = set()
        for row in rows:
            video = row["media_path"]
            if not video or not VIDEO.fullmatch(video):
                raise MigrationError("El CSV contiene una ruta de vídeo ajena a las subidas administradas.")
            paths.add(video)
            thumbnail = row["thumbnail_path"]
            if thumbnail:
                stem = video.removesuffix("video.mp4")
                if thumbnail not in (stem + "thumbnail.jpg", stem + "thumbnail.png"):
                    raise MigrationError("El CSV contiene una miniatura ajena a su vídeo.")
                paths.add(thumbnail)
        return sorted(paths)


def find_file(stores, key):
    candidates = []
    for store in stores:
        path = (store / key).resolve()
        if not path.is_relative_to(store):
            raise MigrationError("La ruta sale del directorio de medios.")
        if path.is_file():
            candidates.append(path)
    if len(candidates) > 1 and len({digest(file) for file in candidates}) > 1:
        raise MigrationError("Hay copias locales distintas del mismo archivo.")
    return candidates[0] if candidates else None


def digest(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def inspect_object(key, stores, storage):
    file = find_file(stores, key)
    if file is None:
        if storage and storage.exists(key):
            return "PRESENTE SIN ORIGINAL LOCAL PARA COMPARAR", 0, False
        return "SIN COPIA LOCAL" if storage is None else "FALTA", 0, True
    content_type, limit = TYPES[key.rsplit("/", 1)[1]]
    size = file.stat().st_size
    if size == 0 or size > limit:
        return f"TAMAÑO INCOMPATIBLE ({size} bytes)", 0, True
    if storage is None:
        return f"DISPONIBLE ({size} bytes)", size, False
    expected = digest(file)
    current = storage.digest(key)
    if current is None:
        storage.put(key, file, content_type)
        current = storage.digest(key)
    if current != expected:
        return "CONFLICTO O COPIA INCOMPLETA", 0, True
    return "VERIFICADO SHA-256", 0, False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--inventory", type=Path, required=True)
    parser.add_argument("--store", action="append", type=Path, required=True, help="Directory containing uploads/")
    parser.add_argument("--env-file", type=Path, default=ROOT / ".env")
    parser.add_argument("--apply", action="store_true", help="Copy missing objects and verify them")
    options = parser.parse_args()
    try:
        keys = objects(options.inventory)
        stores = [path.resolve(strict=True) for path in options.store]
        storage = Storage(compose_environment(options.env_file.resolve())) if options.apply else None
        total = count = failures = 0
        for key in keys:
            try:
                status, size, failed = inspect_object(key, stores, storage)
            except (MigrationError, OSError, ValueError, KeyError, http.client.HTTPException):
                status, size, failed = "ERROR DE ACCESO O DE VERIFICACIÓN", 0, True
            print(f"{status}  {key}")
            total += size
            count += 1
            failures += int(failed)
        print(f"Objetos: {count}. Incidencias: {failures}. Bytes de los candidatos locales: {total}.")
        return int(failures != 0)
    except (MigrationError, OSError, ValueError, KeyError, http.client.HTTPException):
        print("No se pudo completar el inventario o la configuración. Comprueba el CSV, el almacén y el .env.")
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
