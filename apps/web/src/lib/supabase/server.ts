import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase Admin client (server-only)
 *
 * Use this ONLY in Next.js route handlers / server actions.
 *
 * Required env vars:
 * - SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY   (server secret; never expose to the client)
 *
 * Optional:
 * - SUPABASE_STORAGE_BUCKET     (default bucket name for uploads)
 *
 * Notes:
 * - Service role bypasses RLS. Keep it strictly on the server.
 * - This helper intentionally throws if env vars are missing.
 */

function requiredEnv(name: string): string {
  const v = process.env[name];
  if (!v || v.trim().length === 0) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return v;
}

export function getSupabaseAdminClient(): SupabaseClient {
  const url = requiredEnv("SUPABASE_URL");
  const serviceRoleKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");

  // For server routes, we don’t need cookie-based auth; this is admin usage.
  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function getDefaultStorageBucket(): string {
  return (
    process.env.SUPABASE_STORAGE_BUCKET?.trim() || "flyingdarkdev-generated"
  );
}

/**
 * Uploads bytes to Supabase Storage and returns a public URL if the bucket is public.
 *
 * If your bucket is private, you should generate signed URLs instead.
 */
export async function uploadToSupabaseStorage(args: {
  bucket?: string;
  path: string;
  bytes: ArrayBuffer | Uint8Array;
  contentType: string;
  cacheControl?: string;
  upsert?: boolean;
}): Promise<{
  bucket: string;
  path: string;
  publicUrl: string;
}> {
  const client = getSupabaseAdminClient();
  const bucket = args.bucket ?? getDefaultStorageBucket();

  const data =
    args.bytes instanceof Uint8Array ? args.bytes : new Uint8Array(args.bytes);

  const { error } = await client.storage.from(bucket).upload(args.path, data, {
    contentType: args.contentType,
    cacheControl: args.cacheControl ?? "3600",
    upsert: args.upsert ?? true,
  });

  if (error) {
    throw new Error(`Supabase Storage upload failed: ${error.message}`);
  }

  const { data: pub } = client.storage.from(bucket).getPublicUrl(args.path);
  const publicUrl = pub?.publicUrl;

  if (!publicUrl) {
    throw new Error("Failed to compute public URL for uploaded object");
  }

  return { bucket, path: args.path, publicUrl };
}

/**
 * Generates a signed URL for private buckets.
 */
export async function createSignedUrl(args: {
  bucket?: string;
  path: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const client = getSupabaseAdminClient();
  const bucket = args.bucket ?? getDefaultStorageBucket();

  const { data, error } = await client.storage
    .from(bucket)
    .createSignedUrl(args.path, args.expiresInSeconds ?? 60 * 60);

  if (error) throw new Error(`Failed to create signed URL: ${error.message}`);
  if (!data?.signedUrl) throw new Error("No signedUrl returned from Supabase");

  return data.signedUrl;
}
