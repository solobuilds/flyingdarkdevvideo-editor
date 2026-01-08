"use client";

import { useTimelineStore } from "@/stores/timeline-store";
import { TextElement, TimelineElement, TimelineTrack } from "@/types/timeline";
import { useMediaStore } from "@/stores/media-store";
import { MediaFile } from "@/types/media";
import { usePlaybackStore } from "@/stores/playback-store";
import { useEditorStore } from "@/stores/editor-store";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Play, Pause, Expand, SkipBack, SkipForward } from "lucide-react";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { renderTimelineFrame } from "@/lib/timeline-renderer";
import { cn } from "@/lib/utils";
import { formatTimeCode } from "@/lib/time";
import { EditableTimecode } from "@/components/ui/editable-timecode";
import { useFrameCache } from "@/hooks/use-frame-cache";
import { useSceneStore } from "@/stores/scene-store";
import { FPS_PRESETS } from "@/constants/timeline-constants";
import { useAspectRatio } from "@/hooks/use-aspect-ratio";
import {
  DEFAULT_CANVAS_SIZE,
  DEFAULT_FPS,
  useProjectStore,
} from "@/stores/project-store";
import { TextElementDragState } from "@/types/editor";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { LayoutGuideOverlay } from "./layout-guide-overlay";
import { Label } from "../ui/label";
import { SocialsIcon } from "../icons";
import { PLATFORM_LAYOUTS, type PlatformLayout } from "@/stores/editor-store";

type GroupOverlayRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  cx: number;
  cy: number;
  width: number;
  height: number;
};

type GroupRotateState = {
  isRotating: boolean;

  startClientX: number;
  startClientY: number;

  // group center in screen coords
  centerX: number;
  centerY: number;

  // starting angle relative to group center
  startAngleRad: number;

  // selection snapshot
  selectedAtStart: { trackId: string; elementId: string }[];

  // initial transforms at start
  initialByKey: Record<
    string,
    {
      x: number;
      y: number;
      rotation: number;
    }
  >;
};

function degToRad(deg: number) {
  return (deg * Math.PI) / 180;
}

function rotatedAabbHalfExtents(
  halfW: number,
  halfH: number,
  angleDeg: number
) {
  const theta = degToRad(angleDeg);
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  // AABB half-extents of a rotated rectangle
  const ex = Math.abs(halfW * cos) + Math.abs(halfH * sin);
  const ey = Math.abs(halfW * sin) + Math.abs(halfH * cos);
  return { ex, ey };
}

interface ActiveElement {
  element: TimelineElement;
  track: TimelineTrack;
  mediaItem: MediaFile | null;
}

type ResizeHandle = "nw" | "ne" | "sw" | "se";

type TextBounds = {
  // Bounds in project/canvas coordinates relative to the element origin (before translate),
  // with origin at the element's anchor point (0,0) AFTER rotation is applied.
  // We'll compute axis-aligned bounds in the element-local space, then transform for rotation.
  w: number;
  h: number;
  // background padding that the renderer uses (in the same local space)
  padX: number;
  padY: number;
  // anchor offsets based on textAlign (renderer draws at x=0 and adjusts background left)
  // For selection box we want the box centered on the rendered glyphs.
  // We'll compute left/top in local coordinates.
  left: number;
  top: number;
};

type ScreenRect = {
  left: number;
  top: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
  angleDeg: number;
};

type TextResizeState = {
  isResizing: boolean;
  handle: ResizeHandle | null;
  trackId: string | null;
  elementId: string | null;

  startClientX: number;
  startClientY: number;

  // element state at start (primary)
  initialScaleX: number;
  initialScaleY: number;
  initialRotation: number;

  // Multi-select scaling support (cache for stable deltas)
  selectedAtStart: { trackId: string; elementId: string }[];
  initialScalesByKey: Record<string, { scaleX: number; scaleY: number }>;
};

type GroupResizeState = {
  isResizing: boolean;
  handle: ResizeHandle | null;

  startClientX: number;
  startClientY: number;

  // group rect at start (screen coords)
  startLeft: number;
  startTop: number;
  startRight: number;
  startBottom: number;
  startWidth: number;
  startHeight: number;

  // selection snapshot
  selectedAtStart: { trackId: string; elementId: string }[];
  initialScalesByKey: Record<string, { scaleX: number; scaleY: number }>;
};

type TextRotateState = {
  isRotating: boolean;
  trackId: string | null;
  elementId: string | null;

  startClientX: number;
  startClientY: number;

  // element state at start
  initialRotation: number;
  // cached center in screen coords at start
  centerX: number;
  centerY: number;
  // starting angle relative to center
  startAngleRad: number;

  // Multi-select rotation support (cache for stable deltas)
  selectedAtStart: { trackId: string; elementId: string }[];
  initialRotationsByKey: Record<string, number>;
};

