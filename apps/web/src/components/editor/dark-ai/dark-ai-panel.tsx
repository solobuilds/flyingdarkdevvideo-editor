"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  SparklesIcon,
  XIcon,
  Undo2Icon,
  MessageSquareTextIcon,
  VideoIcon,
  Loader2Icon,
  ChevronDownIcon,
  HammerIcon,
  InfoIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  CHAT_PROVIDERS,
  VIDEO_PROVIDERS,
  type ChatProviderId,
  type VideoProviderId,
  resolveModelId,
} from "@/lib/ai/catalog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import { useDarkAiChatStore } from "@/stores/dark-ai-chat-store";
import { useProjectStore } from "@/stores/project-store";
import { useMediaStore } from "@/stores/media-store";
import { useTimelineStore } from "@/stores/timeline-store";
import { useAiToolExecutor } from "@/hooks/use-ai-tool-executor";
import { SoundSearchResults } from "./components/sound-search-results";
import { StickerSearchResults } from "./components/sticker-search-results";
import { MediaSearchResults } from "./components/media-search-results";
import { TransitionSearchResults } from "./components/transition-search-results";
import { AiProcessingIndicator } from "./components/ai-processing-indicator";

export type DarkAiPanelProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;

  /**
   * Optional: show a back button like your reference UI.
   * If not provided, it will still render an icon button (disabled).
   */
  onBack?: () => void;

  /**
   * Optional: show a "reset" / "new chat" icon button like your reference UI.
   * If not provided, we’ll wire it to "New chat" behavior.
   */
  onReset?: () => void;
};

type DarkAiTab = "chat" | "video";

type VideoJobResponse =
  | {
      jobId: string;
      status: "queued" | "processing" | "succeeded" | "failed";
      outputUrl?: string;
      error?: string;
    }
  | { error: string };

function useAutosizeTextarea(value: string, maxHeight = 140) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, [value, maxHeight]);

  return ref;
}

