import type { TimelineElement, TimelineTrack } from "@/types/timeline";
import type { MediaFile } from "@/types/media";
import type { BlurIntensity } from "@/types/project";
import { videoCache } from "./video-cache";
import { drawCssBackground } from "./canvas-gradients";

type DrawFn = (ctx: CanvasRenderingContext2D) => void;

type MediaClipElement = TimelineElement & { type: "media" };

type ActiveMediaClip = {
  track: TimelineTrack;
  element: MediaClipElement;
  mediaItem: MediaFile | null;
  start: number;
  end: number;
};

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  if (v < 0) return 0;
  if (v > 1) return 1;
  return v;
}

function easeInOut(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
}

function getElementEndTime(element: TimelineElement): number {
  return (
    element.startTime +
    (element.duration - (element.trimStart ?? 0) - (element.trimEnd ?? 0))
  );
}

function getMediaItemForElement(
  element: MediaClipElement,
  idToMedia: Map<string, MediaFile>
): MediaFile | null {
  return element.mediaId === "test"
    ? null
    : idToMedia.get(element.mediaId) || null;
}

function getActiveMediaClipAtTime(params: {
  tracks: TimelineTrack[];
  time: number;
  idToMedia: Map<string, MediaFile>;
}): ActiveMediaClip | null {
  const { tracks, time, idToMedia } = params;

  // Top-most media element should win: iterate tracks from top to bottom.
  for (let t = tracks.length - 1; t >= 0; t -= 1) {
    const track = tracks[t];
    if (track.type !== "media") continue;

    // If multiple elements overlap, take the last one (top-most within track).
    for (let i = track.elements.length - 1; i >= 0; i -= 1) {
      const e = track.elements[i];
      if (e.hidden) continue;
      if (e.type !== "media") continue;

      const start = e.startTime;
      const end = getElementEndTime(e);
      if (time >= start && time < end) {
        const element = e as MediaClipElement;
        return {
          track,
          element,
          mediaItem: getMediaItemForElement(element, idToMedia),
          start,
          end,
        };
      }
    }
  }

  return null;
}

function findNextMediaClipInSameTrack(params: {
  track: TimelineTrack;
  element: MediaClipElement;
}): { element: MediaClipElement; start: number; end: number } | null {
  const { track, element } = params;
  const end = getElementEndTime(element);

  // Next clip = the earliest media element that starts after this clip's start and is not itself.
  // We don't require exact adjacency; overlap-crossfade uses the next element's actual start.
  const candidates = track.elements
    .filter((e) => !e.hidden && e.type === "media" && e.id !== element.id)
    .map((e) => e as MediaClipElement)
    .filter((e) => e.startTime >= element.startTime - 1e-6)
    .sort((a, b) => a.startTime - b.startTime);

  // Find the first that begins at/after this clip ends OR simply the next in time.
  const next =
    candidates.find((c) => c.startTime >= end - 1e-6) ??
    candidates.find((c) => c.startTime > element.startTime + 1e-6);
  if (!next) return null;

  return { element: next, start: next.startTime, end: getElementEndTime(next) };
}

