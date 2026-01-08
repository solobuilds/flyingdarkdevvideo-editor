export const maxDuration = 600;

import { NextResponse } from "next/server";
import { nanoid } from "nanoid";

import { env } from "@/env";
import { db } from "@flyingdarkdev/db";
import { darkAiVideoJobs, eq } from "@flyingdarkdev/db";
import { getOrCreateGuestUserId } from "@/lib/dark-ai/guest";
import { uploadToSupabaseStorage } from "@/lib/supabase/server";

/**
 * Dark-Ai Video Generator Job API (Hugging Face async + Supabase Storage)
 *
 * This endpoint:
 * 1) Creates a DB job entry (status: queued)
 * 2) If providerId === "huggingface", starts generation immediately (async polling)
 * 3) Uploads the resulting video bytes to Supabase Storage
 * 4) Updates DB job with status + outputUrl
 *
 * IMPORTANT:
 * - This runs inside a single request. For long-running generations, you should
 *   move this to a background worker/queue later.
 * - Other providers (google/stability/freepik) remain queued placeholders for now.
 *
 * POST body:
 * {
 *   "providerId": "huggingface" | "google" | "stability" | "freepik",
 *   "modelId": string,
 *   "prompt": string
 * }
 *
 * Response:
 * {
 *   "jobId": string,
 *   "status": "queued" | "processing" | "succeeded" | "failed",
 *   "outputUrl"?: string
 * }
 */

// Keep this in sync with your UI catalog.
type VideoProviderId = "huggingface" | "google" | "stability" | "freepik";

type CreateVideoJobBody = {
  providerId: VideoProviderId;
  modelId: string;
  prompt: string;
};

type VideoGeneratorResult =
  | { kind: "success"; bytes: Uint8Array; contentType: string }
  | { kind: "error"; message: string };

type HuggingFaceAsyncResult = { kind: "pending" } | VideoGeneratorResult;

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Calls Stability AI API for video generation.
 * If only prompt is provided, we first generate an image then convert to video.
 */
async function stabilityGenerateVideo(args: {
  apiKey: string;
  modelId: string;
  prompt: string;
  timeoutMs?: number;
}): Promise<VideoGeneratorResult> {
  try {
    // 1. Generate an image first (Core model)
    const t2iRes = await fetch(
      "https://api.stability.ai/v2beta/stable-image/generate/core",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${args.apiKey}`,
          Accept: "image/webp",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: args.prompt,
          output_format: "webp",
        }),
      }
    );

    if (!t2iRes.ok) {
      const err = await t2iRes.text();
      return { kind: "error", message: `Stability T2I failed: ${err}` };
    }

    const imageBlob = await t2iRes.blob();
    const formData = new FormData();
    formData.append("image", imageBlob);
    formData.append("seed", "0");
    formData.append("cfg_scale", "1.8");
    formData.append("motion_bucket_id", "127");

    // 2. Start Image-to-Video
    const i2vRes = await fetch(
      "https://api.stability.ai/v2beta/image-to-video",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${args.apiKey}`,
        },
        body: formData,
      }
    );

    if (!i2vRes.ok) {
      const err = await i2vRes.text();
      return { kind: "error", message: `Stability I2V start failed: ${err}` };
    }

    const { id: generationId } = (await i2vRes.json()) as { id: string };

    // 3. Polling for result
    const started = Date.now();
    const timeoutMs = args.timeoutMs ?? 5 * 1000 * 60; // 5 minutes

    while (Date.now() - started < timeoutMs) {
      const pollRes = await fetch(
        `https://api.stability.ai/v2beta/image-to-video/result/${generationId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${args.apiKey}`,
            Accept: "video/mp4",
          },
        }
      );

      if (pollRes.status === 202) {
        await sleep(5000);
        continue;
      }

      if (pollRes.ok) {
        const ab = await pollRes.arrayBuffer();
        return {
          kind: "success",
          bytes: new Uint8Array(ab),
          contentType: "video/mp4",
        };
      }

      const err = await pollRes.text();
      return { kind: "error", message: `Stability polling failed: ${err}` };
    }

    return { kind: "error", message: "Stability generation timed out" };
  } catch (err) {
    return {
      kind: "error",
      message: err instanceof Error ? err.message : "Stability error",
    };
  }
}

