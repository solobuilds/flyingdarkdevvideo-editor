"use client";

import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAiToolExecutor } from "@/hooks/use-ai-tool-executor";
import { getIconSvgUrl } from "@/lib/iconify-api";

export function StickerSearchResults({ results }: { results: string[] }) {
  const { executeTool } = useAiToolExecutor();

  if (!results || results.length === 0) {
    return (
      <div className="text-xs text-muted-foreground p-2">
        No stickers found.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 w-full mt-2">
      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1">
        Sticker Results
      </div>
      <div className="grid grid-cols-2 gap-2">
        {results.map((iconName) => (
          <div
            key={iconName}
            className="group relative flex flex-col items-center gap-2 p-3 rounded-xl bg-background/50 border border-border/40 hover:border-primary/40 transition-all hover:bg-background/80"
          >
            <div className="h-12 w-12 rounded-lg bg-primary/5 flex items-center justify-center overflow-hidden">
              <img
                src={getIconSvgUrl(iconName, { width: 48, height: 48 })}
                alt={iconName}
                className="h-10 w-10 object-contain"
                loading="lazy"
              />
            </div>
            <span className="text-[10px] text-muted-foreground truncate w-full text-center px-1">
              {iconName.split(":").pop()}
            </span>

            <Button
              size="icon"
              variant="secondary"
              className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 shadow-sm"
              onClick={() =>
                executeTool({
                  function: {
                    name: "add_sticker",
                    arguments: JSON.stringify({ iconName }),
                  },
                })
              }
            >
              <PlusIcon className="h-3 w-3" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
