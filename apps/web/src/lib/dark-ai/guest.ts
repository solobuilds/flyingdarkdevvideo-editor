import { cookies } from "next/headers";
import { nanoid } from "nanoid";
import { db } from "@flyingdarkdev/db";
import { users } from "@flyingdarkdev/db";

/**
 * Guest user helper for Dark-Ai routes.
 *
 * Goal:
 * - Allow Dark-Ai chat/video endpoints to write rows to Postgres (Supabase)
 *   even when the user is not logged in yet.
 * - Persist a "guest user id" in an HTTP-only cookie so the same browser
 *   keeps the same user_id across requests.
 * - Ensure a matching row exists in `users` so FK constraints pass.
 *
 * Notes:
 * - This is intended for server-side Next.js route handlers only.
 * - Cookie is HTTP-only so the client can't read it (more secure).
 *
 * Assumptions about schema:
 * - There is a `users` table with primary key `id` (text).
 * - Inserting a minimal user row is acceptable (other columns are nullable
 *   or have defaults). If your schema requires more fields, adjust
 *   `ensureGuestUserRow()` accordingly.
 */

const GUEST_COOKIE_NAME = "flyingdarkdev_guest_id";
const GUEST_ID_PREFIX = "guest_";

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

function createGuestId(): string {
  // nanoid() is URL-safe and collision resistant.
  return `${GUEST_ID_PREFIX}${nanoid(24)}`;
}

/**
 * Reads/creates a guest id cookie and returns the guest user id.
 * This does NOT touch the DB; it's purely cookie/session identity.
 */
export async function getOrCreateGuestId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(GUEST_COOKIE_NAME)?.value;

  if (isNonEmptyString(existing) && existing.startsWith(GUEST_ID_PREFIX)) {
    return existing;
  }

  const nextId = createGuestId();

  // 180 days; adjust as needed.
  jar.set({
    name: GUEST_COOKIE_NAME,
    value: nextId,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });

  return nextId;
}

/**
 * Ensures a `users` row exists for this guest id so FK constraints pass.
 *
 * Implementation uses a "select then insert" pattern to avoid relying on
 * dialect-specific upsert helpers. This is fine for low contention.
 *
 * If you want fully race-safe behavior, switch to an UPSERT using your
 * DB driver / drizzle `onConflictDoNothing` if available in your setup.
 */
export async function ensureGuestUserRow(guestUserId: string): Promise<void> {
  if (!isNonEmptyString(guestUserId)) {
    throw new Error("guestUserId is required");
  }

  // `users` schema requires:
  // - id (PK)
  // - name (NOT NULL)
  // - email (NOT NULL, UNIQUE)
  //
  // We'll create deterministic guest values and use "on conflict do nothing"
  // so repeated calls are safe.
  const guestEmail = `${guestUserId}@guest.flyingdarkdev.local`;
  const guestName = "Guest";

  await db
    .insert(users)
    .values({
      id: guestUserId,
      name: guestName,
      email: guestEmail,
    })
    .onConflictDoNothing({
      target: users.id,
    });
}

/**
 * High-level convenience:
 * - create/get guest cookie id
 * - ensure a corresponding `users` row exists
 * - return the id to be used as userId for Dark-Ai tables
 */
export async function getOrCreateGuestUserId(): Promise<string> {
  const id = await getOrCreateGuestId();
  await ensureGuestUserRow(id);
  return id;
}