/**
 * Calls Freepik AI Video API (Async polling).
 */
async function freepikGenerateVideo(args: {
  apiKey: string;
  modelId: string;
  prompt: string;
  timeoutMs?: number;
}): Promise<VideoGeneratorResult> {
  try {
    // 1. Create task
    // Models like minimax-hailuo-02 support text-only if we omit image.
    const createRes = await fetch(
      `https://api.freepik.com/v1/ai/image-to-video/${args.modelId}`,
      {
        method: "POST",
        headers: {
          "x-freepik-api-key": args.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: args.prompt,
        }),
      }
    );

    if (!createRes.ok) {
      const err = await createRes.text();
      return { kind: "error", message: `Freepik task creation failed: ${err}` };
    }

    const { data } = (await createRes.json()) as {
      data: { task_id: string; status: string };
    };
    const taskId = data.task_id;

    // 2. Polling
    const started = Date.now();
    const timeoutMs = args.timeoutMs ?? 10 * 60 * 1000; // 10 minutes

    while (Date.now() - started < timeoutMs) {
      const statusRes = await fetch(
        `https://api.freepik.com/v1/ai/image-to-video/${args.modelId}/${taskId}`,
        {
          method: "GET",
          headers: { "x-freepik-api-key": args.apiKey },
        }
      );

      if (!statusRes.ok) {
        const err = await statusRes.text();
        return {
          kind: "error",
          message: `Freepik status check failed: ${err}`,
        };
      }

      const statusData = (await statusRes.json()) as {
        data: {
          status: "CREATED" | "PROCESSED" | "FAILED" | "IN_PROGRESS";
          base64?: string;
          url?: string;
        };
      };

      if (statusData.data.status === "PROCESSED") {
        if (statusData.data.url) {
          const videoRes = await fetch(statusData.data.url);
          const ab = await videoRes.arrayBuffer();
          return {
            kind: "success",
            bytes: new Uint8Array(ab),
            contentType: "video/mp4",
          };
        }
        return { kind: "error", message: "Freepik success but no URL" };
      }

      if (statusData.data.status === "FAILED") {
        return { kind: "error", message: "Freepik generation failed" };
      }

      await sleep(10_000);
    }

    return { kind: "error", message: "Freepik generation timed out" };
  } catch (err) {
    return {
      kind: "error",
      message: err instanceof Error ? err.message : "Freepik error",
    };
  }
}

/**
 * Calls Hugging Face Inference API for video generation.
 *
 * Notes:
 * - HF supports async behavior via 503 + `estimated_time`.
 * - Output format varies by model; many return video/mp4 or application/octet-stream.
 */
async function huggingFaceGenerateVideo(args: {
  apiKey: string;
  modelId: string;
  prompt: string;
  timeoutMs?: number;
}): Promise<HuggingFaceAsyncResult> {
  const timeoutMs = args.timeoutMs ?? 5 * 60 * 1000; // 5 minutes
  const started = Date.now();

  // Basic polling loop
  while (Date.now() - started < timeoutMs) {
    const res = await fetch(
      `https://router.huggingface.co/hf-inference/models/${args.modelId}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${args.apiKey}`,
          "Content-Type": "application/json",
          Accept: "video/mp4,application/octet-stream",
        },
        body: JSON.stringify({
          inputs: args.prompt,
          // Some models accept parameters; keep minimal and compatible.
          options: { wait_for_model: true },
        }),
      }
    );

    if (res.status === 503) {
      // Model loading / queued. HF often returns { estimated_time: number }
      let delayMs = 2000;
      try {
        const j = (await res.json()) as { estimated_time?: number };
        if (
          typeof j?.estimated_time === "number" &&
          Number.isFinite(j.estimated_time)
        ) {
          delayMs = Math.max(
            1000,
            Math.min(15_000, Math.round(j.estimated_time * 1000))
          );
        }
      } catch {
        // ignore
      }
      await sleep(delayMs);
      continue;
    }

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        kind: "error",
        message: text || `Hugging Face request failed (${res.status})`,
      };
    }

    const contentType =
      res.headers.get("content-type") || "application/octet-stream";
    const ab = await res.arrayBuffer();
    return { kind: "success", bytes: new Uint8Array(ab), contentType };
  }

  return { kind: "error", message: "Hugging Face generation timed out" };
}

