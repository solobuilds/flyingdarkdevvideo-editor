"use client";

import { MusicIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAiToolExecutor } from "@/hooks/use-ai-tool-executor";

interface SoundResult {
  id: number;
  name: string;
  duration: number;
  username: string;
}

export function SoundSearchResults({ results }: { results: SoundResult[] }) {
  const { executeTool } = useAiToolExecutor();

  if (!results || results.length === 0) {
    return (
      <div className="text-xs text-muted-foreground p-2">No sounds found.</div>
    );
  }

  return (
    <div className="flex flex-col gap-2 w-full mt-2">
      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1">
        Sound Results
      </div>
      <div className="grid gap-2">
        {results.map((sound) => (
          <div
            key={sound.id}
            className="group flex items-center justify-between gap-3 p-2.5 rounded-xl bg-background/50 border border-border/40 hover:border-primary/40 transition-all hover:bg-background/80"
          >
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <MusicIcon className="h-4 w-4 text-primary" />
              </div>
              <div className="flex flex-col overflow-hidden">
                <span className="text-xs font-medium truncate leading-tight">
                  {sound.name}
                </span>
                <span className="text-[10px] text-muted-foreground truncate">
                  {sound.duration.toFixed(1)}s • by {sound.username}
                </span>
              </div>
            </div>
            <Button
              size="icon"
              variant="secondary"
              className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 shadow-sm"
              onClick={() =>
                executeTool({
                  function: {
                    name: "add_sound_effect",
                    arguments: JSON.stringify({ soundId: sound.id }),
                  },
                })
              }
            >
              <PlusIcon className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