export function PreviewPanel() {
  const {
    tracks,
    getTotalDuration,
    updateTextElementLive,
    commitTextElementUpdate,
    selectedElements,
  } = useTimelineStore();
  const { mediaFiles } = useMediaStore();
  const { currentTime, toggle, setCurrentTime } = usePlaybackStore();
  const { isPlaying, volume, muted } = usePlaybackStore();
  const { activeProject } = useProjectStore();
  const { currentScene } = useSceneStore();
  const previewRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // A tiny scratch canvas for text measurement (selection overlay math)
  const measureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const { getCachedFrame, cacheFrame, invalidateCache, preRenderNearbyFrames } =
    useFrameCache();
  const lastFrameTimeRef = useRef(0);
  const renderSeqRef = useRef(0);
  const offscreenCanvasRef = useRef<OffscreenCanvas | HTMLCanvasElement | null>(
    null
  );

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioGainRef = useRef<GainNode | null>(null);
  const audioBuffersRef = useRef<Map<string, AudioBuffer>>(new Map());
  const playingSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  const [previewDimensions, setPreviewDimensions] = useState({
    width: 0,
    height: 0,
  });
  const [isExpanded, setIsExpanded] = useState(false);

  const canvasSize = activeProject?.canvasSize || DEFAULT_CANVAS_SIZE;
  const [dragState, setDragState] = useState<TextElementDragState>({
    isDragging: false,
    elementId: null,
    trackId: null,
    startX: 0,
    startY: 0,
    initialElementX: 0,
    initialElementY: 0,
    currentX: 0,
    currentY: 0,
    elementWidth: 0,
    elementHeight: 0,
  });

  const [resizeState, setResizeState] = useState<TextResizeState>({
    isResizing: false,
    handle: null,
    trackId: null,
    elementId: null,
    startClientX: 0,
    startClientY: 0,
    initialScaleX: 1,
    initialScaleY: 1,
    initialRotation: 0,
    selectedAtStart: [],
    initialScalesByKey: {},
  });

  const [groupResizeState, setGroupResizeState] = useState<GroupResizeState>({
    isResizing: false,
    handle: null,
    startClientX: 0,
    startClientY: 0,
    startLeft: 0,
    startTop: 0,
    startRight: 0,
    startBottom: 0,
    startWidth: 0,
    startHeight: 0,
    selectedAtStart: [],
    initialScalesByKey: {},
  });

  const [groupRotateState, setGroupRotateState] = useState<GroupRotateState>({
    isRotating: false,
    startClientX: 0,
    startClientY: 0,
    centerX: 0,
    centerY: 0,
    startAngleRad: 0,
    selectedAtStart: [],
    initialByKey: {},
  });

  const [rotateState, setRotateState] = useState<TextRotateState>({
    isRotating: false,
    trackId: null,
    elementId: null,
    startClientX: 0,
    startClientY: 0,
    initialRotation: 0,
    centerX: 0,
    centerY: 0,
    startAngleRad: 0,
    selectedAtStart: [],
    initialRotationsByKey: {},
  });

  // Lazily create the scratch canvas once
  useEffect(() => {
    if (!measureCanvasRef.current) {
      measureCanvasRef.current = document.createElement("canvas");
      measureCanvasRef.current.width = 2;
      measureCanvasRef.current.height = 2;
    }
  }, []);

  useEffect(() => {
    const updatePreviewSize = () => {
      if (!containerRef.current) return;

      let availableWidth, availableHeight;

      if (isExpanded) {
        const controlsHeight = 80;
        const marginSpace = 24;
        availableWidth = window.innerWidth - marginSpace;
        availableHeight = window.innerHeight - controlsHeight - marginSpace;
      } else {
        const container = containerRef.current.getBoundingClientRect();
        const computedStyle = getComputedStyle(containerRef.current);
        const paddingTop = parseFloat(computedStyle.paddingTop);
        const paddingBottom = parseFloat(computedStyle.paddingBottom);
        const paddingLeft = parseFloat(computedStyle.paddingLeft);
        const paddingRight = parseFloat(computedStyle.paddingRight);
        const gap = parseFloat(computedStyle.gap) || 16;
        const toolbar = containerRef.current.querySelector("[data-toolbar]");
        const toolbarHeight = toolbar
          ? toolbar.getBoundingClientRect().height
          : 0;

        availableWidth = container.width - paddingLeft - paddingRight;
        availableHeight =
          container.height -
          paddingTop -
          paddingBottom -
          toolbarHeight -
          (toolbarHeight > 0 ? gap : 0);
      }

      const targetRatio = canvasSize.width / canvasSize.height;
      const containerRatio = availableWidth / availableHeight;
      let width, height;

      if (containerRatio > targetRatio) {
        height = availableHeight * (isExpanded ? 0.95 : 1);
        width = height * targetRatio;
      } else {
        width = availableWidth * (isExpanded ? 0.95 : 1);
        height = width / targetRatio;
      }

      setPreviewDimensions({ width, height });
    };

    updatePreviewSize();
    const resizeObserver = new ResizeObserver(updatePreviewSize);
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }
    if (isExpanded) {
      window.addEventListener("resize", updatePreviewSize);
    }

    return () => {
      resizeObserver.disconnect();
      if (isExpanded) {
        window.removeEventListener("resize", updatePreviewSize);
      }
    };
  }, [canvasSize.width, canvasSize.height, isExpanded]);

  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isExpanded) {
        setIsExpanded(false);
      }
    };

    if (isExpanded) {
      document.addEventListener("keydown", handleEscapeKey);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.removeEventListener("keydown", handleEscapeKey);
      document.body.style.overflow = "";
    };
  }, [isExpanded]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (resizeState.isResizing) return;
      if (groupResizeState.isResizing) return;
      if (rotateState.isRotating) return;
      if (groupRotateState.isRotating) return;
      if (!dragState.isDragging) return;

      const deltaX = e.clientX - dragState.startX;
      const deltaY = e.clientY - dragState.startY;

      const scaleRatio = previewDimensions.width / canvasSize.width;

      // Compute the candidate new position for the primary dragged element
      const newX = dragState.initialElementX + deltaX / scaleRatio;
      const newY = dragState.initialElementY + deltaY / scaleRatio;

      const halfWidth = dragState.elementWidth / scaleRatio / 2;
      const halfHeight = dragState.elementHeight / scaleRatio / 2;

      const constrainedX = Math.max(
        -canvasSize.width / 2 + halfWidth,
        Math.min(canvasSize.width / 2 - halfWidth, newX)
      );
      const constrainedY = Math.max(
        -canvasSize.height / 2 + halfHeight,
        Math.min(canvasSize.height / 2 - halfHeight, newY)
      );

      setDragState((prev) => ({
        ...prev,
        currentX: constrainedX,
        currentY: constrainedY,
      }));

      if (!dragState.trackId || !dragState.elementId) return;

      // Delta in canvas/project coordinates (relative to drag start)
      const dxCanvas = constrainedX - dragState.initialElementX;
      const dyCanvas = constrainedY - dragState.initialElementY;

      // Multi-select move: apply the same delta to all selected text elements
      // (including the primary one). This supports group moves like other editors.
      const state = useTimelineStore.getState();
      const currentSelected = state.selectedElements;

      if (currentSelected.length > 1) {
        for (const sel of currentSelected) {
          const t = state.tracks.find((tr) => tr.id === sel.trackId);
          const el = t?.elements.find((x) => x.id === sel.elementId);
          if (!el || el.type !== "text") continue;

          // Move only elements that are currently active (visible) at currentTime
          const effectiveStart = el.startTime;
          const effectiveEnd =
            el.startTime + (el.duration - el.trimStart - el.trimEnd);

          if (!(currentTime >= effectiveStart && currentTime < effectiveEnd))
            continue;

          const text = el as TextElement;

          updateTextElementLive(sel.trackId, sel.elementId, {
            x: text.x + dxCanvas,
            y: text.y + dyCanvas,
          });
        }
      } else {
        // Single element move (existing behavior)
        updateTextElementLive(dragState.trackId, dragState.elementId, {
          x: constrainedX,
          y: constrainedY,
        });
      }
    };

    const handleMouseUp = () => {
      if (dragState.isDragging && dragState.trackId && dragState.elementId) {
        const state = useTimelineStore.getState();
        const currentSelected = state.selectedElements;

        if (currentSelected.length > 1) {
          // Commit a single history entry per element (still far less spammy than per-mousemove).
          // If you later want truly "single" history entry for the whole group, we'd need a grouped history API.
          for (const sel of currentSelected) {
            const t = state.tracks.find((tr) => tr.id === sel.trackId);
            const el = t?.elements.find((x) => x.id === sel.elementId);
            if (!el || el.type !== "text") continue;

            const effectiveStart = el.startTime;
            const effectiveEnd =
              el.startTime + (el.duration - el.trimStart - el.trimEnd);

            if (!(currentTime >= effectiveStart && currentTime < effectiveEnd))
              continue;

            const text = el as TextElement;

            commitTextElementUpdate(sel.trackId, sel.elementId, {
              x: text.x,
              y: text.y,
            });
          }
        } else {
          // Commit final drag position as a single history entry
          commitTextElementUpdate(dragState.trackId, dragState.elementId, {
            x: dragState.currentX,
            y: dragState.currentY,
          });
        }
      }
      setDragState((prev) => ({ ...prev, isDragging: false }));
    };

    if (dragState.isDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "grabbing";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [
    dragState,
    previewDimensions,
    canvasSize,
    updateTextElementLive,
    commitTextElementUpdate,
    resizeState.isResizing,
    rotateState.isRotating,
    currentTime,
    selectedElements,
  ]);

  // Clear the frame cache when background settings change since they affect rendering
  useEffect(() => {
    invalidateCache();
  }, [
    mediaFiles,
    activeProject?.backgroundColor,
    activeProject?.backgroundType,
    invalidateCache,
  ]);

  const handleTextMouseDown = (
    e: React.MouseEvent<HTMLDivElement>,
    element: any,
    trackId: string
  ) => {
    e.preventDefault();
    e.stopPropagation();

    if (resizeState.isResizing) return;
    if (rotateState.isRotating) return;

    // Select the element on click/drag (supports multi-select with Shift/Ctrl/Meta)
    const multi = e.shiftKey || e.ctrlKey || e.metaKey;
    useTimelineStore.getState().selectElement(trackId, element.id, multi);

    const rect = e.currentTarget.getBoundingClientRect();

    setDragState({
      isDragging: true,
      elementId: element.id,
      trackId,
      startX: e.clientX,
      startY: e.clientY,
      initialElementX: element.x,
      initialElementY: element.y,
      currentX: element.x,
      currentY: element.y,
      elementWidth: rect.width,
      elementHeight: rect.height,
    });
  };

  const toggleExpanded = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  const selectedTextElement = useMemo(() => {
    const { selectedElements } = useTimelineStore.getState();
    if (selectedElements.length !== 1) return null;

    const sel = selectedElements[0];
    const track = tracks.find((t) => t.id === sel.trackId);
    const element = track?.elements.find((e) => e.id === sel.elementId);
    if (!track || !element || element.type !== "text") return null;

    // Only show overlay when the element is active at current time
    const effectiveStart = element.startTime;
    const effectiveEnd =
      element.startTime +
      (element.duration - element.trimStart - element.trimEnd);

    if (!(currentTime >= effectiveStart && currentTime < effectiveEnd))
      return null;

    return { trackId: track.id, element: element as TextElement };
  }, [tracks, currentTime]);

  const selectedActiveTextElements = useMemo(() => {
    if (selectedElements.length <= 1) return [];

    const result: Array<{ trackId: string; element: TextElement }> = [];

    for (const sel of selectedElements) {
      const track = tracks.find((t) => t.id === sel.trackId);
      const element = track?.elements.find((e) => e.id === sel.elementId);
      if (!track || !element || element.type !== "text") continue;

      const effectiveStart = element.startTime;
      const effectiveEnd =
        element.startTime +
        (element.duration - element.trimStart - element.trimEnd);

      if (!(currentTime >= effectiveStart && currentTime < effectiveEnd))
        continue;

      result.push({ trackId: track.id, element: element as TextElement });
    }

    return result;
  }, [selectedElements, tracks, currentTime]);

  const getTextBounds = useCallback((text: TextElement): TextBounds | null => {
    if (!measureCanvasRef.current) return null;
    const ctx = measureCanvasRef.current.getContext("2d");
    if (!ctx) return null;

    // renderer uses px = fontSize * scaleX (project-to-display scale handled elsewhere)
    // Here we measure in "project pixel" terms, then later map to preview pixels.
    // We'll treat fontSize as "project pixels".
    const weight = text.fontWeight === "bold" ? "bold " : "";
    const style = text.fontStyle === "italic" ? "italic " : "";
    ctx.font = `${style}${weight}${text.fontSize}px ${text.fontFamily}`;
    ctx.textAlign = text.textAlign as CanvasTextAlign;
    ctx.textBaseline = "middle";

    const metrics = ctx.measureText(text.content || "");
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
      : text.fontSize * 0.8;

    const descent = hasBoxMetrics
      ? (
          metrics as TextMetrics & {
            actualBoundingBoxAscent: number;
            actualBoundingBoxDescent: number;
          }
        ).actualBoundingBoxDescent
      : text.fontSize * 0.2;

    const textW = metrics.width;
    const textH = ascent + descent;

    // Match renderer padding constants (in "project pixels")
    const padX = 8;
    const padY = 4;

    // In renderer, fillText is at (0,0) with baseline middle.
    // Background rect left depends on align:
    let bgLeft = -textW / 2;
    if (ctx.textAlign === "left") bgLeft = 0;
    if (ctx.textAlign === "right") bgLeft = -textW;

    const left = bgLeft - padX;
    const top = -textH / 2 - padY;

    return {
      w: textW + padX * 2,
      h: textH + padY * 2,
      padX,
      padY,
      left,
      top,
    };
  }, []);

  const computeSelectionScreenRect = useCallback(
    (text: TextElement): ScreenRect | null => {
      const bounds = getTextBounds(text);
      if (!bounds) return null;
      if (!previewRef.current) return null;

      const scaleRatio = previewDimensions.width / canvasSize.width;

      // Element center in preview pixels
      const cx = previewDimensions.width / 2 + text.x * scaleRatio;
      const cy = previewDimensions.height / 2 + text.y * scaleRatio;

      // Apply text scaling (scaleX/scaleY) and preview scale
      const sx =
        (typeof text.scaleX === "number" ? text.scaleX : 1) * scaleRatio;
      const sy =
        (typeof text.scaleY === "number" ? text.scaleY : 1) * scaleRatio;

      // Local (unrotated) rectangle size in screen space
      const w = bounds.w * sx;
      const h = bounds.h * sy;

      return {
        left: cx - w / 2,
        top: cy - h / 2,
        width: w,
        height: h,
        cx,
        cy,
        angleDeg: text.rotation || 0,
      };
    },
    [
      getTextBounds,
      previewDimensions.width,
      previewDimensions.height,
      canvasSize.width,
    ]
  );

  const computeGroupOverlayRect = useCallback((): GroupOverlayRect | null => {
    if (!previewRef.current) return null;
    if (selectedActiveTextElements.length <= 1) return null;

    const scaleRatio = previewDimensions.width / canvasSize.width;

    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;

    // Axis-aligned group bounds in screen space (rotation-aware per element)
    for (const item of selectedActiveTextElements) {
      const text = item.element;
      const bounds = getTextBounds(text);
      if (!bounds) continue;

      const cx = previewDimensions.width / 2 + text.x * scaleRatio;
      const cy = previewDimensions.height / 2 + text.y * scaleRatio;

      const sx =
        (typeof text.scaleX === "number" ? text.scaleX : 1) * scaleRatio;
      const sy =
        (typeof text.scaleY === "number" ? text.scaleY : 1) * scaleRatio;

      const w = bounds.w * sx;
      const h = bounds.h * sy;

      const halfW = w / 2;
      const halfH = h / 2;

      const { ex, ey } = rotatedAabbHalfExtents(
        halfW,
        halfH,
        text.rotation || 0
      );

      left = Math.min(left, cx - ex);
      top = Math.min(top, cy - ey);
      right = Math.max(right, cx + ex);
      bottom = Math.max(bottom, cy + ey);
    }

    if (
      !Number.isFinite(left) ||
      !Number.isFinite(top) ||
      !Number.isFinite(right) ||
      !Number.isFinite(bottom)
    )
      return null;

    const width = Math.max(0, right - left);
    const height = Math.max(0, bottom - top);

    return {
      left,
      top,
      right,
      bottom,
      cx: left + width / 2,
      cy: top + height / 2,
      width,
      height,
    };
  }, [
    selectedActiveTextElements,
    getTextBounds,
    previewDimensions.width,
    previewDimensions.height,
    canvasSize.width,
  ]);

  const handleResizeMouseDown = useCallback(
    (
      e: React.MouseEvent<HTMLDivElement>,
      handle: ResizeHandle,
      trackId: string,
      element: TextElement
    ) => {
      e.preventDefault();
      e.stopPropagation();

      // Select the element (single)
      useTimelineStore.getState().selectElement(trackId, element.id, false);

      const state = useTimelineStore.getState();
      const selectedAtStart =
        state.selectedElements.length > 0
          ? state.selectedElements
          : [{ trackId, elementId: element.id }];

      const initialScalesByKey: Record<
        string,
        { scaleX: number; scaleY: number }
      > = {};
      for (const sel of selectedAtStart) {
        const t = state.tracks.find((tr) => tr.id === sel.trackId);
        const el = t?.elements.find((x) => x.id === sel.elementId);
        if (!el || el.type !== "text") continue;
        const te = el as TextElement;
        initialScalesByKey[`${sel.trackId}:${sel.elementId}`] = {
          scaleX: typeof te.scaleX === "number" ? te.scaleX : 1,
          scaleY: typeof te.scaleY === "number" ? te.scaleY : 1,
        };
      }

      setResizeState({
        isResizing: true,
        handle,
        trackId,
        elementId: element.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        initialScaleX: typeof element.scaleX === "number" ? element.scaleX : 1,
        initialScaleY: typeof element.scaleY === "number" ? element.scaleY : 1,
        initialRotation: element.rotation || 0,
        selectedAtStart,
        initialScalesByKey,
      });
    },
    []
  );

  const handleRotateMouseDown = useCallback(
    (
      e: React.MouseEvent<HTMLDivElement>,
      trackId: string,
      element: TextElement
    ) => {
      e.preventDefault();
      e.stopPropagation();

      // Select the element (single)
      useTimelineStore.getState().selectElement(trackId, element.id, false);

      const state = useTimelineStore.getState();
      const selectedAtStart =
        state.selectedElements.length > 0
          ? state.selectedElements
          : [{ trackId, elementId: element.id }];

      const initialRotationsByKey: Record<string, number> = {};
      for (const sel of selectedAtStart) {
        const t = state.tracks.find((tr) => tr.id === sel.trackId);
        const el = t?.elements.find((x) => x.id === sel.elementId);
        if (!el || el.type !== "text") continue;
        initialRotationsByKey[`${sel.trackId}:${sel.elementId}`] =
          (el as TextElement).rotation || 0;
      }

      // Compute center in screen coordinates (for the primary element)
      const scaleRatio = previewDimensions.width / canvasSize.width;
      const cx = previewDimensions.width / 2 + element.x * scaleRatio;
      const cy = previewDimensions.height / 2 + element.y * scaleRatio;

      // Starting angle from center to mouse
      const startAngleRad = Math.atan2(e.clientY - cy, e.clientX - cx);

      setRotateState({
        isRotating: true,
        trackId,
        elementId: element.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        initialRotation: element.rotation || 0,
        centerX: cx,
        centerY: cy,
        startAngleRad,
        selectedAtStart,
        initialRotationsByKey,
      });
    },
    [previewDimensions.width, canvasSize.width]
  );

  useEffect(() => {
    if (!resizeState.isResizing) return;

    const onMove = (e: MouseEvent) => {
      const { trackId, elementId, handle } = resizeState;
      if (!trackId || !elementId || !handle) return;

      const state = useTimelineStore.getState();
      const track = state.tracks.find((t) => t.id === trackId);
      const el = track?.elements.find((x) => x.id === elementId);
      if (!el || el.type !== "text") return;

      const text = el as TextElement;

      const bounds = getTextBounds(text);
      if (!bounds) return;

      const scaleRatio = previewDimensions.width / canvasSize.width;

      // Mouse delta in screen px
      const dx = e.clientX - resizeState.startClientX;
      const dy = e.clientY - resizeState.startClientY;

      // Convert to element-local space accounting for rotation (so dragging feels correct)
      const theta = ((resizeState.initialRotation || 0) * Math.PI) / 180;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      // Inverse rotate screen delta into element local
      const localDx = dx * cos + dy * sin;
      const localDy = -dx * sin + dy * cos;

      // Base size in screen px (without element scale)
      const baseW = bounds.w * scaleRatio;
      const baseH = bounds.h * scaleRatio;

      // Determine direction per handle
      const xDir = handle === "ne" || handle === "se" ? 1 : -1;
      const yDir = handle === "sw" || handle === "se" ? 1 : -1;

      // Compute new scale factors for primary element
      const nextScaleX = Math.max(
        0.05,
        resizeState.initialScaleX + (xDir * localDx) / Math.max(1, baseW)
      );

      const nextScaleY = Math.max(
        0.05,
        resizeState.initialScaleY + (yDir * localDy) / Math.max(1, baseH)
      );

      // Lock aspect ratio with Shift
      let finalScaleX = nextScaleX;
      let finalScaleY = nextScaleY;
      if ((window as any).__flyingdarkdev_shiftKey === true) {
        const uniform = Math.max(nextScaleX, nextScaleY);
        finalScaleX = uniform;
        finalScaleY = uniform;
      }

      const selected =
        resizeState.selectedAtStart.length > 0
          ? resizeState.selectedAtStart
          : [{ trackId, elementId }];

      if (selected.length > 1) {
        // Apply same delta (relative multiplier) to all selected text elements
        const mulX =
          (resizeState.initialScaleX || 1) === 0
            ? 1
            : finalScaleX / (resizeState.initialScaleX || 1);
        const mulY =
          (resizeState.initialScaleY || 1) === 0
            ? 1
            : finalScaleY / (resizeState.initialScaleY || 1);

        for (const sel of selected) {
          const t = state.tracks.find((tr) => tr.id === sel.trackId);
          const x = t?.elements.find((it) => it.id === sel.elementId);
          if (!x || x.type !== "text") continue;

          const effectiveStart = x.startTime;
          const effectiveEnd =
            x.startTime + (x.duration - x.trimStart - x.trimEnd);
          if (!(currentTime >= effectiveStart && currentTime < effectiveEnd))
            continue;

          const key = `${sel.trackId}:${sel.elementId}`;
          const base = resizeState.initialScalesByKey[key] ?? {
            scaleX: 1,
            scaleY: 1,
          };

          let sx = Math.max(0.05, base.scaleX * mulX);
          let sy = Math.max(0.05, base.scaleY * mulY);

          if ((window as any).__flyingdarkdev_shiftKey === true) {
            const uniform = Math.max(sx, sy);
            sx = uniform;
            sy = uniform;
          }

          state.updateTextElementLive(sel.trackId, sel.elementId, {
            scaleX: sx,
            scaleY: sy,
          });
        }
      } else {
        // Live-update scale while resizing (no history spam)
        state.updateTextElementLive(trackId, elementId, {
          scaleX: finalScaleX,
          scaleY: finalScaleY,
        });
      }
    };

    const onUp = () => {
      // Commit the final scale (one history entry per element in multi-select)
      const state = useTimelineStore.getState();

      const selected =
        resizeState.selectedAtStart.length > 0
          ? resizeState.selectedAtStart
          : resizeState.trackId && resizeState.elementId
            ? [
                {
                  trackId: resizeState.trackId,
                  elementId: resizeState.elementId,
                },
              ]
            : [];

      if (selected.length > 1) {
        for (const sel of selected) {
          const t = state.tracks.find((tr) => tr.id === sel.trackId);
          const el = t?.elements.find((x) => x.id === sel.elementId);
          if (!el || el.type !== "text") continue;

          const effectiveStart = el.startTime;
          const effectiveEnd =
            el.startTime + (el.duration - el.trimStart - el.trimEnd);
          if (!(currentTime >= effectiveStart && currentTime < effectiveEnd))
            continue;

          const text = el as TextElement;
          state.commitTextElementUpdate(sel.trackId, sel.elementId, {
            scaleX: typeof text.scaleX === "number" ? text.scaleX : 1,
            scaleY: typeof text.scaleY === "number" ? text.scaleY : 1,
          });
        }
      } else if (resizeState.trackId && resizeState.elementId) {
        const track = state.tracks.find((t) => t.id === resizeState.trackId);
        const el = track?.elements.find((x) => x.id === resizeState.elementId);
        if (el && el.type === "text") {
          const text = el as TextElement;
          state.commitTextElementUpdate(
            resizeState.trackId,
            resizeState.elementId,
            {
              scaleX: typeof text.scaleX === "number" ? text.scaleX : 1,
              scaleY: typeof text.scaleY === "number" ? text.scaleY : 1,
            }
          );
        }
      }

      setResizeState((prev) => ({
        ...prev,
        isResizing: false,
        handle: null,
        trackId: null,
        elementId: null,
        selectedAtStart: [],
        initialScalesByKey: {},
      }));
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Shift") (window as any).__flyingdarkdev_shiftKey = true;
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      if (ev.key === "Shift") (window as any).__flyingdarkdev_shiftKey = false;
    };

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    document.body.style.cursor = "nwse-resize";
    document.body.style.userSelect = "none";

    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      (window as any).__flyingdarkdev_shiftKey = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [resizeState, getTextBounds, previewDimensions.width, canvasSize.width]);

  useEffect(() => {
    if (!groupResizeState.isResizing) return;

    const onMove = (e: MouseEvent) => {
      const handle = groupResizeState.handle;
      if (!handle) return;

      const dx = e.clientX - groupResizeState.startClientX;
      const dy = e.clientY - groupResizeState.startClientY;

      // Determine which sides are moving
      const xDir = handle === "ne" || handle === "se" ? 1 : -1;
      const yDir = handle === "sw" || handle === "se" ? 1 : -1;

      // Compute new group size in screen space
      const nextW = Math.max(10, groupResizeState.startWidth + xDir * dx);
      const nextH = Math.max(10, groupResizeState.startHeight + yDir * dy);

      let mulX = nextW / Math.max(1, groupResizeState.startWidth);
      let mulY = nextH / Math.max(1, groupResizeState.startHeight);

      // Uniform scaling with Shift
      if ((window as any).__flyingdarkdev_shiftKey === true) {
        const u = Math.max(mulX, mulY);
        mulX = u;
        mulY = u;
      }

      const state = useTimelineStore.getState();
      const selected =
        groupResizeState.selectedAtStart.length > 0
          ? groupResizeState.selectedAtStart
          : state.selectedElements;

      for (const sel of selected) {
        const t = state.tracks.find((tr) => tr.id === sel.trackId);
        const el = t?.elements.find((x) => x.id === sel.elementId);
        if (!el || el.type !== "text") continue;

        const effectiveStart = el.startTime;
        const effectiveEnd =
          el.startTime + (el.duration - el.trimStart - el.trimEnd);
        if (!(currentTime >= effectiveStart && currentTime < effectiveEnd))
          continue;

        const key = `${sel.trackId}:${sel.elementId}`;
        const base = groupResizeState.initialScalesByKey[key] ?? {
          scaleX: 1,
          scaleY: 1,
        };

        state.updateTextElementLive(sel.trackId, sel.elementId, {
          scaleX: Math.max(0.05, base.scaleX * mulX),
          scaleY: Math.max(0.05, base.scaleY * mulY),
        });
      }
    };

    const onUp = () => {
      const state = useTimelineStore.getState();
      const selected =
        groupResizeState.selectedAtStart.length > 0
          ? groupResizeState.selectedAtStart
          : state.selectedElements;

      for (const sel of selected) {
        const t = state.tracks.find((tr) => tr.id === sel.trackId);
        const el = t?.elements.find((x) => x.id === sel.elementId);
        if (!el || el.type !== "text") continue;

        const effectiveStart = el.startTime;
        const effectiveEnd =
          el.startTime + (el.duration - el.trimStart - el.trimEnd);
        if (!(currentTime >= effectiveStart && currentTime < effectiveEnd))
          continue;

        const text = el as TextElement;
        state.commitTextElementUpdate(sel.trackId, sel.elementId, {
          scaleX: typeof text.scaleX === "number" ? text.scaleX : 1,
          scaleY: typeof text.scaleY === "number" ? text.scaleY : 1,
        });
      }

      setGroupResizeState((prev) => ({
        ...prev,
        isResizing: false,
        handle: null,
        selectedAtStart: [],
        initialScalesByKey: {},
      }));
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Shift") (window as any).__flyingdarkdev_shiftKey = true;
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      if (ev.key === "Shift") (window as any).__flyingdarkdev_shiftKey = false;
    };

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    document.body.style.cursor = "nwse-resize";
    document.body.style.userSelect = "none";

    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      (window as any).__flyingdarkdev_shiftKey = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [groupResizeState, currentTime]);

  useEffect(() => {
    if (!groupRotateState.isRotating) return;

    const onMove = (e: MouseEvent) => {
      const cx = groupRotateState.centerX;
      const cy = groupRotateState.centerY;

      const currentAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
      const delta = currentAngle - groupRotateState.startAngleRad;

      let deltaDeg = (delta * 180) / Math.PI;

      // Snap delta to 15° increments with Shift (group-friendly)
      if ((window as any).__flyingdarkdev_shiftKey === true) {
        deltaDeg = Math.round(deltaDeg / 15) * 15;
      }

      const state = useTimelineStore.getState();
      const selected =
        groupRotateState.selectedAtStart.length > 0
          ? groupRotateState.selectedAtStart
          : state.selectedElements;

      // Convert group center from screen space to canvas space (relative to canvas center)
      const scaleRatio = previewDimensions.width / canvasSize.width;
      const groupCenterCanvasX =
        (cx - previewDimensions.width / 2) / scaleRatio;
      const groupCenterCanvasY =
        (cy - previewDimensions.height / 2) / scaleRatio;

      const theta = degToRad(deltaDeg);
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      for (const sel of selected) {
        const t = state.tracks.find((tr) => tr.id === sel.trackId);
        const el = t?.elements.find((x) => x.id === sel.elementId);
        if (!el || el.type !== "text") continue;

        const effectiveStart = el.startTime;
        const effectiveEnd =
          el.startTime + (el.duration - el.trimStart - el.trimEnd);
        if (!(currentTime >= effectiveStart && currentTime < effectiveEnd))
          continue;

        const key = `${sel.trackId}:${sel.elementId}`;
        const base = groupRotateState.initialByKey[key];
        if (!base) continue;

        // Rotate position around group center in canvas space
        const relX = base.x - groupCenterCanvasX;
        const relY = base.y - groupCenterCanvasY;

        const rotatedX = relX * cos - relY * sin;
        const rotatedY = relX * sin + relY * cos;

        state.updateTextElementLive(sel.trackId, sel.elementId, {
          x: groupCenterCanvasX + rotatedX,
          y: groupCenterCanvasY + rotatedY,
          rotation: base.rotation + deltaDeg,
        });
      }
    };

    const onUp = () => {
      const state = useTimelineStore.getState();
      const selected =
        groupRotateState.selectedAtStart.length > 0
          ? groupRotateState.selectedAtStart
          : state.selectedElements;

      for (const sel of selected) {
        const t = state.tracks.find((tr) => tr.id === sel.trackId);
        const el = t?.elements.find((x) => x.id === sel.elementId);
        if (!el || el.type !== "text") continue;

        const effectiveStart = el.startTime;
        const effectiveEnd =
          el.startTime + (el.duration - el.trimStart - el.trimEnd);
        if (!(currentTime >= effectiveStart && currentTime < effectiveEnd))
          continue;

        const text = el as TextElement;
        state.commitTextElementUpdate(sel.trackId, sel.elementId, {
          x: text.x,
          y: text.y,
          rotation: text.rotation || 0,
        });
      }

      setGroupRotateState((prev) => ({
        ...prev,
        isRotating: false,
        selectedAtStart: [],
        initialByKey: {},
      }));
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Shift") (window as any).__flyingdarkdev_shiftKey = true;
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      if (ev.key === "Shift") (window as any).__flyingdarkdev_shiftKey = false;
    };

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    document.body.style.cursor = "grab";
    document.body.style.userSelect = "none";

    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      (window as any).__flyingdarkdev_shiftKey = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [
    groupRotateState,
    currentTime,
    previewDimensions.width,
    canvasSize.width,
  ]);

  useEffect(() => {
    if (!rotateState.isRotating) return;

    const onMove = (e: MouseEvent) => {
      const { trackId, elementId } = rotateState;
      if (!trackId || !elementId) return;

      const state = useTimelineStore.getState();
      const track = state.tracks.find((t) => t.id === trackId);
      const el = track?.elements.find((x) => x.id === elementId);
      if (!el || el.type !== "text") return;

      const cx = rotateState.centerX;
      const cy = rotateState.centerY;

      const currentAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
      const delta = currentAngle - rotateState.startAngleRad;

      // Delta in degrees relative to start (apply to all selected-at-start)
      let deltaDeg = (delta * 180) / Math.PI;

      // Snap delta to 15° increments with Shift (group-friendly)
      if ((window as any).__flyingdarkdev_shiftKey === true) {
        deltaDeg = Math.round(deltaDeg / 15) * 15;
      }

      const selected =
        rotateState.selectedAtStart.length > 0
          ? rotateState.selectedAtStart
          : [{ trackId, elementId }];

      if (selected.length > 1) {
        // Apply the same delta to all selected text elements (active at current time)
        for (const sel of selected) {
          const t = state.tracks.find((tr) => tr.id === sel.trackId);
          const x = t?.elements.find((it) => it.id === sel.elementId);
          if (!x || x.type !== "text") continue;

          const effectiveStart = x.startTime;
          const effectiveEnd =
            x.startTime + (x.duration - x.trimStart - x.trimEnd);
          if (!(currentTime >= effectiveStart && currentTime < effectiveEnd))
            continue;

          const key = `${sel.trackId}:${sel.elementId}`;
          const base = rotateState.initialRotationsByKey[key] ?? 0;

          state.updateTextElementLive(sel.trackId, sel.elementId, {
            rotation: base + deltaDeg,
          });
        }
      } else {
        // Single element rotation (existing behavior)
        state.updateTextElementLive(trackId, elementId, {
          rotation: rotateState.initialRotation + deltaDeg,
        });
      }
    };

    const onUp = () => {
      const state = useTimelineStore.getState();

      const selected =
        rotateState.selectedAtStart.length > 0
          ? rotateState.selectedAtStart
          : rotateState.trackId && rotateState.elementId
            ? [
                {
                  trackId: rotateState.trackId,
                  elementId: rotateState.elementId,
                },
              ]
            : [];

      if (selected.length > 1) {
        // Commit one history entry per element (group history would require a dedicated API)
        for (const sel of selected) {
          const t = state.tracks.find((tr) => tr.id === sel.trackId);
          const el = t?.elements.find((x) => x.id === sel.elementId);
          if (!el || el.type !== "text") continue;

          const effectiveStart = el.startTime;
          const effectiveEnd =
            el.startTime + (el.duration - el.trimStart - el.trimEnd);
          if (!(currentTime >= effectiveStart && currentTime < effectiveEnd))
            continue;

          const text = el as TextElement;
          state.commitTextElementUpdate(sel.trackId, sel.elementId, {
            rotation: text.rotation || 0,
          });
        }
      } else if (rotateState.trackId && rotateState.elementId) {
        const track = state.tracks.find((t) => t.id === rotateState.trackId);
        const el = track?.elements.find((x) => x.id === rotateState.elementId);
        if (el && el.type === "text") {
          const text = el as TextElement;
          state.commitTextElementUpdate(
            rotateState.trackId,
            rotateState.elementId,
            {
              rotation: text.rotation || 0,
            }
          );
        }
      }

      setRotateState((prev) => ({
        ...prev,
        isRotating: false,
        trackId: null,
        elementId: null,
        selectedAtStart: [],
        initialRotationsByKey: {},
      }));
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Shift") (window as any).__flyingdarkdev_shiftKey = true;
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      if (ev.key === "Shift") (window as any).__flyingdarkdev_shiftKey = false;
    };

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    document.body.style.cursor = "grab";
    document.body.style.userSelect = "none";

    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      (window as any).__flyingdarkdev_shiftKey = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [rotateState, currentTime]);

  const hasAnyElements = tracks.some((track) => track.elements.length > 0);
  const shouldRenderPreview = hasAnyElements || activeProject?.backgroundType;
  const getActiveElements = (): ActiveElement[] => {
    const activeElements: ActiveElement[] = [];

    // Iterate tracks from bottom to top so topmost track renders last (on top)
    [...tracks].reverse().forEach((track) => {
      track.elements.forEach((element) => {
        if (element.hidden) return;
        const elementStart = element.startTime;
        const elementEnd =
          element.startTime +
          (element.duration - element.trimStart - element.trimEnd);

        if (currentTime >= elementStart && currentTime < elementEnd) {
          let mediaItem = null;
          if (element.type === "media") {
            mediaItem =
              element.mediaId === "test"
                ? null
                : mediaFiles.find((item) => item.id === element.mediaId) ||
                  null;
          }
          activeElements.push({ element, track, mediaItem });
        }
      });
    });

    return activeElements;
  };

  const activeElements = getActiveElements();

  // Ensure first frame after mount/seek renders immediately
  useEffect(() => {
    const onSeek = () => {
      lastFrameTimeRef.current = -Infinity;
      renderSeqRef.current++;
    };
    window.addEventListener("playback-seek", onSeek as EventListener);
    lastFrameTimeRef.current = -Infinity;
    return () => {
      window.removeEventListener("playback-seek", onSeek as EventListener);
    };
  }, []);

  // Web Audio: schedule only on play/pause/seek/volume/mute changes
  useEffect(() => {
    const stopAll = () => {
      for (const src of playingSourcesRef.current) {
        try {
          src.stop();
        } catch {}
      }
      playingSourcesRef.current.clear();
    };

    type WebAudioWindow = Window & {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const ensureAudioGraph = async () => {
      if (!audioContextRef.current) {
        const win = window as WebAudioWindow;
        const Ctx = win.AudioContext ?? win.webkitAudioContext;
        if (!Ctx) return;
        audioContextRef.current = new Ctx();
      }
      if (!audioGainRef.current) {
        audioGainRef.current = audioContextRef.current!.createGain();
        audioGainRef.current.connect(audioContextRef.current!.destination);
      }
      if (audioContextRef.current!.state === "suspended") {
        try {
          await audioContextRef.current!.resume();
        } catch {}
      }
      const gainValue = muted ? 0 : Math.max(0, Math.min(1, volume));
      audioGainRef.current!.gain.setValueAtTime(
        gainValue,
        audioContextRef.current!.currentTime
      );
    };

    const scheduleNow = async () => {
      await ensureAudioGraph();
      const audioCtx = audioContextRef.current!;
      const gain = audioGainRef.current!;

      const tracksSnapshot = useTimelineStore.getState().tracks;
      const mediaList = mediaFiles;
      const idToMedia = new Map(mediaList.map((m) => [m.id, m] as const));
      const playbackNow = usePlaybackStore.getState().currentTime;

      const audible: Array<{
        id: string;
        elementStart: number;
        trimStart: number;
        trimEnd: number;
        duration: number;
        muted: boolean;
        trackMuted: boolean;
      }> = [];
      const uniqueIds = new Set<string>();
      for (const track of tracksSnapshot) {
        for (const element of track.elements) {
          if (element.type !== "media") continue;
          const media = idToMedia.get(element.mediaId);
          if (!media || media.type !== "audio") continue;
          const visibleDuration =
            element.duration - element.trimStart - element.trimEnd;
          if (visibleDuration <= 0) continue;
          const localTime = playbackNow - element.startTime + element.trimStart;
          if (localTime < 0 || localTime >= visibleDuration) continue;
          audible.push({
            id: media.id,
            elementStart: element.startTime,
            trimStart: element.trimStart,
            trimEnd: element.trimEnd,
            duration: element.duration,
            muted: !!element.muted,
            trackMuted: !!track.muted,
          });
          uniqueIds.add(media.id);
        }
      }

      if (audible.length === 0) return;

      // Decode buffers as needed
      const decodePromises: Array<Promise<void>> = [];
      for (const id of uniqueIds) {
        if (!audioBuffersRef.current.has(id)) {
          const mediaItem = idToMedia.get(id);
          if (!mediaItem) continue;
          const p = (async () => {
            const arr = await mediaItem.file.arrayBuffer();
            const buf = await audioCtx.decodeAudioData(arr.slice(0));
            audioBuffersRef.current.set(id, buf);
          })();
          decodePromises.push(p);
        }
      }
      await Promise.all(decodePromises);

      const startAt = audioCtx.currentTime + 0.02;
      for (const entry of audible) {
        if (entry.muted || entry.trackMuted) continue;
        const buffer = audioBuffersRef.current.get(entry.id);
        if (!buffer) continue;
        const visibleDuration =
          entry.duration - entry.trimStart - entry.trimEnd;
        const localTime = Math.max(
          0,
          playbackNow - entry.elementStart + entry.trimStart
        );
        const playDuration = Math.max(0, visibleDuration - localTime);
        if (playDuration <= 0) continue;
        const src = audioCtx.createBufferSource();
        src.buffer = buffer;
        src.connect(gain);
        try {
          src.start(startAt, localTime, playDuration);
          playingSourcesRef.current.add(src);
        } catch {}
      }
    };

    const onSeek = () => {
      if (!isPlaying) return;
      for (const src of playingSourcesRef.current) {
        try {
          src.stop();
        } catch {}
      }
      playingSourcesRef.current.clear();
      void scheduleNow();
    };

    // Apply volume/mute changes immediately
    void ensureAudioGraph();

    // Start/stop on play state changes
    for (const src of playingSourcesRef.current) {
      try {
        src.stop();
      } catch {}
    }
    playingSourcesRef.current.clear();
    if (isPlaying) {
      void scheduleNow();
    }

    window.addEventListener("playback-seek", onSeek as EventListener);
    return () => {
      window.removeEventListener("playback-seek", onSeek as EventListener);
      for (const src of playingSourcesRef.current) {
        try {
          src.stop();
        } catch {}
      }
      playingSourcesRef.current.clear();
    };
  }, [isPlaying, volume, muted, mediaFiles]);

  // Canvas: draw current frame with caching
  useEffect(() => {
    const draw = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const mainCtx = canvas.getContext("2d");
      if (!mainCtx) return;

      // Set canvas internal resolution to avoid blurry scaling
      const displayWidth = Math.max(1, Math.floor(previewDimensions.width));
      const displayHeight = Math.max(1, Math.floor(previewDimensions.height));
      if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
        canvas.width = displayWidth;
        canvas.height = displayHeight;
      }

      // Throttle rendering to project FPS during playback only
      const fps = activeProject?.fps || DEFAULT_FPS;
      const minDelta = 1 / fps;
      if (isPlaying) {
        if (currentTime - lastFrameTimeRef.current < minDelta) {
          return;
        }
        lastFrameTimeRef.current = currentTime;
      }

      const cachedFrame = getCachedFrame(
        currentTime,
        tracks,
        mediaFiles,
        activeProject,
        currentScene?.id
      );
      if (cachedFrame) {
        mainCtx.putImageData(cachedFrame, 0, 0);

        // Pre-render nearby frames in background
        if (isPlaying) {
          // Small lookahead while playing
          preRenderNearbyFrames(
            currentTime,
            tracks,
            mediaFiles,
            activeProject,
            async (time: number) => {
              const tempCanvas = document.createElement("canvas");
              tempCanvas.width = displayWidth;
              tempCanvas.height = displayHeight;
              const tempCtx = tempCanvas.getContext("2d");
              if (!tempCtx)
                throw new Error("Failed to create temp canvas context");

              await renderTimelineFrame({
                ctx: tempCtx,
                time,
                canvasWidth: displayWidth,
                canvasHeight: displayHeight,
                tracks,
                mediaFiles,
                backgroundType: activeProject?.backgroundType,
                blurIntensity: activeProject?.blurIntensity,
                backgroundColor:
                  activeProject?.backgroundType === "blur"
                    ? undefined
                    : activeProject?.backgroundColor || "#000000",
                projectCanvasSize: canvasSize,
              });

              return tempCtx.getImageData(0, 0, displayWidth, displayHeight);
            },
            currentScene?.id,
            1
          );
        } else {
          // Only during scrubbing to avoid interfering with playback
          preRenderNearbyFrames(
            currentTime,
            tracks,
            mediaFiles,
            activeProject,
            async (time: number) => {
              const tempCanvas = document.createElement("canvas");
              tempCanvas.width = displayWidth;
              tempCanvas.height = displayHeight;
              const tempCtx = tempCanvas.getContext("2d");
              if (!tempCtx)
                throw new Error("Failed to create temp canvas context");

              await renderTimelineFrame({
                ctx: tempCtx,
                time,
                canvasWidth: displayWidth,
                canvasHeight: displayHeight,
                tracks,
                mediaFiles,
                backgroundType: activeProject?.backgroundType,
                blurIntensity: activeProject?.blurIntensity,
                backgroundColor:
                  activeProject?.backgroundType === "blur"
                    ? undefined
                    : activeProject?.backgroundColor || "#000000",
                projectCanvasSize: canvasSize,
              });

              return tempCtx.getImageData(0, 0, displayWidth, displayHeight);
            },
            currentScene?.id,
            3
          );
        }
        return;
      }

      // Cache miss - render from scratch
      if (!offscreenCanvasRef.current) {
        const hasOffscreen =
          typeof (globalThis as unknown as { OffscreenCanvas?: unknown })
            .OffscreenCanvas !== "undefined";
        if (hasOffscreen) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          offscreenCanvasRef.current = new (globalThis as any).OffscreenCanvas(
            displayWidth,
            displayHeight
          ) as OffscreenCanvas;
        } else {
          const c = document.createElement("canvas");
          c.width = displayWidth;
          c.height = displayHeight;
          offscreenCanvasRef.current = c;
        }
      }
      // Ensure size matches
      if (
        offscreenCanvasRef.current &&
        (offscreenCanvasRef.current as HTMLCanvasElement).getContext
      ) {
        const c = offscreenCanvasRef.current as HTMLCanvasElement;
        if (c.width !== displayWidth || c.height !== displayHeight) {
          c.width = displayWidth;
          c.height = displayHeight;
        }
      } else {
        const c = offscreenCanvasRef.current as OffscreenCanvas;
        // @ts-expect-error width/height exist on OffscreenCanvas in modern browsers
        if (
          (c as unknown as { width: number }).width !== displayWidth ||
          (c as unknown as { height: number }).height !== displayHeight
        ) {
          // @ts-expect-error
          (c as unknown as { width: number }).width = displayWidth;
          // @ts-expect-error
          (c as unknown as { height: number }).height = displayHeight;
        }
      }
      const offscreenCanvas = offscreenCanvasRef.current as
        | HTMLCanvasElement
        | OffscreenCanvas;
      const offCtx = (offscreenCanvas as HTMLCanvasElement).getContext
        ? (offscreenCanvas as HTMLCanvasElement).getContext("2d")
        : (offscreenCanvas as OffscreenCanvas).getContext("2d");
      if (!offCtx) return;

      await renderTimelineFrame({
        ctx: offCtx as CanvasRenderingContext2D,
        time: currentTime,
        canvasWidth: displayWidth,
        canvasHeight: displayHeight,
        tracks,
        mediaFiles,
        backgroundType: activeProject?.backgroundType,
        blurIntensity: activeProject?.blurIntensity,
        backgroundColor:
          activeProject?.backgroundType === "blur"
            ? undefined
            : activeProject?.backgroundColor || "#000000",
        projectCanvasSize: canvasSize,
      });

      const imageData = (offCtx as CanvasRenderingContext2D).getImageData(
        0,
        0,
        displayWidth,
        displayHeight
      );
      cacheFrame(
        currentTime,
        imageData,
        tracks,
        mediaFiles,
        activeProject,
        currentScene?.id
      );

      // Blit offscreen to visible canvas
      mainCtx.clearRect(0, 0, displayWidth, displayHeight);
      if ((offscreenCanvas as HTMLCanvasElement).getContext) {
        mainCtx.drawImage(offscreenCanvas as HTMLCanvasElement, 0, 0);
      } else {
        mainCtx.drawImage(
          offscreenCanvas as unknown as CanvasImageSource,
          0,
          0
        );
      }
    };

    void draw();
  }, [
    activeElements,
    currentTime,
    previewDimensions.width,
    previewDimensions.height,
    canvasSize.width,
    canvasSize.height,
    activeProject?.backgroundType,
    activeProject?.backgroundColor,
    getCachedFrame,
    cacheFrame,
    preRenderNearbyFrames,
    isPlaying,
  ]);

  // Get media elements for blur background (video/image only)
  const getBlurBackgroundElements = (): ActiveElement[] => {
    return activeElements.filter(
      ({ element, mediaItem }) =>
        element.type === "media" &&
        mediaItem &&
        (mediaItem.type === "video" || mediaItem.type === "image") &&
        element.mediaId !== "test" // Exclude test elements
    );
  };

  const blurBackgroundElements = getBlurBackgroundElements();

  // Render blur background layer (handled by canvas now)
  const renderBlurBackground = () => null;

  // Render an element (canvas handles visuals now). Audio playback to be implemented via Web Audio.
  const renderElement = (_elementData: ActiveElement) => null;

  return (
    <>
      <div className="h-full w-full flex flex-col min-h-0 min-w-0 bg-panel rounded-sm relative">
        <div
          ref={containerRef}
          className="flex-1 flex flex-col items-center justify-center min-h-0 min-w-0"
        >
          <div className="flex-1" />
          {shouldRenderPreview ? (
            <div
              ref={previewRef}
              className="relative overflow-hidden border"
              style={{
                width: previewDimensions.width,
                height: previewDimensions.height,
                background:
                  activeProject?.backgroundType === "blur"
                    ? "transparent"
                    : activeProject?.backgroundColor || "#000000",
              }}
            >
              {renderBlurBackground()}
              <canvas
                ref={canvasRef}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: previewDimensions.width,
                  height: previewDimensions.height,
                }}
                aria-label="Video preview canvas"
              />

              {/* Group selection overlay for multi-selected active text elements */}
              {selectedActiveTextElements.length > 1
                ? (() => {
                    const group = computeGroupOverlayRect();
                    if (!group) return null;

                    const handleSize = 10;
                    const half = handleSize / 2;

                    const startGroupResize = (
                      e: React.MouseEvent<HTMLDivElement>,
                      handle: ResizeHandle
                    ) => {
                      e.preventDefault();
                      e.stopPropagation();

                      // Snapshot selection + initial scales
                      const state = useTimelineStore.getState();
                      const selectedAtStart =
                        state.selectedElements.length > 0
                          ? state.selectedElements
                          : [];

                      const initialScalesByKey: Record<
                        string,
                        { scaleX: number; scaleY: number }
                      > = {};
                      for (const sel of selectedAtStart) {
                        const t = state.tracks.find(
                          (tr) => tr.id === sel.trackId
                        );
                        const el = t?.elements.find(
                          (x) => x.id === sel.elementId
                        );
                        if (!el || el.type !== "text") continue;
                        const te = el as TextElement;
                        initialScalesByKey[`${sel.trackId}:${sel.elementId}`] =
                          {
                            scaleX:
                              typeof te.scaleX === "number" ? te.scaleX : 1,
                            scaleY:
                              typeof te.scaleY === "number" ? te.scaleY : 1,
                          };
                      }

                      setGroupResizeState({
                        isResizing: true,
                        handle,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        startLeft: group.left,
                        startTop: group.top,
                        startRight: group.right,
                        startBottom: group.bottom,
                        startWidth: Math.max(1, group.width),
                        startHeight: Math.max(1, group.height),
                        selectedAtStart,
                        initialScalesByKey,
                      });
                    };

                    const startGroupRotate = (
                      e: React.MouseEvent<HTMLDivElement>
                    ) => {
                      e.preventDefault();
                      e.stopPropagation();

                      const state = useTimelineStore.getState();
                      const selectedAtStart =
                        state.selectedElements.length > 0
                          ? state.selectedElements
                          : [];

                      const initialByKey: Record<
                        string,
                        { x: number; y: number; rotation: number }
                      > = {};
                      for (const sel of selectedAtStart) {
                        const t = state.tracks.find(
                          (tr) => tr.id === sel.trackId
                        );
                        const el = t?.elements.find(
                          (x) => x.id === sel.elementId
                        );
                        if (!el || el.type !== "text") continue;
                        const te = el as TextElement;
                        initialByKey[`${sel.trackId}:${sel.elementId}`] = {
                          x: te.x,
                          y: te.y,
                          rotation: te.rotation || 0,
                        };
                      }

                      const startAngleRad = Math.atan2(
                        e.clientY - group.cy,
                        e.clientX - group.cx
                      );

                      setGroupRotateState({
                        isRotating: true,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        centerX: group.cx,
                        centerY: group.cy,
                        startAngleRad,
                        selectedAtStart,
                        initialByKey,
                      });
                    };

                    return (
                      <div
                        className="absolute z-[119] pointer-events-none"
                        style={{
                          left: group.left,
                          top: group.top,
                          width: group.width,
                          height: group.height,
                        }}
                      >
                        <div
                          className="absolute inset-0 border border-primary/70 border-dashed"
                          style={{
                            boxShadow: "0 0 0 1px rgba(0,0,0,0.15) inset",
                          }}
                        />

                        {/* Group rotation handle */}
                        <div
                          className="absolute"
                          style={{
                            left: "50%",
                            top: -28,
                            width: 0,
                            height: 0,
                            pointerEvents: "auto",
                            transform: "translateX(-50%)",
                          }}
                        >
                          <div
                            className="absolute left-1/2 top-0 h-4 w-px bg-primary/80"
                            style={{ transform: "translateX(-50%)" }}
                          />
                          <div
                            className="absolute left-1/2 top-4 bg-background border border-primary rounded-full"
                            style={{
                              width: 12,
                              height: 12,
                              transform: "translateX(-50%)",
                              cursor: "grab",
                            }}
                            onMouseDown={startGroupRotate}
                            title="Rotate group (hold Shift to snap 15°)"
                          />
                        </div>

                        {/* Interactive group handles (scale all selected) */}
                        <div
                          className="absolute bg-background/90 border border-primary/80 rounded-sm"
                          style={{
                            width: handleSize,
                            height: handleSize,
                            left: -half,
                            top: -half,
                            pointerEvents: "auto",
                            cursor: "nwse-resize",
                          }}
                          onMouseDown={(e) => startGroupResize(e, "nw")}
                          title="Scale group"
                        />
                        <div
                          className="absolute bg-background/90 border border-primary/80 rounded-sm"
                          style={{
                            width: handleSize,
                            height: handleSize,
                            right: -half,
                            top: -half,
                            pointerEvents: "auto",
                            cursor: "nesw-resize",
                          }}
                          onMouseDown={(e) => startGroupResize(e, "ne")}
                          title="Scale group"
                        />
                        <div
                          className="absolute bg-background/90 border border-primary/80 rounded-sm"
                          style={{
                            width: handleSize,
                            height: handleSize,
                            left: -half,
                            bottom: -half,
                            pointerEvents: "auto",
                            cursor: "nesw-resize",
                          }}
                          onMouseDown={(e) => startGroupResize(e, "sw")}
                          title="Scale group"
                        />
                        <div
                          className="absolute bg-background/90 border border-primary/80 rounded-sm"
                          style={{
                            width: handleSize,
                            height: handleSize,
                            right: -half,
                            bottom: -half,
                            pointerEvents: "auto",
                            cursor: "nwse-resize",
                          }}
                          onMouseDown={(e) => startGroupResize(e, "se")}
                          title="Scale group"
                        />
                      </div>
                    );
                  })()
                : null}

              {/* Selection overlay for the currently selected text element */}
              {selectedTextElement
                ? (() => {
                    const rect = computeSelectionScreenRect(
                      selectedTextElement.element
                    );
                    if (!rect) return null;

                    // Place the overlay centered and rotate it, so handles rotate with the text
                    const handleSize = 10;
                    const half = handleSize / 2;

                    return (
                      <div
                        className="absolute z-[120] pointer-events-none"
                        style={{
                          left: rect.cx,
                          top: rect.cy,
                          width: rect.width,
                          height: rect.height,
                          transform: `translate(-50%, -50%) rotate(${rect.angleDeg}deg)`,
                          transformOrigin: "center",
                        }}
                      >
                        {/* bounding box (drag area) */}
                        <div
                          className="absolute inset-0 border border-primary/90 pointer-events-auto cursor-move"
                          style={{
                            boxShadow: "0 0 0 1px rgba(0,0,0,0.25) inset",
                          }}
                          onMouseDown={(e) =>
                            handleTextMouseDown(
                              e,
                              selectedTextElement.element,
                              selectedTextElement.trackId
                            )
                          }
                          title="Drag to move"
                        />

                        {/* rotation handle */}
                        <div
                          className="absolute"
                          style={{
                            left: "50%",
                            top: -28,
                            width: 0,
                            height: 0,
                            pointerEvents: "auto",
                            transform: "translateX(-50%)",
                          }}
                        >
                          <div
                            className="absolute left-1/2 top-0 h-4 w-px bg-primary/80"
                            style={{ transform: "translateX(-50%)" }}
                          />
                          <div
                            className="absolute left-1/2 top-4 bg-background border border-primary rounded-full"
                            style={{
                              width: 12,
                              height: 12,
                              transform: "translateX(-50%)",
                              cursor: "grab",
                            }}
                            onMouseDown={(e) =>
                              handleRotateMouseDown(
                                e,
                                selectedTextElement.trackId,
                                selectedTextElement.element
                              )
                            }
                            title="Rotate (hold Shift to snap 15°)"
                          />
                        </div>

                        {/* handles */}
                        <div
                          className="absolute bg-background border border-primary rounded-sm"
                          style={{
                            width: handleSize,
                            height: handleSize,
                            left: -half,
                            top: -half,
                            pointerEvents: "auto",
                            cursor: "nwse-resize",
                          }}
                          onMouseDown={(e) =>
                            handleResizeMouseDown(
                              e,
                              "nw",
                              selectedTextElement.trackId,
                              selectedTextElement.element
                            )
                          }
                        />
                        <div
                          className="absolute bg-background border border-primary rounded-sm"
                          style={{
                            width: handleSize,
                            height: handleSize,
                            right: -half,
                            top: -half,
                            pointerEvents: "auto",
                            cursor: "nesw-resize",
                          }}
                          onMouseDown={(e) =>
                            handleResizeMouseDown(
                              e,
                              "ne",
                              selectedTextElement.trackId,
                              selectedTextElement.element
                            )
                          }
                        />
                        <div
                          className="absolute bg-background border border-primary rounded-sm"
                          style={{
                            width: handleSize,
                            height: handleSize,
                            left: -half,
                            bottom: -half,
                            pointerEvents: "auto",
                            cursor: "nesw-resize",
                          }}
                          onMouseDown={(e) =>
                            handleResizeMouseDown(
                              e,
                              "sw",
                              selectedTextElement.trackId,
                              selectedTextElement.element
                            )
                          }
                        />
                        <div
                          className="absolute bg-background border border-primary rounded-sm"
                          style={{
                            width: handleSize,
                            height: handleSize,
                            right: -half,
                            bottom: -half,
                            pointerEvents: "auto",
                            cursor: "nwse-resize",
                          }}
                          onMouseDown={(e) =>
                            handleResizeMouseDown(
                              e,
                              "se",
                              selectedTextElement.trackId,
                              selectedTextElement.element
                            )
                          }
                        />
                      </div>
                    );
                  })()
                : null}

              {activeElements.length === 0 ? (
                <></>
              ) : (
                activeElements.map((elementData) => renderElement(elementData))
              )}
              <LayoutGuideOverlay />
            </div>
          ) : null}

          <div className="flex-1" />

          <PreviewToolbar
            hasAnyElements={hasAnyElements}
            onToggleExpanded={toggleExpanded}
            isExpanded={isExpanded}
            currentTime={currentTime}
            setCurrentTime={setCurrentTime}
            toggle={toggle}
            getTotalDuration={getTotalDuration}
          />
        </div>
      </div>

      {isExpanded && (
        <FullscreenPreview
          previewDimensions={previewDimensions}
          activeProject={activeProject}
          renderBlurBackground={renderBlurBackground}
          activeElements={activeElements}
          renderElement={renderElement}
          blurBackgroundElements={blurBackgroundElements}
          hasAnyElements={hasAnyElements}
          toggleExpanded={toggleExpanded}
          currentTime={currentTime}
          setCurrentTime={setCurrentTime}
          toggle={toggle}
          getTotalDuration={getTotalDuration}
        />
      )}
    </>
  );
}

