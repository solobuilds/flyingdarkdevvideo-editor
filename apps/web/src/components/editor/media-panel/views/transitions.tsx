"use client";

import { useMemo, useState } from "react";
import { PanelBaseView as BaseView } from "@/components/editor/panel-base-view";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  TRANSITIONS,
  getTransitionLabel,
  type TransitionDefinition,
  type TransitionKind,
} from "@/data/transitions";
import { useTimelineStore } from "@/stores/timeline-store";
import { usePlaybackStore } from "@/stores/playback-store";
import { useFrameCache } from "@/hooks/use-frame-cache";

type TransitionDragPayload = {
  type: "transition";
  transition: TransitionDefinition;
};

/**
 * Transitions browser that applies the selected transition to the currently
 * selected clip (as an outgoing transition).
 *
 * FlyingDarkDev recommended model:
 * - transitions are clip metadata (not separate elements)
 * - we apply `outTransition` on the selected media clip
 * - renderer will blend adjacent clips around the cut point
 */
export function TransitionsView() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { currentTime } = usePlaybackStore();

  const { invalidateCache } = useFrameCache();
  const { selectedElements, tracks, setElementOutTransition } =
    useTimelineStore();

  const transitions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TRANSITIONS;

    return TRANSITIONS.filter((t) => {
      const label = getTransitionLabel(t).toLowerCase();
      const kind = t.kind.toLowerCase();
      const dir = (t.direction ?? "").toLowerCase();
      return (
        label.includes(q) ||
        kind.includes(q) ||
        dir.includes(q) ||
        t.id.toLowerCase() === q
      );
    });
  }, [query]);

  const selected = useMemo<TransitionDefinition | null>(() => {
    if (!selectedId) return null;
    return TRANSITIONS.find((t) => t.id === selectedId) ?? null;
  }, [selectedId]);

  const grouped = useMemo(() => groupByKind(transitions), [transitions]);

  const selectedClipTarget = useMemo(() => {
    if (selectedElements.length === 0) return null;

    // Prefer the most recently selected (last) element
    const { trackId, elementId } =
      selectedElements[selectedElements.length - 1];
    const track = tracks.find((t) => t.id === trackId);
    const element = track?.elements.find((e) => e.id === elementId);

    if (!track || !element) return null;
    if (element.type !== "media") return null;

    return { trackId, elementId, element };
  }, [selectedElements, tracks]);

  const applyDisabledReason = useMemo(() => {
    if (!selectedId) return "Select a transition";
    if (selectedElements.length === 0) return "Select a clip on the timeline";
    if (!selectedClipTarget) return "Select a media clip (not text)";
    return null;
  }, [selectedId, selectedElements.length, selectedClipTarget]);

  const handleApplyToSelectedClip = () => {
    if (!selected) {
      // eslint-disable-next-line no-console
      console.info("[Transitions] Apply clicked but no transition selected");
      return;
    }
    if (!selectedClipTarget) {
      // eslint-disable-next-line no-console
      console.info("[Transitions] Apply clicked but no media clip selected", {
        selectedElements,
      });
      return;
    }

    // eslint-disable-next-line no-console
    console.info("[Transitions] Applying outTransition", {
      transition: selected,
      target: {
        trackId: selectedClipTarget.trackId,
        elementId: selectedClipTarget.elementId,
        name: selectedClipTarget.element.name,
      },
    });

    if (selected.kind === "none" || selected.duration === 0) {
      // Clear transition
      setElementOutTransition(
        selectedClipTarget.trackId,
        selectedClipTarget.elementId,
        null
      );
      invalidateCache();
      return;
    }

    setElementOutTransition(
      selectedClipTarget.trackId,
      selectedClipTarget.elementId,
      {
        kind: selected.kind,
        duration: selected.duration,
        ...(selected.direction ? { direction: selected.direction } : {}),
      }
    );
    invalidateCache();
  };

  const handleDragStart = (
    e: React.DragEvent,
    transition: TransitionDefinition
  ) => {
    // Allow dropping onto the timeline to apply to a clip.
    // Timeline currently recognizes "application/x-timeline-element" and "application/x-media-item".
    // We add a dedicated transition mime type and keep a JSON payload.
    const payload: TransitionDragPayload = { type: "transition", transition };

    e.dataTransfer.effectAllowed = "copy";
    e.dataTransfer.setData("application/x-transition", JSON.stringify(payload));

    // Some browsers require at least one "text/plain" entry for drag to function consistently.
    e.dataTransfer.setData("text/plain", `transition:${transition.id}`);
  };

  return (
    <BaseView className="p-0">
      <div className="p-3 space-y-3">
        <div className="flex items-center gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search transition…"
          />
          <Button
            variant="outline"
            onClick={() => {
              setQuery("");
            }}
          >
            Clear
          </Button>
        </div>

        {selectedClipTarget ? (
          <div className="rounded-md border bg-background p-3 text-xs text-muted-foreground">
            Applying to:{" "}
            <span className="font-medium text-foreground">
              {selectedClipTarget.element.name}
            </span>
          </div>
        ) : (
          <div className="rounded-md border bg-background p-3 text-xs text-muted-foreground">
            Select a media clip on the timeline to apply transitions.
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          {transitions.map((t) => {
            const isSelected = t.id === selectedId;
            return (
              <button
                key={t.id}
                type="button"
                draggable
                onDragStart={(e) => handleDragStart(e, t)}
                onClick={() => setSelectedId(t.id)}
                className={cn(
                  "group text-left rounded-md border bg-background overflow-hidden",
                  "hover:border-foreground/20 hover:shadow-sm transition-all",
                  isSelected && "ring-2 ring-primary border-primary/30"
                )}
                title="Drag to the timeline to apply"
              >
                <div className="relative aspect-square bg-muted flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={t.preview}
                    alt={getTransitionLabel(t)}
                    className="h-full w-full object-cover"
                    loading="lazy"
                    draggable={false}
                  />
                </div>
                <div className="p-2">
                  <div className="text-xs font-medium truncate">
                    {getTransitionLabel(t)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="rounded-md border bg-background p-3 space-y-2">
          <div className="text-sm font-medium">Selection</div>

          {selected ? (
            <>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="capitalize">{selected.kind}</span>
                <span>{formatSeconds(selected.duration)}</span>
              </div>

              {selected.direction ? (
                <div className="text-xs text-muted-foreground">
                  {selected.direction.replace("from-", "from ")}
                </div>
              ) : null}

              <Button
                className="w-full"
                onClick={handleApplyToSelectedClip}
                disabled={!!applyDisabledReason}
                title={applyDisabledReason ?? undefined}
              >
                Apply
              </Button>
              {applyDisabledReason ? (
                <div className="text-[11px] text-muted-foreground">
                  {applyDisabledReason}
                </div>
              ) : null}

              <div className="text-[11px] text-muted-foreground">
                Outgoing transition • Current time: {formatSeconds(currentTime)}
              </div>
            </>
          ) : (
            <div className="text-xs text-muted-foreground">
              Select a transition to apply.
            </div>
          )}
        </div>
      </div>
    </BaseView>
  );
}

function groupByKind(
  items: TransitionDefinition[]
): Record<TransitionKind, TransitionDefinition[]> {
  const out: Record<TransitionKind, TransitionDefinition[]> = {
    none: [],
    fade: [],
    slide: [],
    wipe: [],
    flip: [],
    clockWipe: [],
    star: [],
    circle: [],
    rectangle: [],
  };

  for (const t of items) out[t.kind].push(t);

  // Keep stable order within kind based on catalog order (already stable).
  return out;
}

function kindLabel(kind: TransitionKind): string {
  switch (kind) {
    case "clockWipe":
      return "clock wipe";
    default:
      return kind;
  }
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec)) return "0s";
  if (sec === 0) return "0s";
  // Show 0.5s style for halves; otherwise 1s, 2s...
  const rounded = Math.round(sec * 10) / 10;
  return `${rounded}s`;
}