function formatTime(ts: number) {
  try {
    return new Date(ts).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function DarkAiPanel({
  open,
  onOpenChange,
  className,
  onBack,
  onReset,
}: DarkAiPanelProps) {
  const [activeTab, setActiveTab] = useState<DarkAiTab>("chat");

  // Chat store wiring
  const chatProviderId = useDarkAiChatStore((s) => s.providerId);
  const chatModelId = useDarkAiChatStore((s) => s.modelId);
  const chatActiveThreadId = useDarkAiChatStore((s) => s.activeThreadId);
  const chatThreads = useDarkAiChatStore((s) => s.threads);
  const chatMessagesByThreadId = useDarkAiChatStore(
    (s) => s.messagesByThreadId
  );
  const chatIsSending = useDarkAiChatStore((s) => s.isSending);
  const isThinking = useDarkAiChatStore((s) => s.isThinking);
  const isBuilding = useDarkAiChatStore((s) => s.isBuilding);
  const chatLastError = useDarkAiChatStore((s) => s.lastError);
  const mode = useDarkAiChatStore((s) => s.mode);

  const setChatProvider = useDarkAiChatStore((s) => s.setProvider);
  const setChatModel = useDarkAiChatStore((s) => s.setModel);
  const setMode = useDarkAiChatStore((s) => s.setMode);
  const ensureThread = useDarkAiChatStore((s) => s.ensureThread);
  const createThread = useDarkAiChatStore((s) => s.createThread);
  const setActiveThread = useDarkAiChatStore((s) => s.setActiveThread);
  const clearThreadMessages = useDarkAiChatStore((s) => s.clearThreadMessages);
  const sendMessageStream = useDarkAiChatStore((s) => s.sendMessageStream);
  const resetChatError = useDarkAiChatStore((s) => s.resetError);

  const { executeTool } = useAiToolExecutor();

  // Ensure we have a thread while open (but don’t mutate when closed)
  useEffect(() => {
    if (!open) return;
    ensureThread();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const effectiveThreadId = useMemo(() => {
    if (!open) return null;
    return chatActiveThreadId ?? ensureThread();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, chatActiveThreadId]);

  const messages = useMemo(() => {
    if (!effectiveThreadId) return [];
    return chatMessagesByThreadId[effectiveThreadId] ?? [];
  }, [chatMessagesByThreadId, effectiveThreadId]);

  const activeThreadTitle = useMemo(() => {
    if (!effectiveThreadId) return "Dark-Ai Chat";
    const t = chatThreads[effectiveThreadId];
    return t?.title || "Dark-Ai Chat";
  }, [chatThreads, effectiveThreadId]);

  const { activeProject } = useProjectStore();
  const addMediaFile = useMediaStore((s) => s.addMediaFile);

  // Video tab state
  const [videoProviderId, setVideoProviderId] =
    useState<VideoProviderId>("freepik");
  const [videoModelId, setVideoModelId] = useState<string>(
    resolveModelId("freepik", VIDEO_PROVIDERS.freepik.defaultModelId)
  );
  const [isCreatingVideoJob, setIsCreatingVideoJob] = useState(false);
  const [videoJobId, setVideoJobId] = useState<string | null>(null);
  const [videoOutputUrl, setVideoOutputUrl] = useState<string | null>(null);
  const [isImportingVideo, setIsImportingVideo] = useState(false);
  const [videoLastError, setVideoLastError] = useState<string | null>(null);
  const [videoProgress, setVideoProgress] = useState<number>(0);
  const [videoProgressMessage, setVideoProgressMessage] = useState<string>("");

  useEffect(() => {
    // Keep model id valid whenever provider changes
    setVideoModelId((prev) => resolveModelId(videoProviderId, prev));
  }, [videoProviderId]);

  // Composer state (shared)
  const [composerText, setComposerText] = useState("");
  const inputRef = useAutosizeTextarea(composerText);

  const scrollerRef = useRef<HTMLDivElement | null>(null);

  // Focus + scroll management
  useEffect(() => {
    if (!open) return;

    const t = window.setTimeout(() => {
      inputRef.current?.focus();
      // best effort scroll to bottom for chat
      if (activeTab === "chat") {
        const el = scrollerRef.current;
        if (el) el.scrollTop = el.scrollHeight;
      }
    }, 50);

    return () => window.clearTimeout(t);
  }, [open, activeTab, inputRef]);

  useEffect(() => {
    if (!open) return;
    if (activeTab !== "chat") return;

    const el = scrollerRef.current;
    if (!el) return;

    // keep it simple: always scroll to bottom when message count changes
    el.scrollTop = el.scrollHeight;
  }, [open, activeTab, messages.length]);

  const rootClassName = useMemo(() => {
    return cn(
      "relative h-full",
      "bg-panel/95 backdrop-blur supports-[backdrop-filter]:bg-panel/80",
      "border border-border/60",
      "rounded-xl overflow-hidden",
      "shadow-xl",
      className
    );
  }, [className]);

  const { tracks } = useTimelineStore();

  async function handleSendChat() {
    if (!open) return;
    if (activeTab !== "chat") return;

    const text = composerText.trim();
    if (!text) return;

    if (!effectiveThreadId) return;

    setComposerText("");
    resetChatError();

    // Create a minimal summary of the timeline for the AI context
    const timelineSummary = {
      tracks: tracks.map((t) => ({
        id: t.id,
        name: t.name,
        type: t.type,
        elements: t.elements.map((e) => ({
          id: e.id,
          name: e.name,
          type: e.type,
          startTime: e.startTime,
          duration: e.duration,
          // For text elements, include content for better context
          content: e.type === "text" ? (e as any).content : undefined,
        })),
      })),
      project: {
        backgroundColor: activeProject?.backgroundColor,
        backgroundType: activeProject?.backgroundType,
        blurIntensity: activeProject?.blurIntensity,
        canvasSize: activeProject?.canvasSize,
      },
    };

    await sendMessageStream({
      message: text,
      threadId: effectiveThreadId,
      providerId: chatProviderId,
      modelId: chatModelId,
      context: timelineSummary,
      onToolCall: (toolCall) => {
        // We'll handle tool calls here or via a dedicated hook/emitter
        console.log("AI Tool Call:", toolCall);
        executeTool(toolCall);
      },
    });
  }

  async function handleCreateVideoJob() {
    if (!open) return;
    if (activeTab !== "video") return;

    const prompt = composerText.trim();
    if (!prompt) return;

    setIsCreatingVideoJob(true);
    setVideoLastError(null);
    setVideoJobId(null);
    setVideoOutputUrl(null);
    setVideoProgress(0);
    setVideoProgressMessage("Initializing...");

    try {
      const res = await fetch("/api/dark-ai/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerId: videoProviderId,
          modelId: videoModelId,
          prompt,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          data?.error || `Failed to start generation (${res.status})`
        );
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("Failed to read response stream");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const eventMatch = line.match(/^event: (.*)$/m);
          const dataMatch = line.match(/^data: (.*)$/m);

          if (eventMatch && dataMatch) {
            const event = eventMatch[1];
            const data = JSON.parse(dataMatch[1]);

            if (event === "progress") {
              setVideoProgress(data.percentage);
              setVideoProgressMessage(data.message);
            } else if (event === "success") {
              setVideoOutputUrl(data.outputUrl);
              setVideoJobId(data.jobId);
              setComposerText("");
            } else if (event === "error") {
              throw new Error(data.error);
            }
          }
        }
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to create job";
      setVideoLastError(msg);
    } finally {
      setIsCreatingVideoJob(false);
      setVideoProgress(0);
      setVideoProgressMessage("");
    }
  }

  async function handlePrimaryAction() {
    if (activeTab === "chat") return handleSendChat();
    return handleCreateVideoJob();
  }

  function handleComposerKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== "Enter") return;

    // Shift+Enter => newline
    if (e.shiftKey) return;

    // Enter => submit
    e.preventDefault();
    handlePrimaryAction();
  }

  function handleResetInternal() {
    if (onReset) {
      onReset();
      return;
    }

    if (activeTab === "chat") {
      // "New chat" behavior: create new thread and clear composer
      const id = createThread("Dark-Ai Chat");
      setActiveThread(id);
      setComposerText("");
      return;
    }

    // Video: reset job + errors + composer
    setVideoJobId(null);
    setVideoOutputUrl(null);
    setVideoLastError(null);
    setComposerText("");
  }

  const chatModels = CHAT_PROVIDERS[chatProviderId].models;
  const videoModels = VIDEO_PROVIDERS[videoProviderId].models;

  async function handleImportGeneratedVideo() {
    if (!activeProject) {
      setVideoLastError("No active project");
      return;
    }
    if (!videoOutputUrl) {
      setVideoLastError("No output URL to import");
      return;
    }

    setIsImportingVideo(true);
    setVideoLastError(null);

    try {
      const res = await fetch(
        `/api/dark-ai/video/download?url=${encodeURIComponent(videoOutputUrl)}`,
        { method: "GET" }
      );

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(
          text || `Failed to download generated video (${res.status})`
        );
      }

      const blob = await res.blob();
      const contentType = blob.type || "video/mp4";
      const ext = contentType.includes("webm") ? "webm" : "mp4";
      const filename = `dark-ai-${videoJobId ?? "generated"}.${ext}`;

      const file = new File([blob], filename, { type: contentType });

      // Minimal MediaFile payload; store will generate id + persist to OPFS/IndexedDB
      await addMediaFile(activeProject.id, {
        name: filename,
        type: "video",
        file,
        url: URL.createObjectURL(file),
        width: 0,
        height: 0,
        duration: 0,
        ephemeral: false,
      });
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "Failed to import generated video";
      setVideoLastError(msg);
    } finally {
      setIsImportingVideo(false);
    }
  }

  const isPrimaryDisabled = useMemo(() => {
    const trimmed = composerText.trim();
    if (!trimmed) return true;

    if (activeTab === "chat") return chatIsSending;
    return isCreatingVideoJob;
  }, [composerText, activeTab, chatIsSending, isCreatingVideoJob]);

  return (
    <aside
      aria-label="Dark-Ai panel"
      data-open={open ? "true" : "false"}
      className={cn(
        "pointer-events-auto",
        open ? "block" : "hidden",
        rootClassName
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/60">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="text"
            size="icon"
            className="h-8 w-8"
            onClick={onBack}
            disabled={!onBack}
            aria-label="Back"
          >
            <Undo2Icon className="h-4 w-4" />
          </Button>

          <div className="flex flex-col leading-tight">
            <p className="text-sm font-medium">Ask Dark-Ai</p>
            <p className="text-[11px] text-muted-foreground">
              {activeTab === "chat" ? activeThreadTitle : "Video Generator"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="text"
            size="icon"
            className="h-8 w-8"
            onClick={handleResetInternal}
            aria-label="Reset"
            title={activeTab === "chat" ? "New chat" : "Reset"}
          >
            <SparklesIcon className="h-4 w-4" />
          </Button>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="text"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                aria-label="Example commands"
              >
                <InfoIcon className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80" side="bottom" align="end">
              <div className="space-y-4">
                <div className="space-y-1">
                  <h4 className="font-medium leading-none">Dark-Ai Commands</h4>
                  <p className="text-xs text-muted-foreground">
                    Try these commands to see how the agent works:
                  </p>
                </div>
                <div className="grid gap-2">
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-primary uppercase tracking-wider">
                      Timeline Edits
                    </p>
                    <div className="grid gap-1">
                      {[
                        "Split the clip at 5 seconds",
                        "Delete the second element in the text track",
                        "Move the selected element to start at 10s",
                        "Duplicate that video clip",
                        "Undo last action",
                      ].map((cmd) => (
                        <button
                          key={cmd}
                          type="button"
                          className="text-left text-xs p-1.5 rounded hover:bg-accent transition-colors"
                          onClick={() => {
                            setComposerText(cmd);
                            inputRef.current?.focus();
                          }}
                        >
                          "{cmd}"
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-primary uppercase tracking-wider">
                      Assets & Effects
                    </p>
                    <div className="grid gap-1">
                      {[
                        "Add text saying 'Hello World' at start",
                        "Search for a 'pop' sound effect",
                        "Find a sticker of a happy face",
                        "Add a fade transition to this clip",
                        "Generate captions for the video",
                      ].map((cmd) => (
                        <button
                          key={cmd}
                          type="button"
                          className="text-left text-xs p-1.5 rounded hover:bg-accent transition-colors"
                          onClick={() => {
                            setComposerText(cmd);
                            inputRef.current?.focus();
                          }}
                        >
                          "{cmd}"
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Button
            type="button"
            variant="text"
            size="icon"
            className="h-8 w-8"
            onClick={() => onOpenChange(false)}
            aria-label="Close Dark-Ai"
          >
            <XIcon className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-3 pt-3">
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-border/60 bg-background/30 p-1">
          <Button
            type="button"
            variant={activeTab === "chat" ? "secondary" : "text"}
            className={cn(
              "h-9 w-full justify-center gap-2 rounded-md",
              "transition-all duration-200"
            )}
            onClick={() => setActiveTab("chat")}
            aria-pressed={activeTab === "chat"}
          >
            <MessageSquareTextIcon className="h-4 w-4" />
            <span className="text-sm font-medium">Chat</span>
          </Button>

          <Button
            type="button"
            variant={activeTab === "video" ? "secondary" : "text"}
            className={cn(
              "h-9 w-full justify-center gap-2 rounded-md",
              "transition-all duration-200"
            )}
            onClick={() => setActiveTab("video")}
            aria-pressed={activeTab === "video"}
          >
            <VideoIcon className="h-4 w-4" />
            <span className="text-sm font-medium">Video Generator</span>
          </Button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-col h-[calc(100%-44px-56px-12px)]">
        <div
          className="flex-1 overflow-auto px-4 py-4 scrollbar-hidden"
          ref={scrollerRef}
        >
          {activeTab === "chat" ? (
            <div className="flex flex-col gap-3">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center gap-3 py-8">
                  <div className="h-14 w-14 rounded-full bg-emerald-500/15 flex items-center justify-center">
                    <SparklesIcon className="h-6 w-6 text-emerald-400" />
                  </div>

                  <h2 className="text-xl font-semibold tracking-tight">
                    Ask Dark-Ai
                  </h2>

                  <p className="text-sm text-muted-foreground max-w-[320px] leading-relaxed">
                    Ask questions about editing, timeline operations, effects,
                    and workflows. Your messages stream in real-time.
                  </p>

                  <div className="pt-2 text-xs text-muted-foreground flex flex-col gap-2 items-center">
                    <div className="flex items-center gap-2">
                      <kbd className="rounded-md border border-border/60 bg-background/40 px-2 py-1 font-mono text-[11px]">
                        Enter
                      </kbd>
                      <span className="opacity-80">to send</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <kbd className="rounded-md border border-border/60 bg-background/40 px-2 py-1 font-mono text-[11px]">
                        Shift
                      </kbd>
                      <span className="opacity-70">+</span>
                      <kbd className="rounded-md border border-border/60 bg-background/40 px-2 py-1 font-mono text-[11px]">
                        Enter
                      </kbd>
                      <span className="opacity-80">for new line</span>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        "flex",
                        m.role === "user" ? "justify-end" : "justify-start"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[90%] rounded-2xl px-3 py-2 border",
                          m.role === "user"
                            ? "bg-emerald-500/10 border-emerald-500/20"
                            : m.role === "tool"
                              ? "bg-indigo-500/5 border-indigo-500/10 max-w-full"
                              : "bg-background/30 border-border/60"
                        )}
                      >
                        <div className="text-sm whitespace-pre-wrap leading-5">
                          {(() => {
                            // Helper to try parsing content as JSON if it looks like an array or object
                            const tryParseJson = (text: string) => {
                              const trimmed = text.trim();
                              if (
                                (trimmed.startsWith("[") &&
                                  trimmed.endsWith("]")) ||
                                (trimmed.startsWith("{") &&
                                  trimmed.endsWith("}"))
                              ) {
                                try {
                                  return JSON.parse(trimmed);
                                } catch {
                                  return null;
                                }
                              }
                              return null;
                            };

                            const data = tryParseJson(m.content);

                            if (data) {
                              if (Array.isArray(data) && data.length > 0) {
                                const firstItem = data[0];
                                const isObject =
                                  typeof firstItem === "object" &&
                                  firstItem !== null;

                                // Sound results
                                if (isObject && "username" in firstItem) {
                                  return <SoundSearchResults results={data} />;
                                }
                                // Sticker results (array of strings like "prefix:name")
                                if (
                                  typeof firstItem === "string" &&
                                  firstItem.includes(":")
                                ) {
                                  return (
                                    <StickerSearchResults results={data} />
                                  );
                                }
                                // Media results
                                if (
                                  isObject &&
                                  "type" in firstItem &&
                                  ("url" in firstItem ||
                                    "mediaUrl" in firstItem)
                                ) {
                                  return <MediaSearchResults results={data} />;
                                }
                                // Transition results
                                if (
                                  isObject &&
                                  "kind" in firstItem &&
                                  "preview" in firstItem
                                ) {
                                  return (
                                    <TransitionSearchResults results={data} />
                                  );
                                }
                              }
                            }

                            if (m.role === "tool") {
                              return (
                                <span className="text-[11px] text-muted-foreground italic">
                                  Action executed successfully
                                </span>
                              );
                            }

                            if (
                              m.role === "assistant" &&
                              !m.content &&
                              chatIsSending
                            ) {
                              return <AiProcessingIndicator />;
                            }

                            if (
                              m.role === "assistant" &&
                              !m.content &&
                              !chatIsSending
                            ) {
                              return (
                                <span className="text-sm text-muted-foreground">
                                  Done!
                                </span>
                              );
                            }

                            return m.content || "";
                          })()}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                          <span className="opacity-80">
                            {formatTime(m.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {isThinking && (
                    <div className="flex justify-start">
                      <div className="max-w-[85%] rounded-2xl px-3 py-2 border bg-background/30 border-border/60">
                        <div className="flex items-center gap-2">
                          <Loader2Icon className="h-3 w-3 animate-spin text-muted-foreground" />
                          <span className="text-sm text-muted-foreground animate-pulse">
                            Thinking...
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {isBuilding && (
                    <div className="flex justify-start">
                      <div className="max-w-[85%] rounded-2xl px-3 py-2 border bg-indigo-500/5 border-indigo-500/20">
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-2 text-indigo-400">
                            <HammerIcon className="h-3 w-3 animate-bounce" />
                            <span className="text-sm font-medium">
                              Building...
                            </span>
                          </div>
                          <div className="space-y-1.5">
                            <Skeleton className="h-3 w-32 bg-indigo-500/10" />
                            <Skeleton className="h-3 w-24 bg-indigo-500/10" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {chatLastError ? (
                    <div className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm">
                      <div className="font-medium">Error</div>
                      <div className="text-muted-foreground">
                        {chatLastError}
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="rounded-xl border border-border/60 bg-background/30 p-4">
                {isCreatingVideoJob ? (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-indigo-500/15 flex items-center justify-center">
                        <Loader2Icon className="h-5 w-5 text-indigo-300 animate-spin" />
                      </div>
                      <div className="flex flex-col flex-1 gap-1">
                        <div className="text-sm font-medium flex justify-between">
                          <span>Generating video...</span>
                          <span className="text-indigo-400">
                            {videoProgress}%
                          </span>
                        </div>
                        <Progress value={videoProgress} className="h-1.5" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-32 w-full rounded-lg" />
                      <p className="text-[11px] text-muted-foreground animate-pulse text-center">
                        {videoProgressMessage}
                      </p>
                    </div>
                  </div>
                ) : videoJobId || videoOutputUrl ? (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <div className="h-10 w-10 rounded-full bg-emerald-500/15 flex items-center justify-center">
                        <VideoIcon className="h-5 w-5 text-emerald-400" />
                      </div>
                      <div className="flex flex-col">
                        <div className="text-sm font-medium">
                          {videoOutputUrl
                            ? "Video ready!"
                            : "Generation queued"}
                        </div>
                        <div className="text-[11px] text-muted-foreground font-mono">
                          ID: {videoJobId}
                        </div>
                      </div>
                    </div>

                    {videoOutputUrl && (
                      <div className="space-y-3 mt-1">
                        <div className="relative aspect-video rounded-lg overflow-hidden border border-border/60 bg-black/20 group">
                          <video
                            src={videoOutputUrl}
                            className="w-full h-full object-contain"
                            controls
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            className="h-8 flex-1"
                            onClick={() => {
                              handleImportGeneratedVideo();
                            }}
                            disabled={!activeProject || isImportingVideo}
                          >
                            {isImportingVideo ? (
                              <span className="inline-flex items-center gap-2">
                                <Loader2Icon className="h-4 w-4 animate-spin" />
                                Importing…
                              </span>
                            ) : (
                              "Import to Project"
                            )}
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            className="h-8"
                            onClick={() =>
                              window.open(videoOutputUrl, "_blank")
                            }
                          >
                            View
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-indigo-500/15 flex items-center justify-center">
                      <VideoIcon className="h-5 w-5 text-indigo-300" />
                    </div>
                    <div className="flex flex-col">
                      <div className="text-sm font-medium">
                        Create a video job
                      </div>
                      <div className="text-[12px] text-muted-foreground">
                        Describe your scene below to generate.
                      </div>
                    </div>
                  </div>
                )}

                {videoLastError && (
                  <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm">
                    <div className="font-medium text-red-400">Error</div>
                    <div className="text-muted-foreground text-xs leading-relaxed">
                      {videoLastError}
                    </div>
                  </div>
                )}
              </div>

              {!isCreatingVideoJob && !videoOutputUrl && (
                <div className="text-[12px] text-muted-foreground px-1 italic opacity-80">
                  Tip: pick a provider/model above, then describe the video in
                  the composer below and press{" "}
                  <span className="font-medium text-foreground">Generate</span>.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="p-3 border-t border-border/60">
          <div className="mb-2 flex items-center gap-2 px-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="text"
                  size="sm"
                  className="h-7 gap-1 px-2 text-[11px] font-medium"
                >
                  {mode === "ask" ? (
                    <MessageSquareTextIcon className="h-3 w-3" />
                  ) : (
                    <HammerIcon className="h-3 w-3" />
                  )}
                  {mode === "ask" ? "Ask" : "Build"}
                  <ChevronDownIcon className="h-3 w-3 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-40">
                <DropdownMenuRadioGroup
                  value={mode}
                  onValueChange={(v) => setMode(v as any)}
                >
                  <DropdownMenuRadioItem value="ask" className="text-xs">
                    <div className="flex items-center gap-2">
                      <MessageSquareTextIcon className="h-3 w-3" />
                      <span>Ask</span>
                    </div>
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="build" className="text-xs">
                    <div className="flex items-center gap-2">
                      <HammerIcon className="h-3 w-3" />
                      <span>Build</span>
                    </div>
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="rounded-xl border border-border/60 bg-background/40 px-3 py-2">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={composerText}
                onChange={(e) => setComposerText(e.target.value)}
                onKeyDown={handleComposerKeyDown}
                rows={1}
                placeholder={
                  activeTab === "chat"
                    ? "Ask Dark-Ai…"
                    : "Describe the video you want (scenes, style, duration)…"
                }
                className={cn(
                  "flex-1 resize-none bg-transparent outline-none",
                  "text-sm leading-5",
                  "placeholder:text-muted-foreground",
                  "min-h-[36px] max-h-[140px]"
                )}
              />

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="text"
                  size="icon"
                  className="h-8 w-8"
                  aria-label="Mention media"
                  title="Mention media"
                  disabled={activeTab !== "chat"}
                  onClick={() => {
                    const el = inputRef.current;
                    if (!el) return;
                    const start = el.selectionStart;
                    const end = el.selectionEnd;
                    const text = el.value;
                    const before = text.substring(0, start);
                    const after = text.substring(end);
                    setComposerText(`${before}@${after}`);
                    // set cursor after @
                    setTimeout(() => {
                      el.selectionStart = el.selectionEnd = start + 1;
                      el.focus();
                    }, 0);
                  }}
                >
                  <span className="text-sm font-medium">@</span>
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => {
                    handlePrimaryAction();
                  }}
                  disabled={isPrimaryDisabled}
                  aria-label={activeTab === "chat" ? "Send" : "Generate"}
                  title={activeTab === "chat" ? "Send" : "Generate"}
                >
                  {activeTab === "chat" && chatIsSending ? (
                    <Loader2Icon className="h-4 w-4 animate-spin" />
                  ) : activeTab === "video" && isCreatingVideoJob ? (
                    <Loader2Icon className="h-4 w-4 animate-spin" />
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M22 2 11 13" />
                      <path d="M22 2 15 22l-4-9-9-4 20-7z" />
                    </svg>
                  )}
                </Button>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="opacity-80">
                {activeTab === "chat"
                  ? chatIsSending
                    ? "Streaming…"
                    : "Ready"
                  : isCreatingVideoJob
                    ? "Creating job…"
                    : "Ready"}
              </span>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-1 opacity-80 hover:opacity-100 transition-opacity outline-hidden cursor-pointer"
                  >
                    <span>
                      {activeTab === "chat"
                        ? `${CHAT_PROVIDERS[chatProviderId].label} • ${chatModelId}`
                        : `${VIDEO_PROVIDERS[videoProviderId].label} • ${videoModelId}`}
                    </span>
                    <svg
                      viewBox="0 0 24 24"
                      className="h-3 w-3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  {activeTab === "chat" ? (
                    <>
                      <DropdownMenuLabel>Chat Settings</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {Object.values(CHAT_PROVIDERS).map((p) => (
                        <DropdownMenuSub key={p.id}>
                          <DropdownMenuSubTrigger>
                            <span>{p.label}</span>
                          </DropdownMenuSubTrigger>
                          <DropdownMenuSubContent>
                            <DropdownMenuRadioGroup
                              value={chatProviderId === p.id ? chatModelId : ""}
                              onValueChange={(mId) => {
                                setChatProvider(p.id as ChatProviderId);
                                setChatModel(mId);
                              }}
                            >
                              {p.models.map((m) => (
                                <DropdownMenuRadioItem key={m.id} value={m.id}>
                                  {m.label}
                                </DropdownMenuRadioItem>
                              ))}
                            </DropdownMenuRadioGroup>
                          </DropdownMenuSubContent>
                        </DropdownMenuSub>
                      ))}
                    </>
                  ) : (
                    <>
                      <DropdownMenuLabel>Video Settings</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {Object.values(VIDEO_PROVIDERS).map((p) => (
                        <DropdownMenuSub key={p.id}>
                          <DropdownMenuSubTrigger>
                            <span>{p.label}</span>
                          </DropdownMenuSubTrigger>
                          <DropdownMenuSubContent>
                            <DropdownMenuRadioGroup
                              value={
                                videoProviderId === p.id ? videoModelId : ""
                              }
                              onValueChange={(mId) => {
                                setVideoProviderId(p.id as VideoProviderId);
                                setVideoModelId(mId);
                              }}
                            >
                              {p.models.map((m) => (
                                <DropdownMenuRadioItem key={m.id} value={m.id}>
                                  {m.label}
                                </DropdownMenuRadioItem>
                              ))}
                            </DropdownMenuRadioGroup>
                          </DropdownMenuSubContent>
                        </DropdownMenuSub>
                      ))}
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