function FullscreenToolbar({
  hasAnyElements,
  onToggleExpanded,
  currentTime,
  setCurrentTime,
  toggle,
  getTotalDuration,
}: {
  hasAnyElements: boolean;
  onToggleExpanded: () => void;
  currentTime: number;
  setCurrentTime: (time: number) => void;
  toggle: () => void;
  getTotalDuration: () => number;
}) {
  const { isPlaying, seek } = usePlaybackStore();
  const { activeProject } = useProjectStore();
  const [isDragging, setIsDragging] = useState(false);

  const totalDuration = getTotalDuration();
  const progress = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hasAnyElements) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, clickX / rect.width));
    const newTime = percentage * totalDuration;
    setCurrentTime(Math.max(0, Math.min(newTime, totalDuration)));
  };

  const handleTimelineDrag = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!hasAnyElements) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setIsDragging(true);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      moveEvent.preventDefault();
      const dragX = moveEvent.clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, dragX / rect.width));
      const newTime = percentage * totalDuration;
      setCurrentTime(Math.max(0, Math.min(newTime, totalDuration)));
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.userSelect = "";
    };

    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    handleMouseMove(e.nativeEvent);
  };

  const skipBackward = () => {
    const newTime = Math.max(0, currentTime - 1);
    setCurrentTime(newTime);
  };

  const skipForward = () => {
    const newTime = Math.min(totalDuration, currentTime + 1);
    setCurrentTime(newTime);
  };

  return (
    <div
      data-toolbar
      className="flex items-center gap-2 p-1 pt-2 w-full text-foreground relative"
    >
      <div className="flex items-center gap-1 text-[0.70rem] tabular-nums text-foreground/90">
        <EditableTimecode
          time={currentTime}
          duration={totalDuration}
          format="HH:MM:SS:FF"
          fps={activeProject?.fps || DEFAULT_FPS}
          onTimeChange={seek}
          disabled={!hasAnyElements}
          className="text-foreground/90 hover:bg-white/10"
        />
        <span className="opacity-50">/</span>
        <span>
          {formatTimeCode(
            totalDuration,
            "HH:MM:SS:FF",
            activeProject?.fps || DEFAULT_FPS
          )}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="text"
          size="icon"
          onClick={skipBackward}
          disabled={!hasAnyElements}
          className="h-auto p-0 text-foreground"
          title="Skip backward 1s"
        >
          <SkipBack className="h-3 w-3" />
        </Button>
        <Button
          variant="text"
          size="icon"
          onClick={toggle}
          disabled={!hasAnyElements}
          className="h-auto p-0 text-foreground hover:text-foreground/80"
        >
          {isPlaying ? (
            <Pause className="h-3 w-3" />
          ) : (
            <Play className="h-3 w-3" />
          )}
        </Button>
        <Button
          variant="text"
          size="icon"
          onClick={skipForward}
          disabled={!hasAnyElements}
          className="h-auto p-0 text-foreground hover:text-foreground/80"
          title="Skip forward 1s"
        >
          <SkipForward className="h-3 w-3" />
        </Button>
      </div>

      <div className="flex-1 flex items-center gap-2">
        <div
          className={cn(
            "relative h-1 rounded-full cursor-pointer flex-1 bg-foreground/20",
            !hasAnyElements && "opacity-50 cursor-not-allowed"
          )}
          onClick={hasAnyElements ? handleTimelineClick : undefined}
          onMouseDown={hasAnyElements ? handleTimelineDrag : undefined}
          style={{ userSelect: "none" }}
        >
          <div
            className={cn(
              "absolute top-0 left-0 h-full rounded-full bg-foreground",
              !isDragging && "duration-100"
            )}
            style={{ width: `${progress}%` }}
          />
          <div
            className="absolute top-1/2 w-3 h-3 rounded-full -translate-y-1/2 -translate-x-1/2 shadow-xs bg-foreground border border-black/20"
            style={{ left: `${progress}%` }}
          />
        </div>
      </div>

      <Button
        variant="text"
        size="icon"
        className="size-4! text-foreground/80 hover:text-foreground"
        onClick={onToggleExpanded}
        title="Exit fullscreen (Esc)"
      >
        <Expand className="size-4!" />
      </Button>
    </div>
  );
}