async function getDrawableFrame(params: {
  element: TimelineElement;
  time: number;
  idToMedia: Map<string, MediaFile>;
  canvasWidth: number;
  canvasHeight: number;
}): Promise<DrawFn | null> {
  const { element, time, idToMedia, canvasWidth, canvasHeight } = params;

  if (element.type !== "media") return null;
  const mediaItem =
    element.mediaId === "test" ? null : idToMedia.get(element.mediaId) || null;
  if (!mediaItem) return null;

  // Helper: draw as "contain"
  const computeDrawRect = (mediaW: number, mediaH: number) => {
    const w = Math.max(1, mediaW || canvasWidth);
    const h = Math.max(1, mediaH || canvasHeight);
    const containScale = Math.min(canvasWidth / w, canvasHeight / h);
    const drawW = w * containScale;
    const drawH = h * containScale;
    const drawX = (canvasWidth - drawW) / 2;
    const drawY = (canvasHeight - drawH) / 2;
    return { drawX, drawY, drawW, drawH };
  };

  if (mediaItem.type === "video") {
    const localTime = time - element.startTime + (element.trimStart ?? 0);
    const frame = await videoCache.getFrameAt(
      mediaItem.id,
      mediaItem.file,
      Math.max(0, localTime)
    );
    if (!frame) return null;

    const { drawX, drawY, drawW, drawH } = computeDrawRect(
      mediaItem.width || canvasWidth,
      mediaItem.height || canvasHeight
    );

    return (ctx) => {
      ctx.drawImage(frame.canvas, drawX, drawY, drawW, drawH);
    };
  }

  if (mediaItem.type === "image") {
    // Use existing image cache from this module (declared later in file).
    // This function is hoisted; `getImageElement` exists by the time it's called.
    const img = await getImageElement(mediaItem);

    const { drawX, drawY, drawW, drawH } = computeDrawRect(
      mediaItem.width || img.naturalWidth || canvasWidth,
      mediaItem.height || img.naturalHeight || canvasHeight
    );

    return (ctx) => {
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    };
  }

  return null;
}

function applyCenteredTransform(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fn: () => void
) {
  ctx.save();
  ctx.translate(w / 2, h / 2);
  fn();
  ctx.restore();
}

function drawFadeTransition(
  ctx: CanvasRenderingContext2D,
  fromDraw: DrawFn,
  toDraw: DrawFn,
  p: number
) {
  const prog = clamp01(p);
  ctx.save();
  ctx.globalAlpha = 1;
  fromDraw(ctx);
  ctx.globalAlpha = prog;
  toDraw(ctx);
  ctx.restore();
}

function drawCircleTransition(
  ctx: CanvasRenderingContext2D,
  fromDraw: DrawFn,
  toDraw: DrawFn,
  p: number,
  w: number,
  h: number
) {
  const prog = easeInOut(p);
  fromDraw(ctx);

  // Reveal the "to" with expanding circle.
  const maxR = Math.sqrt((w / 2) ** 2 + (h / 2) ** 2);
  const r = maxR * prog;

  ctx.save();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
  ctx.clip();
  toDraw(ctx);
  ctx.restore();
}

function drawRectangleTransition(
  ctx: CanvasRenderingContext2D,
  fromDraw: DrawFn,
  toDraw: DrawFn,
  p: number,
  w: number,
  h: number
) {
  const prog = easeInOut(p);
  fromDraw(ctx);

  const rw = w * prog;
  const rh = h * prog;
  const x = (w - rw) / 2;
  const y = (h - rh) / 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, rw, rh);
  ctx.clip();
  toDraw(ctx);
  ctx.restore();
}

function drawStarTransition(
  ctx: CanvasRenderingContext2D,
  fromDraw: DrawFn,
  toDraw: DrawFn,
  p: number,
  w: number,
  h: number
) {
  const prog = easeInOut(p);
  fromDraw(ctx);

  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.min(w, h) * 0.55;
  const outerR = maxR * prog;
  const innerR = outerR * 0.45;

  const points = 5;
  const step = Math.PI / points;

  ctx.save();
  ctx.beginPath();
  let rot = -Math.PI / 2;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(rot) * r;
    const y = cy + Math.sin(rot) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
    rot += step;
  }
  ctx.closePath();
  ctx.clip();
  toDraw(ctx);
  ctx.restore();
}

function drawClockWipeTransition(
  ctx: CanvasRenderingContext2D,
  fromDraw: DrawFn,
  toDraw: DrawFn,
  p: number,
  w: number,
  h: number
) {
  const prog = clamp01(p);
  fromDraw(ctx);

  const cx = w / 2;
  const cy = h / 2;
  const r = Math.sqrt((w / 2) ** 2 + (h / 2) ** 2);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog, false);
  ctx.closePath();
  ctx.clip();
  toDraw(ctx);
  ctx.restore();
}

