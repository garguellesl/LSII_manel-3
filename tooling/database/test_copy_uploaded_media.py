import csv
from pathlib import Path
import tempfile
import unittest

from copy_uploaded_media import MigrationError, digest, inspect_object, objects


VIDEO = "uploads/11111111-2222-3333-4444-555555555555/video.mp4"
THUMB = VIDEO.replace("video.mp4", "thumbnail.png")


class MemoryStorage:
    def __init__(self):
        self.hashes = {}
        self.writes = 0

    def digest(self, key):
        return self.hashes.get(key)

    def exists(self, key):
        return key in self.hashes

    def put(self, key, file, content_type):
        if key in self.hashes:
            raise AssertionError("Unexpected overwrite")
        self.hashes[key] = digest(file)
        self.writes += 1


class CopyUploadedMediaTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.store = Path(directory.name).resolve()
        self.file = self.store / VIDEO
        self.file.parent.mkdir(parents=True)
        self.file.write_bytes(b"mp4 contents")

    def test_inventory_checks_the_media_and_thumbnail_pair(self):
        inventory = self.store / "uploads.csv"
        with inventory.open("w", newline="", encoding="utf-8") as file:
            csv.writer(file).writerows([["media_path", "thumbnail_path"], [VIDEO, THUMB], [VIDEO, ""]])
        self.assertEqual(objects(inventory), sorted([VIDEO, THUMB]))
        with inventory.open("a", encoding="utf-8") as file:
            file.write(f"{VIDEO},../private.png\n")
        with self.assertRaises(MigrationError):
            objects(inventory)

    def test_dry_run_counts_bytes_without_writing(self):
        self.assertEqual(inspect_object(VIDEO, [self.store], None),
                         ("DISPONIBLE (12 bytes)", 12, False))
        self.assertTrue(inspect_object(THUMB, [self.store], None)[2])
        with self.file.open("wb") as file:
            file.truncate(50_000_001)
        self.assertTrue(inspect_object(VIDEO, [self.store], None)[2])

    def test_repeated_copy_preserves_objects_and_verifies_content(self):
        storage = MemoryStorage()
        for _ in range(2):
            self.assertEqual(inspect_object(VIDEO, [self.store], storage), ("VERIFICADO SHA-256", 0, False))
        self.assertEqual(storage.writes, 1)
        self.file.write_bytes(b"different original")
        self.assertTrue(inspect_object(VIDEO, [self.store], storage)[2])
        self.assertEqual(storage.writes, 1)

    def test_conflicting_local_copies_are_reported_before_upload(self):
        other = self.store / "another"
        (other / VIDEO).parent.mkdir(parents=True)
        (other / VIDEO).write_bytes(b"another copy")
        storage = MemoryStorage()
        with self.assertRaises(MigrationError):
            inspect_object(VIDEO, [self.store, other], storage)
        self.assertEqual(storage.writes, 0)


if __name__ == "__main__":
    unittest.main()