function FullscreenPreview({
  previewDimensions,
  activeProject,
  renderBlurBackground,
  activeElements,
  renderElement,
  blurBackgroundElements,
  hasAnyElements,
  toggleExpanded,
  currentTime,
  setCurrentTime,
  toggle,
  getTotalDuration,
}: {
  previewDimensions: { width: number; height: number };
  activeProject: any;
  renderBlurBackground: () => React.ReactNode;
  activeElements: ActiveElement[];
  renderElement: (elementData: ActiveElement, index: number) => React.ReactNode;
  blurBackgroundElements: ActiveElement[];
  hasAnyElements: boolean;
  toggleExpanded: () => void;
  currentTime: number;
  setCurrentTime: (time: number) => void;
  toggle: () => void;
  getTotalDuration: () => number;
}) {
  return (
    <div className="fixed inset-0 z-9999 flex flex-col">
      <div className="flex-1 flex items-center justify-center bg-background">
        <div
          className="relative overflow-hidden border border-border m-3"
          style={{
            width: previewDimensions.width,
            height: previewDimensions.height,
            background:
              activeProject?.backgroundType === "blur"
                ? "#1a1a1a"
                : activeProject?.backgroundColor || "#1a1a1a",
          }}
        >
          {renderBlurBackground()}
          {activeElements.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center text-white/60">
              No elements at current time
            </div>
          ) : (
            activeElements.map((elementData, index) =>
              renderElement(elementData, index)
            )
          )}
          <LayoutGuideOverlay />
        </div>
      </div>
      <div className="p-4 bg-background">
        <FullscreenToolbar
          hasAnyElements={hasAnyElements}
          onToggleExpanded={toggleExpanded}
          currentTime={currentTime}
          setCurrentTime={setCurrentTime}
          toggle={toggle}
          getTotalDuration={getTotalDuration}
        />
      </div>
    </div>
  );
}

