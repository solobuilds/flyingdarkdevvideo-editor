-- Migration: 0002_dark_ai.sql
-- Add Dark-Ai tables:
-- - dark_ai_chat_threads
-- - dark_ai_chat_messages
-- - dark_ai_video_jobs

-- NOTE:
-- These tables are created to match the Drizzle schema added in `packages/db/src/schema.ts`.
-- They assume the `users` table already exists.

CREATE TABLE IF NOT EXISTS "dark_ai_chat_threads" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
  "title" text,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "dark_ai_chat_messages" (
  "id" text PRIMARY KEY NOT NULL,
  "thread_id" text NOT NULL REFERENCES "dark_ai_chat_threads" ("id") ON DELETE CASCADE,
  "role" text NOT NULL,
  "content" text NOT NULL,
  "provider" text NOT NULL,
  "model" text,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "dark_ai_video_jobs" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
  "prompt" text NOT NULL,
  "provider" text NOT NULL,
  "model" text,
  "status" text NOT NULL,
  "output_url" text,
  "error" text,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

-- Helpful indexes
CREATE INDEX IF NOT EXISTS "dark_ai_chat_threads_user_id_idx"
  ON "dark_ai_chat_threads" ("user_id");

CREATE INDEX IF NOT EXISTS "dark_ai_chat_messages_thread_id_idx"
  ON "dark_ai_chat_messages" ("thread_id");

CREATE INDEX IF NOT EXISTS "dark_ai_video_jobs_user_id_idx"
  ON "dark_ai_video_jobs" ("user_id");
