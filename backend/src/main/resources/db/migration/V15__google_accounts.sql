ALTER TABLE app_users ADD COLUMN google_subject VARCHAR(255) UNIQUE;
ALTER TABLE app_users ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE app_users ADD CONSTRAINT ck_users_authentication_method CHECK (
    (google_subject IS NULL AND password_hash IS NOT NULL)
    OR (google_subject IS NOT NULL AND password_hash IS NULL)
);