function drawFlipTransition(
  ctx: CanvasRenderingContext2D,
  fromDraw: DrawFn,
  toDraw: DrawFn,
  p: number,
  w: number,
  h: number
) {
  // Simple 3D-ish flip approximation: scaleX with mid-swap.
  const prog = clamp01(p);
  const s = Math.cos(prog * Math.PI); // 1 -> -1
  const absS = Math.abs(s);

  applyCenteredTransform(ctx, w, h, () => {
    ctx.scale(absS, 1);
    if (prog < 0.5) {
      fromDraw(ctx);
    } else {
      toDraw(ctx);
    }
  });
}

function drawSlideTransition(
  ctx: CanvasRenderingContext2D,
  fromDraw: DrawFn,
  toDraw: DrawFn,
  p: number,
  direction: string,
  w: number,
  h: number
) {
  const prog = clamp01(p);
  const dx =
    direction === "from-left" ? -w : direction === "from-right" ? w : 0;
  const dy =
    direction === "from-top" ? -h : direction === "from-bottom" ? h : 0;

  // "to" comes in, "from" goes out
  ctx.save();
  ctx.translate(-dx * prog, -dy * prog);
  fromDraw(ctx);
  ctx.restore();

  ctx.save();
  ctx.translate(dx * (1 - prog), dy * (1 - prog));
  toDraw(ctx);
  ctx.restore();
}

function drawWipeTransition(
  ctx: CanvasRenderingContext2D,
  fromDraw: DrawFn,
  toDraw: DrawFn,
  p: number,
  direction: string,
  w: number,
  h: number
) {
  const prog = clamp01(p);

  // Draw base (from)
  ctx.save();
  fromDraw(ctx);
  ctx.restore();

  // Clip reveal for "to"
  ctx.save();
  ctx.beginPath();
  if (direction === "from-left") {
    ctx.rect(0, 0, w * prog, h);
  } else if (direction === "from-right") {
    ctx.rect(w * (1 - prog), 0, w * prog, h);
  } else if (direction === "from-top") {
    ctx.rect(0, 0, w, h * prog);
  } else if (direction === "from-bottom") {
    ctx.rect(0, h * (1 - prog), w, h * prog);
  } else {
    ctx.rect(0, 0, w * prog, h);
  }
  ctx.clip();
  toDraw(ctx);
  ctx.restore();
}

export interface RenderContext {
  ctx: CanvasRenderingContext2D;
  time: number;
  canvasWidth: number;
  canvasHeight: number;
  tracks: TimelineTrack[];
  mediaFiles: MediaFile[];
  backgroundColor?: string;
  backgroundType?: "color" | "blur";
  blurIntensity?: BlurIntensity;
  projectCanvasSize?: { width: number; height: number };
}

const imageElementCache = new Map<string, HTMLImageElement>();

async function getImageElement(
  mediaItem: MediaFile
): Promise<HTMLImageElement> {
  const cacheKey = mediaItem.id;
  const cached = imageElementCache.get(cacheKey);
  if (cached) return cached;
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Image load failed"));
    img.src = mediaItem.url || URL.createObjectURL(mediaItem.file);
  });
  imageElementCache.set(cacheKey, img);
  return img;
}

