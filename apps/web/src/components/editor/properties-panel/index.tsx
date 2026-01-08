"use client";

import { useMediaStore } from "@/stores/media-store";
import { useTimelineStore } from "@/stores/timeline-store";
import { usePanelStore } from "@/stores/panel-store";
import { ScrollArea } from "../../ui/scroll-area";
import { AudioProperties } from "./audio-properties";
import { MediaProperties } from "./media-properties";
import { TextProperties } from "./text-properties";
import { SquareSlashIcon, X } from "lucide-react";
import { Button } from "../../ui/button";

export function PropertiesPanel() {
  const { selectedElements, tracks } = useTimelineStore();
  const { mediaFiles } = useMediaStore();
  const setInspectorOpen = usePanelStore((s) => s.setInspectorOpen);

  return (
    <div className="flex flex-col h-full bg-panel rounded-sm">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border/50">
        <span className="text-sm font-medium">Inspector</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={() => setInspectorOpen(false)}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex-1 min-h-0">
        {selectedElements.length > 0 ? (
          <ScrollArea className="h-full">
            {selectedElements.map(({ trackId, elementId }) => {
              const track = tracks.find((t) => t.id === trackId);
              const element = track?.elements.find((e) => e.id === elementId);

              if (element?.type === "text") {
                return (
                  <div key={elementId}>
                    <TextProperties element={element} trackId={trackId} />
                  </div>
                );
              }
              if (element?.type === "media") {
                const mediaFile = mediaFiles.find(
                  (file) => file.id === element.mediaId
                );

                if (mediaFile?.type === "audio") {
                  return <AudioProperties key={elementId} element={element} />;
                }

                return (
                  <div key={elementId}>
                    <MediaProperties element={element} />
                  </div>
                );
              }
              return null;
            })}
          </ScrollArea>
        ) : (
          <EmptyView />
        )}
      </div>
    </div>
  );
}

function EmptyView() {
  return (
    <div className="h-full p-4 flex flex-col items-center justify-center gap-3">
      <SquareSlashIcon
        className="w-10 h-10 text-muted-foreground"
        strokeWidth={1.5}
      />
      <div className="flex flex-col gap-2 text-center">
        <p className="text-lg font-medium">It’s empty here</p>
        <p className="text-sm text-muted-foreground text-balance">
          Click an element on the timeline to edit its properties
        </p>
      </div>
    </div>
  );
}