function PreviewToolbar({
  hasAnyElements,
  onToggleExpanded,
  isExpanded,
  currentTime,
  setCurrentTime,
  toggle,
  getTotalDuration,
}: {
  hasAnyElements: boolean;
  onToggleExpanded: () => void;
  isExpanded: boolean;
  currentTime: number;
  setCurrentTime: (time: number) => void;
  toggle: () => void;
  getTotalDuration: () => number;
}) {
  const { isPlaying } = usePlaybackStore();
  const { layoutGuide, toggleLayoutGuide, canvasPresets } = useEditorStore();
  const { activeProject, updateProjectFps, updateCanvasSize } =
    useProjectStore();
  const { getDisplayName } = useAspectRatio();

  const handleAspectRatioChange = (value: string) => {
    const preset = canvasPresets.find((p) => p.name === value);
    if (preset) {
      updateCanvasSize(
        { width: preset.width, height: preset.height },
        "preset"
      );
    }
  };

  const handleFpsChange = (value: string) => {
    const fps = parseFloat(value);
    updateProjectFps(fps);
  };

  if (isExpanded) {
    return (
      <FullscreenToolbar
        {...{
          hasAnyElements,
          onToggleExpanded,
          currentTime,
          setCurrentTime,
          toggle,
          getTotalDuration,
        }}
      />
    );
  }

  return (
    <div
      data-toolbar
      className="flex items-center justify-between gap-2 h-auto pb-5 px-5 pt-4 w-full"
    >
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Select
            value={getDisplayName()}
            onValueChange={handleAspectRatioChange}
          >
            <SelectTrigger className="h-7 w-fit gap-1 bg-transparent border-none text-xs text-muted-foreground hover:text-foreground focus:ring-0 px-2">
              <SelectValue placeholder="Aspect ratio" />
            </SelectTrigger>
            <SelectContent>
              {canvasPresets.map((preset) => (
                <SelectItem key={preset.name} value={preset.name}>
                  {preset.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={(activeProject?.fps || 30).toString()}
            onValueChange={handleFpsChange}
          >
            <SelectTrigger className="h-7 w-fit gap-1 bg-transparent border-none text-xs text-muted-foreground hover:text-foreground focus:ring-0 px-2">
              <SelectValue placeholder="Frame rate" />
            </SelectTrigger>
            <SelectContent>
              {FPS_PRESETS.map((preset) => (
                <SelectItem key={preset.value} value={preset.value}>
                  {preset.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="text"
          size="icon"
          onClick={toggle}
          disabled={!hasAnyElements}
          className="h-auto p-0"
        >
          {isPlaying ? (
            <Pause className="h-3 w-3" />
          ) : (
            <Play className="h-3 w-3" />
          )}
        </Button>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="text"
              size="icon"
              className="h-auto p-0 mr-1"
              title="Toggle layout guide"
            >
              <SocialsIcon className="!size-6" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80">
            <div className="grid gap-4">
              <div className="space-y-2">
                <h4 className="font-medium leading-none">Layout guide</h4>
                <p className="text-sm text-muted-foreground">
                  Show platform-specific layout guides to help align your
                  content with interface elements like profile pictures,
                  usernames, and interaction buttons.
                </p>
              </div>
              <div className="grid gap-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="none"
                    checked={layoutGuide.platform === null}
                    onCheckedChange={() =>
                      toggleLayoutGuide(layoutGuide.platform || "tiktok")
                    }
                  />
                  <Label htmlFor="none">None</Label>
                </div>
                {Object.entries(PLATFORM_LAYOUTS).map(([platform, label]) => (
                  <div key={platform} className="flex items-center space-x-2">
                    <Checkbox
                      id={platform}
                      checked={layoutGuide.platform === platform}
                      onCheckedChange={() =>
                        toggleLayoutGuide(platform as PlatformLayout)
                      }
                    />
                    <Label htmlFor={platform}>{label}</Label>
                  </div>
                ))}
              </div>
            </div>
          </PopoverContent>
        </Popover>
        <Button
          variant="text"
          size="icon"
          className="size-4!"
          onClick={onToggleExpanded}
          title="Enter fullscreen"
        >
          <Expand className="size-4!" />
        </Button>
      </div>
    </div>
  );
}
