"use client";

import { PlusIcon, VideoIcon, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAiToolExecutor } from "@/hooks/use-ai-tool-executor";

interface MediaResult {
  id: string;
  title: string;
  url: string;
  type: "video" | "image";
  duration: number;
}

export function MediaSearchResults({ results }: { results: MediaResult[] }) {
  const { executeTool } = useAiToolExecutor();

  if (!results || results.length === 0) {
    return (
      <div className="text-xs text-muted-foreground p-2">No media found.</div>
    );
  }

  return (
    <div className="flex flex-col gap-2 w-full mt-2">
      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1">
        Stock {results[0].type}s
      </div>
      <div className="grid gap-2">
        {results.map((media) => {
          const mediaUrl = media.url || (media as any).mediaUrl;
          return (
            <div
              key={media.id}
              className="group flex flex-col gap-0 rounded-xl bg-background/50 border border-border/40 overflow-hidden hover:border-primary/40 transition-all"
            >
              <div className="relative aspect-video bg-black/20 overflow-hidden">
                {media.type === "video" ? (
                  <video
                    src={mediaUrl}
                    className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                    muted
                    onMouseOver={(e) => e.currentTarget.play()}
                    onMouseOut={(e) => {
                      e.currentTarget.pause();
                      e.currentTarget.currentTime = 0;
                    }}
                  />
                ) : (
                  <img
                    src={mediaUrl}
                    alt={media.title}
                    className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                  />
                )}

                <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/60 backdrop-blur-sm text-[10px] text-white flex items-center gap-1">
                  {media.type === "video" ? (
                    <VideoIcon className="h-2.5 w-2.5" />
                  ) : (
                    <ImageIcon className="h-2.5 w-2.5" />
                  )}
                  {media.type === "video" ? `${media.duration}s` : "Image"}
                </div>

                <Button
                  size="sm"
                  className="absolute bottom-2 right-2 h-7 gap-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                  onClick={() =>
                    executeTool({
                      function: {
                        name: "add_media",
                        arguments: JSON.stringify({
                          mediaUrl,
                          type: media.type,
                          duration: media.duration,
                        }),
                      },
                    })
                  }
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
              <div className="p-2">
                <span className="text-xs font-medium truncate block">
                  {media.title}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