export async function renderTimelineFrame({
  ctx,
  time,
  canvasWidth,
  canvasHeight,
  tracks,
  mediaFiles,
  backgroundColor,
  backgroundType,
  blurIntensity,
  projectCanvasSize,
}: RenderContext): Promise<void> {
  // Background
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  if (
    backgroundColor &&
    backgroundColor !== "transparent" &&
    !backgroundColor.includes("gradient")
  ) {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }

  // If backgroundColor is a CSS gradient string, draw it
  if (backgroundColor && backgroundColor.includes("gradient")) {
    drawCssBackground(ctx, canvasWidth, canvasHeight, backgroundColor);
  }

  const scaleX = projectCanvasSize ? canvasWidth / projectCanvasSize.width : 1;
  const scaleY = projectCanvasSize
    ? canvasHeight / projectCanvasSize.height
    : 1;
  const idToMedia = new Map(mediaFiles.map((m) => [m.id, m] as const));

  // Collect active elements (used for text overlays and blur backgrounds).
  const active: Array<{
    track: TimelineTrack;
    element: TimelineTrack["elements"][number];
    mediaItem: MediaFile | null;
  }> = [];

  for (let t = tracks.length - 1; t >= 0; t -= 1) {
    const track = tracks[t];
    for (const element of track.elements) {
      if (element.hidden) continue;
      const elementStart = element.startTime;
      const elementEnd =
        element.startTime +
        (element.duration - element.trimStart - element.trimEnd);
      if (time >= elementStart && time < elementEnd) {
        let mediaItem: MediaFile | null = null;
        if (element.type === "media") {
          mediaItem =
            element.mediaId === "test"
              ? null
              : idToMedia.get(element.mediaId) || null;
        }
        active.push({ track, element, mediaItem });
      }
    }
  }

  // If background is set to blur, draw the active media as a blurred cover layer first
  if (backgroundType === "blur") {
    const blurPx = Math.max(0, blurIntensity ?? 8);
    // Find a suitable media element (video/image) among active elements
    const bgCandidate = active.find(({ element, mediaItem }) => {
      return (
        element.type === "media" &&
        mediaItem !== null &&
        (mediaItem.type === "video" || mediaItem.type === "image")
      );
    });
    if (bgCandidate && bgCandidate.mediaItem) {
      const { element, mediaItem } = bgCandidate;
      try {
        if (mediaItem.type === "video") {
          const localTime = time - element.startTime + element.trimStart;
          const frame = await videoCache.getFrameAt(
            mediaItem.id,
            mediaItem.file,
            Math.max(0, localTime)
          );
          if (frame) {
            const mediaW = Math.max(1, mediaItem.width || canvasWidth);
            const mediaH = Math.max(1, mediaItem.height || canvasHeight);
            const coverScale = Math.max(
              canvasWidth / mediaW,
              canvasHeight / mediaH
            );
            const drawW = mediaW * coverScale;
            const drawH = mediaH * coverScale;
            const drawX = (canvasWidth - drawW) / 2;
            const drawY = (canvasHeight - drawH) / 2;
            ctx.save();
            ctx.filter = `blur(${blurPx}px)`;
            ctx.drawImage(frame.canvas, drawX, drawY, drawW, drawH);
            ctx.restore();
          }
        } else if (mediaItem.type === "image") {
          const img = await getImageElement(mediaItem);
          const mediaW = Math.max(
            1,
            mediaItem.width || img.naturalWidth || canvasWidth
          );
          const mediaH = Math.max(
            1,
            mediaItem.height || img.naturalHeight || canvasHeight
          );
          const coverScale = Math.max(
            canvasWidth / mediaW,
            canvasHeight / mediaH
          );
          const drawW = mediaW * coverScale;
          const drawH = mediaH * coverScale;
          const drawX = (canvasWidth - drawW) / 2;
          const drawY = (canvasHeight - drawH) / 2;
          ctx.save();
          ctx.filter = `blur(${blurPx}px)`;
          ctx.drawImage(img, drawX, drawY, drawW, drawH);
          ctx.restore();
        }
      } catch {
        // Ignore background blur failures; foreground will still render
      }
    }
  }

  /**
   * Media rendering (ANY media track + overlap crossfade):
   *
   * - We find the top-most active media clip at `time` across ALL media tracks.
   * - If that clip has an `outTransition`, we blend it with the next clip on the SAME track.
   * - Overlap model (true crossfade):
   *   - The transition plays during the LAST `duration` seconds of clip A.
   *   - We blend with the FIRST `duration` seconds of clip B.
   *
   * This makes transitions visible even when clips are adjacent (no gap) and matches typical NLE behavior.
   */
  const activeTopMedia = getActiveMediaClipAtTime({ tracks, time, idToMedia });

  if (activeTopMedia && activeTopMedia.mediaItem) {
    const outT = activeTopMedia.element.outTransition;
    const hasTransition = outT && outT.kind !== "none" && outT.duration > 0;

    if (hasTransition) {
      const next = findNextMediaClipInSameTrack({
        track: activeTopMedia.track,
        element: activeTopMedia.element,
      });

      if (next) {
        const transitionDuration = Math.max(0.0001, outT!.duration);
        const transitionStart = Math.max(
          activeTopMedia.start,
          activeTopMedia.end - transitionDuration
        );
        const transitionEnd = activeTopMedia.end;

        if (time >= transitionStart && time < transitionEnd) {
          const p = clamp01((time - transitionStart) / transitionDuration);

          // Overlap local times:
          // - "from" uses current timeline time.
          // - "to" uses time mapped to the start of next clip.
          const toTime = next.start + (time - transitionStart);

          const fromDraw = await getDrawableFrame({
            element: activeTopMedia.element,
            time,
            idToMedia,
            canvasWidth,
            canvasHeight,
          });

          const toDraw = await getDrawableFrame({
            element: next.element,
            time: toTime,
            idToMedia,
            canvasWidth,
            canvasHeight,
          });

          if (fromDraw && toDraw) {
            switch (outT!.kind) {
              case "fade": {
                drawFadeTransition(ctx, fromDraw, toDraw, p);
                break;
              }
              case "slide": {
                const dir = outT!.direction ?? "from-right";
                drawSlideTransition(
                  ctx,
                  fromDraw,
                  toDraw,
                  p,
                  dir,
                  canvasWidth,
                  canvasHeight
                );
                break;
              }
              case "wipe": {
                const dir = outT!.direction ?? "from-right";
                drawWipeTransition(
                  ctx,
                  fromDraw,
                  toDraw,
                  p,
                  dir,
                  canvasWidth,
                  canvasHeight
                );
                break;
              }
              case "circle": {
                drawCircleTransition(
                  ctx,
                  fromDraw,
                  toDraw,
                  p,
                  canvasWidth,
                  canvasHeight
                );
                break;
              }
              case "rectangle": {
                drawRectangleTransition(
                  ctx,
                  fromDraw,
                  toDraw,
                  p,
                  canvasWidth,
                  canvasHeight
                );
                break;
              }
              case "star": {
                drawStarTransition(
                  ctx,
                  fromDraw,
                  toDraw,
                  p,
                  canvasWidth,
                  canvasHeight
                );
                break;
              }
              case "clockWipe": {
                drawClockWipeTransition(
                  ctx,
                  fromDraw,
                  toDraw,
                  p,
                  canvasWidth,
                  canvasHeight
                );
                break;
              }
              case "flip": {
                drawFlipTransition(
                  ctx,
                  fromDraw,
                  toDraw,
                  p,
                  canvasWidth,
                  canvasHeight
                );
                break;
              }
              default: {
                drawFadeTransition(ctx, fromDraw, toDraw, p);
                break;
              }
            }
          } else if (fromDraw) {
            fromDraw(ctx);
          } else if (toDraw) {
            toDraw(ctx);
          }
        } else {
          // Outside transition window: just render the active clip.
          const draw = await getDrawableFrame({
            element: activeTopMedia.element,
            time,
            idToMedia,
            canvasWidth,
            canvasHeight,
          });
          if (draw) draw(ctx);
        }
      } else {
        // No next clip: render the active clip.
        const draw = await getDrawableFrame({
          element: activeTopMedia.element,
          time,
          idToMedia,
          canvasWidth,
          canvasHeight,
        });
        if (draw) draw(ctx);
      }
    } else {
      // No transition: render the active clip.
      const draw = await getDrawableFrame({
        element: activeTopMedia.element,
        time,
        idToMedia,
        canvasWidth,
        canvasHeight,
      });
      if (draw) draw(ctx);
    }
  }

  // Render other active elements (text overlays etc) on top as before.
  for (const { element, mediaItem } of active) {
    // Skip the media element that we already rendered as the base layer above.
    if (
      activeTopMedia &&
      element.type === "media" &&
      element.id === activeTopMedia.element.id
    ) {
      continue;
    }

    if (element.type === "media" && mediaItem) {
      if (mediaItem.type === "video") {
        try {
          const localTime = time - element.startTime + element.trimStart;

          const frame = await videoCache.getFrameAt(
            mediaItem.id,
            mediaItem.file,
            localTime
          );
          if (!frame) continue;

          const mediaW = Math.max(1, mediaItem.width || canvasWidth);
          const mediaH = Math.max(1, mediaItem.height || canvasHeight);
          const containScale = Math.min(
            canvasWidth / mediaW,
            canvasHeight / mediaH
          );
          const drawW = mediaW * containScale;
          const drawH = mediaH * containScale;
          const drawX = (canvasWidth - drawW) / 2;
          const drawY = (canvasHeight - drawH) / 2;

          ctx.drawImage(frame.canvas, drawX, drawY, drawW, drawH);
        } catch (error) {
          console.warn(
            `Failed to render video frame for ${mediaItem.name}:`,
            error
          );
        }
      }
      if (mediaItem.type === "image") {
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error("Image load failed"));
          img.src = mediaItem.url || URL.createObjectURL(mediaItem.file);
        });
        const mediaW = Math.max(
          1,
          mediaItem.width || img.naturalWidth || canvasWidth
        );
        const mediaH = Math.max(
          1,
          mediaItem.height || img.naturalHeight || canvasHeight
        );
        const containScale = Math.min(
          canvasWidth / mediaW,
          canvasHeight / mediaH
        );
        const drawW = mediaW * containScale;
        const drawH = mediaH * containScale;
        const drawX = (canvasWidth - drawW) / 2;
        const drawY = (canvasHeight - drawH) / 2;
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
      }
    }
    if (element.type === "text") {
      const text = element;
      const posX = canvasWidth / 2 + text.x * scaleX;
      const posY = canvasHeight / 2 + text.y * scaleY;
      ctx.save();
      ctx.translate(posX, posY);
      ctx.rotate((text.rotation * Math.PI) / 180);
      ctx.globalAlpha = Math.max(0, Math.min(1, text.opacity));

      // Apply element scaling (defaults to 1 if missing)
      const elementScaleX = typeof text.scaleX === "number" ? text.scaleX : 1;
      const elementScaleY = typeof text.scaleY === "number" ? text.scaleY : 1;
      ctx.scale(elementScaleX, elementScaleY);

      // Keep font size in project-space scaling, then allow non-uniform scaling via ctx.scale above
      const px = text.fontSize * scaleX;
      const weight = text.fontWeight === "bold" ? "bold " : "";
      const style = text.fontStyle === "italic" ? "italic " : "";
      ctx.font = `${style}${weight}${px}px ${text.fontFamily}`;
      ctx.fillStyle = text.color;
      ctx.textAlign = text.textAlign as CanvasTextAlign;
      ctx.textBaseline = "middle";
      const metrics = ctx.measureText(text.content);
      const hasBoxMetrics =
        "actualBoundingBoxAscent" in metrics &&
        "actualBoundingBoxDescent" in metrics;
      const ascent = hasBoxMetrics
        ? (
            metrics as TextMetrics & {
              actualBoundingBoxAscent: number;
              actualBoundingBoxDescent: number;
            }
          ).actualBoundingBoxAscent
        : px * 0.8;
      const descent = hasBoxMetrics
        ? (
            metrics as TextMetrics & {
              actualBoundingBoxAscent: number;
              actualBoundingBoxDescent: number;
            }
          ).actualBoundingBoxDescent
        : px * 0.2;
      const textW = metrics.width;
      const textH = ascent + descent;
      // Padding is in the same local space as the scaled text (because ctx.scale is active)
      const padX = 8 * scaleX;
      const padY = 4 * scaleX;
      if (text.backgroundColor) {
        ctx.save();
        ctx.fillStyle = text.backgroundColor;
        let bgLeft = -textW / 2;
        if (ctx.textAlign === "left") bgLeft = 0;
        if (ctx.textAlign === "right") bgLeft = -textW;
        ctx.fillRect(
          bgLeft - padX,
          -textH / 2 - padY,
          textW + padX * 2,
          textH + padY * 2
        );
        ctx.restore();
      }
      ctx.fillText(text.content, 0, 0);
      ctx.restore();
    }
  }
}
