import { NextResponse } from "next/server";

/**
 * Download proxy for generated videos.
 *
 * Why this exists:
 * - Your app stores project media locally (IndexedDB + OPFS).
 * - The backend stores generated video output as a URL (e.g., Supabase Storage public URL).
 * - Browsers often block direct cross-origin fetches or make it hard to preserve headers.
 * - This route fetches the remote video server-side and streams it back to the client
 *   from the same origin, so the client can safely `fetch()` it and then import into OPFS.
 *
 * Usage:
 * GET /api/dark-ai/video/download?url=<encoded-url>
 *
 * Security notes:
 * - This is a proxy; you should restrict allowed hosts in production.
 * - By default we allow only Supabase Storage (based on SUPABASE_URL) plus localhost.
 * - If you need more, extend `isAllowedUrl()`.
 */

export const runtime = "nodejs";

function badRequest(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function isAllowedUrl(u: URL): boolean {
  // Only allow http(s)
  if (u.protocol !== "https:" && u.protocol !== "http:") return false;

  const host = u.host.toLowerCase();

  // Allow local dev (optional)
  if (host.startsWith("localhost:") || host === "localhost") return true;
  if (host.startsWith("127.0.0.1:") || host === "127.0.0.1") return true;

  // Allow Supabase project host if SUPABASE_URL is configured
  const supabaseUrl = process.env.SUPABASE_URL;
  if (supabaseUrl) {
    try {
      const su = new URL(supabaseUrl);
      if (su.host.toLowerCase() === host) return true;

      // Supabase Storage public URLs are typically under the same project host,
      // e.g. https://<project>.supabase.co/storage/v1/object/public/<bucket>/<path>
      // so matching host is enough.
    } catch {
      // ignore invalid env
    }
  }

  return false;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const raw = searchParams.get("url");

  if (!raw) return badRequest("Missing required query param: url");

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return badRequest("Invalid url");
  }

  if (!isAllowedUrl(target)) {
    return badRequest("URL host is not allowed", 403);
  }

  // Fetch the remote video
  const upstream = await fetch(target.toString(), {
    method: "GET",
    // Avoid forwarding user cookies anywhere
    headers: {
      Accept: "video/*,application/octet-stream",
    },
    // Next.js fetch caching: ensure we always pass through
    cache: "no-store",
  });

  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text().catch(() => "");
    return badRequest(
      text || `Failed to download (${upstream.status})`,
      upstream.status >= 400 ? upstream.status : 502
    );
  }

  // Preserve content-type if present; default to video/mp4
  const contentType =
    upstream.headers.get("content-type")?.split(";")[0]?.trim() || "video/mp4";

  // Preserve content-length if present (helps progress UI)
  const contentLength = upstream.headers.get("content-length");

  const headers = new Headers();
  headers.set("Content-Type", contentType);
  headers.set("Cache-Control", "no-store");
  if (contentLength) headers.set("Content-Length", contentLength);

  // Helpful header so the browser treats it as a downloadable blob
  // (client can still fetch it as arrayBuffer/blob)
  const filename = "generated.mp4";
  headers.set("Content-Disposition", `inline; filename="${filename}"`);

  return new NextResponse(upstream.body, { status: 200, headers });
}
