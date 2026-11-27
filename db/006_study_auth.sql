BEGIN;

CREATE TABLE IF NOT EXISTS study.auth_user (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false,
  image text,
  "createdAt" timestamptz NOT NULL,
  "updatedAt" timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS study.auth_session (
  id text PRIMARY KEY,
  token text NOT NULL UNIQUE,
  "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz NOT NULL,
  "updatedAt" timestamptz NOT NULL,
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES study.auth_user(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS study_auth_session_user ON study.auth_session("userId");
CREATE TABLE IF NOT EXISTS study.auth_account (
  id text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES study.auth_user(id) ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz NOT NULL,
  "updatedAt" timestamptz NOT NULL,
  UNIQUE ("providerId", "accountId")
);
CREATE INDEX IF NOT EXISTS study_auth_account_user ON study.auth_account("userId");
CREATE TABLE IF NOT EXISTS study.auth_verification (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz NOT NULL,
  "updatedAt" timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS study_auth_verification_identifier ON study.auth_verification(identifier);

-- Delete the learner and its study data atomically with the account.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conrelid = 'study.learner'::regclass AND conname = 'study_learner_auth_user'
  ) THEN
    ALTER TABLE study.learner ADD CONSTRAINT study_learner_auth_user
      FOREIGN KEY (auth_subject) REFERENCES study.auth_user(id) ON DELETE CASCADE;
  END IF;
END
$$;

GRANT SELECT, INSERT, UPDATE, DELETE ON study.auth_user, study.auth_session, study.auth_account, study.auth_verification
TO history_timeline_study;

COMMIT;
