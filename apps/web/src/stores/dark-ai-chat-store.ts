import { create } from "zustand";
import { persist } from "zustand/middleware";
import { nanoid } from "nanoid";
import {
  CHAT_PROVIDERS,
  type ChatProviderId,
  resolveModelId,
} from "@/lib/ai/catalog";

export type DarkAiChatMode = "ask" | "build";
export type DarkAiChatRole = "user" | "assistant" | "system" | "tool";

export type DarkAiChatMessage = {
  id: string;
  role: DarkAiChatRole;
  content: string;
  createdAt: number; // epoch ms
  provider: ChatProviderId;
  model: string;
  mode?: DarkAiChatMode;
  toolCallId?: string; // for tool role
};

export type DarkAiChatThread = {
  id: string;
  title?: string;
  createdAt: number; // epoch ms
  updatedAt: number; // epoch ms
};

export type DarkAiChatStoreState = {
  // Provider/model selection (for the chat tab)
  providerId: ChatProviderId;
  modelId: string;
  mode: DarkAiChatMode;

  // Threads + messages
  activeThreadId: string | null;
  threads: Record<string, DarkAiChatThread>;
  messagesByThreadId: Record<string, DarkAiChatMessage[]>;

  // UI state
  isSending: boolean;
  isThinking: boolean;
  isBuilding: boolean;
  lastError: string | null;

  // Actions
  setProvider: (providerId: ChatProviderId) => void;
  setModel: (modelId: string) => void;
  setMode: (mode: DarkAiChatMode) => void;

  ensureThread: () => string;
  setActiveThread: (threadId: string | null) => void;
  createThread: (title?: string) => string;
  renameThread: (threadId: string, title: string) => void;
  deleteThread: (threadId: string) => void;
  clearThreadMessages: (threadId: string) => void;

  appendMessage: (
    msg: Omit<DarkAiChatMessage, "id" | "createdAt"> & {
      id?: string;
      createdAt?: number;
    }
  ) => string;

  updateMessage: (
    threadId: string,
    messageId: string,
    patch: Partial<Pick<DarkAiChatMessage, "content">>
  ) => void;

  resetError: () => void;

  /**
   * Convenience helper: send message via API and stream assistant response.
   * This is intended for Next.js route handler `/api/dark-ai/chat`.
   *
   * Expected request body:
   * {
   *   threadId: string,
   *   providerId: "openai"|"gemini",
   *   modelId: string,
   *   message: string
   * }
   *
   * Response: text/event-stream (SSE), where each event contains chunk text.
   * - event: "delta"   data: string
   * - event: "done"    data: ""
   * - event: "error"   data: string
   */
  addToolResult: (args: {
    toolCallId: string;
    content: string;
    threadId?: string;
  }) => void;

  sendMessageStream: (args: {
    message: string;
    threadId?: string;
    providerId?: ChatProviderId;
    modelId?: string;
    onToolCall?: (toolCall: any) => void;
    context?: any;
  }) => Promise<string[]>; // Returns list of tool call IDs

  continueChatWithToolResults: (args: {
    threadId?: string;
    providerId?: ChatProviderId;
    modelId?: string;
    onToolCall?: (toolCall: any) => void;
    context?: any;
  }) => Promise<void>;
};

function now() {
  return Date.now();
}

function defaultProvider(): ChatProviderId {
  return "openai";
}

function defaultModelFor(providerId: ChatProviderId): string {
  return resolveModelId(providerId, CHAT_PROVIDERS[providerId].defaultModelId);
}

function safeResolveModel(providerId: ChatProviderId, modelId?: string | null) {
  return resolveModelId(providerId, modelId ?? undefined);
}

/**
 * Minimal SSE parser for fetch streamed responses.
 * Supports "event:" and "data:" lines.
 */
async function readSseStream(
  res: Response,
  onEvent: (eventName: string, data: string) => void
) {
  const reader = res.body?.getReader();
  if (!reader) throw new Error("Streaming not supported: no response body");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    // SSE messages are separated by double newlines
    let idx: number;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const raw = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);

      let eventName = "message";
      let data = "";

      for (const line of raw.split("\n")) {
        const trimmed = line.trimEnd();
        if (trimmed.startsWith("event:")) {
          eventName = trimmed.slice("event:".length).trim();
        } else if (trimmed.startsWith("data:")) {
          const chunk = trimmed.slice("data:".length);
          data += (data ? "\n" : "") + chunk;
        }
      }

      onEvent(eventName, data);
    }
  }
}

