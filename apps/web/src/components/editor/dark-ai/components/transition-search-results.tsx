"use client";

import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAiToolExecutor } from "@/hooks/use-ai-tool-executor";
import { useTimelineStore } from "@/stores/timeline-store";

interface TransitionResult {
  id: string;
  name: string;
  kind: string;
  duration: number;
  direction?: string;
  preview: string;
}

export function TransitionSearchResults({
  results,
}: {
  results: TransitionResult[];
}) {
  const { executeTool } = useAiToolExecutor();
  const { selectedElements } = useTimelineStore();

  if (!results || results.length === 0) {
    return (
      <div className="text-xs text-muted-foreground p-2">
        No transitions found.
      </div>
    );
  }

  const hasSelection = selectedElements.length > 0;

  return (
    <div className="flex flex-col gap-2 w-full mt-2">
      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1 flex justify-between items-center">
        <span>Transition Results</span>
        {!hasSelection && (
          <span className="text-[9px] lowercase italic opacity-70">
            Select a clip to apply
          </span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {results.map((t) => (
          <div
            key={t.id}
            className="group relative flex flex-col gap-0 rounded-xl bg-background/50 border border-border/40 overflow-hidden hover:border-primary/40 transition-all hover:bg-background/80"
          >
            <div className="relative aspect-video bg-muted overflow-hidden">
              <img
                src={t.preview}
                alt={t.name}
                className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                loading="lazy"
              />

              <Button
                size="sm"
                className="absolute bottom-1.5 right-1.5 h-6 gap-1 px-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                disabled={!hasSelection}
                onClick={() => {
                  if (selectedElements.length > 0) {
                    const target =
                      selectedElements[selectedElements.length - 1];
                    executeTool({
                      function: {
                        name: "add_transition",
                        arguments: JSON.stringify({
                          elementId: target.elementId,
                          position: "out",
                          kind: t.kind,
                          duration: t.duration,
                          direction: t.direction,
                        }),
                      },
                    });
                  }
                }}
              >
                <PlusIcon className="h-3 w-3" />
                <span className="text-[10px]">Apply</span>
              </Button>
            </div>
            <div className="p-2 flex flex-col">
              <span className="text-[11px] font-medium truncate">{t.name}</span>
              <span className="text-[9px] text-muted-foreground">
                {t.duration}s • {t.kind}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