function sanitizeText(v: unknown): string {
  if (typeof v !== "string") return "";
  return v.trim();
}

// Auth / identity:
// - For now, allow guest usage by issuing a persistent guest id cookie
//   and ensuring a matching `users` row exists in the DB.
// - Later, when you wire Better Auth session reading here, you can prefer
//   the real authenticated user id and fall back to guest.
async function getUserIdOrGuest(): Promise<string> {
  return getOrCreateGuestUserId();
}

function isVideoProviderId(v: unknown): v is VideoProviderId {
  return (
    v === "huggingface" ||
    v === "google" ||
    v === "stability" ||
    v === "freepik"
  );
}

function sseHeaders() {
  return {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  };
}

function sseEvent(event: string, data: string) {
  return `event: ${event}\ndata: ${data}\n\n`;
}

export async function POST(req: Request) {
  const userId = await getUserIdOrGuest();

  let body: CreateVideoJobBody;
  try {
    body = (await req.json()) as CreateVideoJobBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const providerId = body.providerId;
  const modelId = sanitizeText(body.modelId);
  const prompt = sanitizeText(body.prompt);

  if (!isVideoProviderId(providerId)) {
    return NextResponse.json(
      { error: "Unsupported provider" },
      { status: 400 }
    );
  }

  if (!modelId) {
    return NextResponse.json({ error: "modelId is required" }, { status: 400 });
  }

  if (!prompt) {
    return NextResponse.json({ error: "prompt is required" }, { status: 400 });
  }

  const jobId = nanoid();

  // Create job row
  await db.insert(darkAiVideoJobs).values({
    id: jobId,
    userId,
    prompt,
    provider: providerId,
    model: modelId,
    status: "processing",
    outputUrl: null,
    error: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const write = (event: string, data: any) => {
        controller.enqueue(
          encoder.encode(sseEvent(event, JSON.stringify(data)))
        );
      };

      try {
        write("progress", { percentage: 5, message: "Starting generation..." });

        let result: VideoGeneratorResult;

        if (providerId === "huggingface") {
          write("progress", {
            percentage: 15,
            message: "Calling Hugging Face...",
          });
          result = await huggingFaceGenerateVideo({
            apiKey: env.HUGGINGFACE_API_KEY,
            modelId,
            prompt,
          });
        } else if (providerId === "stability") {
          write("progress", {
            percentage: 15,
            message: "Calling Stability AI...",
          });
          result = await stabilityGenerateVideo({
            apiKey: env.STABILITY_API_KEY,
            modelId,
            prompt,
          });
        } else if (providerId === "freepik") {
          write("progress", { percentage: 15, message: "Calling Freepik..." });
          result = await freepikGenerateVideo({
            apiKey: env.FREEPIK_API_KEY,
            modelId,
            prompt,
          });
        } else {
          throw new Error("Provider not implemented");
        }

        if (result.kind === "error") {
          throw new Error(result.message);
        }

        write("progress", { percentage: 80, message: "Uploading result..." });

        const objectPath = `dark-ai/video/${userId}/${jobId}.mp4`;
        const uploaded = await uploadToSupabaseStorage({
          path: objectPath,
          bytes: result.bytes,
          contentType: result.contentType || "video/mp4",
        });

        await db
          .update(darkAiVideoJobs)
          .set({
            status: "succeeded",
            outputUrl: uploaded.publicUrl,
            error: null,
            updatedAt: new Date(),
          })
          .where(eq(darkAiVideoJobs.id, jobId));

        write("progress", { percentage: 100, message: "Done!" });
        write("success", {
          jobId,
          status: "succeeded",
          outputUrl: uploaded.publicUrl,
        });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Video generation failed";
        await db
          .update(darkAiVideoJobs)
          .set({
            status: "failed",
            error: msg,
            updatedAt: new Date(),
          })
          .where(eq(darkAiVideoJobs.id, jobId))
          .catch(() => {});

        write("error", { jobId, status: "failed", error: msg });
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(stream, { headers: sseHeaders() });
}

/**
 * Optional: A tiny list endpoint (useful for UI polling).
 * GET /api/dark-ai/video?jobId=...
 *
 * Not implemented because you asked specifically to "create DB job entries".
 * Add this later if you want a job status UI.
 */