export const useDarkAiChatStore = create<DarkAiChatStoreState>()(
  persist(
    (set, get) => ({
      providerId: defaultProvider(),
      modelId: defaultModelFor(defaultProvider()),
      mode: "ask",

      activeThreadId: null,
      threads: {},
      messagesByThreadId: {},

      isSending: false,
      isThinking: false,
      isBuilding: false,
      lastError: null,

      setProvider: (providerId) => {
        const modelId = safeResolveModel(providerId, undefined);
        set({ providerId, modelId });
      },

      setModel: (modelId) => {
        const { providerId } = get();
        set({ modelId: safeResolveModel(providerId, modelId) });
      },

      setMode: (mode) => set({ mode }),

      ensureThread: () => {
        const { activeThreadId, threads } = get();
        if (activeThreadId && threads[activeThreadId]) return activeThreadId;
        return get().createThread();
      },

      setActiveThread: (threadId) => set({ activeThreadId: threadId }),

      createThread: (title) => {
        const id = nanoid();
        const t: DarkAiChatThread = {
          id,
          title,
          createdAt: now(),
          updatedAt: now(),
        };

        set((s) => ({
          activeThreadId: id,
          threads: { ...s.threads, [id]: t },
          messagesByThreadId: { ...s.messagesByThreadId, [id]: [] },
          lastError: null,
        }));

        return id;
      },

      renameThread: (threadId, title) => {
        set((s) => {
          const existing = s.threads[threadId];
          if (!existing) return s;
          return {
            threads: {
              ...s.threads,
              [threadId]: { ...existing, title, updatedAt: now() },
            },
          };
        });
      },

      deleteThread: (threadId) => {
        set((s) => {
          const nextThreads = { ...s.threads };
          const nextMessages = { ...s.messagesByThreadId };
          delete nextThreads[threadId];
          delete nextMessages[threadId];

          const activeThreadId =
            s.activeThreadId === threadId ? null : s.activeThreadId;

          return {
            threads: nextThreads,
            messagesByThreadId: nextMessages,
            activeThreadId,
          };
        });
      },

      clearThreadMessages: (threadId) => {
        set((s) => ({
          messagesByThreadId: { ...s.messagesByThreadId, [threadId]: [] },
        }));
      },

      appendMessage: (msg) => {
        const { providerId: storeProviderId, modelId: storeModelId } = get();
        const threadId = get().ensureThread();

        const providerId = msg.provider ?? storeProviderId;
        const modelId = msg.model ?? storeModelId;

        const id = msg.id ?? nanoid();
        const createdAt = msg.createdAt ?? now();

        const full: DarkAiChatMessage = {
          id,
          role: msg.role,
          content: msg.content,
          createdAt,
          provider: providerId,
          model: modelId,
          toolCallId: msg.toolCallId,
        };

        set((s) => {
          const prev = s.messagesByThreadId[threadId] ?? [];
          const next = [...prev, full];
          const thread = s.threads[threadId];
          return {
            messagesByThreadId: { ...s.messagesByThreadId, [threadId]: next },
            threads: thread
              ? {
                  ...s.threads,
                  [threadId]: { ...thread, updatedAt: now() },
                }
              : s.threads,
          };
        });

        return id;
      },

      updateMessage: (threadId, messageId, patch) => {
        set((s) => {
          const prev = s.messagesByThreadId[threadId] ?? [];
          const next = prev.map((m) =>
            m.id === messageId ? { ...m, ...patch } : m
          );
          return {
            messagesByThreadId: { ...s.messagesByThreadId, [threadId]: next },
          };
        });
      },

      resetError: () => set({ lastError: null }),

      addToolResult: ({ toolCallId, content, threadId }) => {
        const useThreadId = threadId ?? get().ensureThread();
        get().appendMessage({
          role: "tool",
          content,
          toolCallId,
        });
      },

      sendMessageStream: async ({
        message,
        threadId,
        providerId,
        modelId,
        onToolCall,
        context,
      }) => {
        const state = get();
        const effectiveProvider = providerId ?? state.providerId;
        const effectiveModel = safeResolveModel(
          effectiveProvider,
          modelId ?? state.modelId
        );
        const effectiveMode = state.mode;

        const trimmed = message.trim();
        if (!trimmed) return [];

        const useThreadId = threadId ?? state.ensureThread();

        // Optimistically append user message
        get().appendMessage({
          role: "user",
          content: trimmed,
          provider: effectiveProvider,
          model: effectiveModel,
          mode: effectiveMode,
        });

        // Append placeholder assistant message and stream into it
        const assistantId = nanoid();
        set({ isSending: true, lastError: null });

        get().appendMessage({
          id: assistantId,
          role: "assistant",
          content: "",
          provider: effectiveProvider,
          model: effectiveModel,
          mode: effectiveMode,
        });

        const toolCallIds: string[] = [];

        try {
          const res = await fetch("/api/dark-ai/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              threadId: useThreadId,
              providerId: effectiveProvider,
              modelId: effectiveModel,
              message: trimmed,
              mode: effectiveMode,
              context,
            }),
          });

          if (!res.ok) {
            const text = await res.text().catch(() => "");
            throw new Error(text || `Chat request failed: ${res.status}`);
          }

          await readSseStream(res, (event, data) => {
            if (event === "status") {
              set({
                isThinking: data === "thinking",
                isBuilding: data === "building",
              });
            } else if (event === "delta") {
              const current =
                (get().messagesByThreadId[useThreadId] ?? []).find(
                  (m) => m.id === assistantId
                )?.content ?? "";
              get().updateMessage(useThreadId, assistantId, {
                content: current + data,
              });
            } else if (event === "tool_call") {
              try {
                const toolCall = JSON.parse(data);
                if (toolCall.id) toolCallIds.push(toolCall.id);
                if (onToolCall) {
                  onToolCall(toolCall);
                }
              } catch (e) {
                console.error("Failed to parse tool call", e);
              }
            } else if (event === "error") {
              set({ lastError: data || "Unknown error" });
            }
          });
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Failed to send message";
          set({ lastError: msg });
        } finally {
          set({ isSending: false, isThinking: false, isBuilding: false });
        }
        return toolCallIds;
      },

      continueChatWithToolResults: async ({
        threadId,
        providerId,
        modelId,
        onToolCall,
        context,
      }) => {
        const state = get();
        const effectiveProvider = providerId ?? state.providerId;
        const effectiveModel = safeResolveModel(
          effectiveProvider,
          modelId ?? state.modelId
        );
        const effectiveMode = state.mode;
        const useThreadId = threadId ?? state.ensureThread();

        set({ isSending: true, lastError: null });

        const assistantId = nanoid();
        get().appendMessage({
          id: assistantId,
          role: "assistant",
          content: "",
          provider: effectiveProvider,
          model: effectiveModel,
          mode: effectiveMode,
        });

        try {
          // This time we DON'T send a new "message", the backend will pick up the "tool" results from history
          const res = await fetch("/api/dark-ai/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              threadId: useThreadId,
              providerId: effectiveProvider,
              modelId: effectiveModel,
              message: "[CONTINUE]", // Special flag or just rely on history
              mode: effectiveMode,
              context,
            }),
          });

          if (!res.ok) {
            const text = await res.text().catch(() => "");
            throw new Error(text || `Chat continuation failed: ${res.status}`);
          }

          await readSseStream(res, (event, data) => {
            if (event === "status") {
              set({
                isThinking: data === "thinking",
                isBuilding: data === "building",
              });
            } else if (event === "delta") {
              const current =
                (get().messagesByThreadId[useThreadId] ?? []).find(
                  (m) => m.id === assistantId
                )?.content ?? "";
              get().updateMessage(useThreadId, assistantId, {
                content: current + data,
              });
            } else if (event === "tool_call") {
              try {
                const toolCall = JSON.parse(data);
                if (onToolCall) onToolCall(toolCall);
              } catch (e) {
                console.error("Failed to parse tool call", e);
              }
            } else if (event === "error") {
              set({ lastError: data || "Unknown error" });
            }
          });
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Failed to continue chat";
          set({ lastError: msg });
        } finally {
          set({ isSending: false, isThinking: false, isBuilding: false });
        }
      },
    }),
    {
      name: "dark-ai-chat",
      partialize: (s) => ({
        providerId: s.providerId,
        modelId: s.modelId,
        mode: s.mode,
        activeThreadId: s.activeThreadId,
        threads: s.threads,
        messagesByThreadId: s.messagesByThreadId,
      }),
      // Safety: avoid crashing on malformed stored data
      migrate: (persisted, _version) => {
        const p = persisted as Partial<DarkAiChatStoreState> | undefined;
        const providerId =
          (p?.providerId as ChatProviderId | undefined) ?? defaultProvider();
        const modelId = safeResolveModel(providerId, p?.modelId);
        const mode = p?.mode ?? "ask";

        return {
          ...p,
          providerId,
          modelId,
          mode,
          activeThreadId: p?.activeThreadId ?? null,
          threads: p?.threads ?? {},
          messagesByThreadId: p?.messagesByThreadId ?? {},
          isSending: false,
          lastError: null,
        } as DarkAiChatStoreState;
      },
      version: 1,
    }
  )
);
