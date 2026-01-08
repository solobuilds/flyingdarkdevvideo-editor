import { NextResponse } from "next/server";
import { nanoid } from "nanoid";

import { env } from "@/env";
import { db } from "@flyingdarkdev/db";
import {
  darkAiChatMessages,
  darkAiChatThreads,
  eq,
  and,
} from "@flyingdarkdev/db";
import { getOrCreateGuestUserId } from "@/lib/dark-ai/guest";
import { EDITOR_TOOLS } from "@/lib/ai/tools";

// NOTE: These dependencies are expected to be installed in `apps/web`:
// - openai
// - @google/generative-ai
//
// Some TS setups with `moduleResolution: "bundler"` can incorrectly report
// "Cannot find module" for certain ESM packages even when installed.
// This pattern avoids relying on TS's module typing here, while still
// requiring the real packages at runtime in Node.js route handlers.
const { default: OpenAI } = require("openai") as {
  default: new (args: {
    apiKey: string;
  }) => {
    chat: {
      completions: {
        create: (args: {
          model: string;
          stream: true;
          messages: Array<{
            role: "system" | "user" | "assistant";
            content: string;
            tool_calls?: any[];
          }>;
          tools?: any[];
          tool_choice?: string;
        }) => AsyncIterable<{
          choices?: Array<{
            delta?: {
              content?: string;
              tool_calls?: Array<{
                index: number;
                id?: string;
                function?: { name?: string; arguments?: string };
              }>;
            };
          }>;
        }>;
      };
    };
  };
};

const { GoogleGenerativeAI } = require("@google/generative-ai") as {
  GoogleGenerativeAI: new (
    apiKey: string
  ) => {
    getGenerativeModel: (
      args: { model: string },
      options?: { apiVersion?: string }
    ) => {
      startChat: (args: {
        history: Array<{
          role: "user" | "model";
          parts: Array<{ text: string }>;
        }>;
        tools?: any[];
      }) => {
        sendMessageStream: (message: string) => Promise<{
          stream: AsyncIterable<{
            text: () => string;
            functionCalls?: () => any[];
          }>;
        }>;
      };
    };
  };
};

type ChatProviderId = "openai" | "gemini";
type ChatMode = "ask" | "build";

type ChatRequestBody = {
  threadId: string;
  providerId: ChatProviderId;
  modelId: string;
  message: string;
  mode?: ChatMode;
};

const BUILD_MODE_SYSTEM_PROMPT = `You are an expert video editor agent for FlyingDarkDev. 
Your goal is to help the user build their video by executing commands on the timeline.
You have access to tools that can add elements (backgrounds, text, sound effects, stickers), add transitions between clips, and automatically generate captions.

Location of settings:
- Aspect ratio and Frame rate: Located at the bottom-left of the preview panel.
- Background: Located in the "Background" tab in the left sidebar (image icon).
- Project info: Most project-level settings have been moved to the preview panel or dedicated tabs.

Sound/Media Search:
- When a user asks to "add" a sound or media by name/category, FIRST use the search tool (\`search_sounds\` or \`search_media\`).
- If you find suitable results, immediately use the corresponding add tool (\`add_sound_effect\` or \`add_media\`) with the best match, unless the user specifically asked to only search.
- You can and SHOULD call multiple tools in one turn to fulfill a user's request (e.g., search then add).

Real-time Explanations:
- ALWAYS explain what you are doing in real-time as you execute tools. 
- For example: "I'm searching for a pop sound effect... Found one! Adding it to the timeline at 5 seconds."
- Be conversational but efficient.

If the user mentions "@", treat it as a priority command for the editor.
Be professional, concise, and highly capable. 
Focus on technical execution and providing a smooth editing experience.
When using tools, ensure you provide sensible defaults for duration and position if the user doesn't specify them.`;

const ASK_MODE_SYSTEM_PROMPT = `You are a helpful video editing assistant for FlyingDarkDev.
Help users with questions about how to use the editor, best practices for video editing, and technical support.
Be friendly, informative, and professional.`;

function sseHeaders() {
  return {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  };
}

function sseEvent(event: string, data: string) {
  // SSE format:
  // event: <name>
  // data: <payload>
  // <blank line>
  return `event: ${event}\ndata: ${data}\n\n`;
}

// Auth / identity:
// - For now, allow guest usage by issuing a persistent guest id cookie
//   and ensuring a matching `users` row exists in the DB.
// - Later, when you wire Better Auth session reading here, you can prefer
//   the real authenticated user id and fall back to guest.
async function getUserIdOrGuest(): Promise<string> {
  return getOrCreateGuestUserId();
}

async function ensureThreadOwnerOrCreate(
  userId: string,
  threadId: string
): Promise<string> {
  // Try to find existing thread owned by user.
  const existing = await db
    .select()
    .from(darkAiChatThreads)
    .where(
      and(
        eq(darkAiChatThreads.id, threadId),
        eq(darkAiChatThreads.userId, userId)
      )
    )
    .limit(1);

  if (existing.length > 0) return threadId;

  // Otherwise create it (using provided threadId so client can persist).
  await db.insert(darkAiChatThreads).values({
    id: threadId,
    userId,
    title: "Dark-Ai Chat",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return threadId;
}

async function getThreadMessages(threadId: string) {
  // Fetch messages in chronological order.
  // (Schema uses timestamps. If you later add an index, orderBy stays stable.)
  const rows = await db
    .select()
    .from(darkAiChatMessages)
    .where(eq(darkAiChatMessages.threadId, threadId));

  // Best-effort sort on createdAt if DB doesn't guarantee ordering.
  rows.sort((a, b) => {
    const ta = a.createdAt?.getTime?.() ?? 0;
    const tb = b.createdAt?.getTime?.() ?? 0;
    return ta - tb;
  });

  return rows;
}

function sanitizeIncomingText(s: unknown): string {
  if (typeof s !== "string") return "";
  return s.trim();
}

export async function POST(req: Request) {
  const userId = await getUserIdOrGuest();

  let body: ChatRequestBody;
  try {
    body = (await req.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const threadId = sanitizeIncomingText(body.threadId);
  const providerId = body.providerId;
  const modelId = sanitizeIncomingText(body.modelId);
  const message = sanitizeIncomingText(body.message);
  const mode = body.mode || "ask";
  const context = body.context;

  if (!threadId || !modelId || !message) {
    return NextResponse.json(
      { error: "threadId, modelId and message are required" },
      { status: 400 }
    );
  }

  if (providerId !== "openai" && providerId !== "gemini") {
    return NextResponse.json(
      { error: "Unsupported provider" },
      { status: 400 }
    );
  }

  // Ensure thread exists (owned by user) before writing messages.
  const ensuredThreadId = await ensureThreadOwnerOrCreate(userId, threadId);

  // Persist user message
  const userMsgId = nanoid();
  await db.insert(darkAiChatMessages).values({
    id: userMsgId,
    threadId: ensuredThreadId,
    role: "user",
    content: message,
    provider: providerId,
    model: modelId,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Create assistant message row now; update it as we stream
  const assistantMsgId = nanoid();
  await db.insert(darkAiChatMessages).values({
    id: assistantMsgId,
    threadId: ensuredThreadId,
    role: "assistant",
    content: "",
    provider: providerId,
    model: modelId,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Pull history from DB and format for providers
  const history = await getThreadMessages(ensuredThreadId);

  const stream = new ReadableStream<Uint8Array>({
    start: async (controller) => {
      const encoder = new TextEncoder();

      const write = (chunk: string) =>
        controller.enqueue(encoder.encode(chunk));
      const writeDelta = (text: string) => write(sseEvent("delta", text));
      const writeToolCall = (toolCall: any) =>
        write(sseEvent("tool_call", JSON.stringify(toolCall)));
      const writeStatus = (status: "thinking" | "building" | "idle") =>
        write(sseEvent("status", status));
      const writeError = (text: string) => write(sseEvent("error", text));
      const writeDone = () => write(sseEvent("done", ""));

      // Keep a local accumulator for DB update
      let assistantText = "";
      const toolCallsAccumulator: any[] = [];

      // Send initial meta if you want (optional)
      write(sseEvent("meta", JSON.stringify({ assistantMsgId })));
      writeStatus("thinking");

      try {
        let systemPrompt =
          mode === "build" ? BUILD_MODE_SYSTEM_PROMPT : ASK_MODE_SYSTEM_PROMPT;

        if (mode === "build" && context) {
          systemPrompt += `\n\nCurrent Timeline State:\n${JSON.stringify(context, null, 2)}`;
        }

        if (providerId === "openai") {
          const client = new OpenAI({ apiKey: env.OPENAI_API_KEY });

          // Convert DB history to OpenAI chat format.
          const messages = [
            { role: "system" as const, content: systemPrompt },
            ...history.map((m) => ({
              role: m.role as "system" | "user" | "assistant" | "tool",
              content: m.content,
              tool_call_id: m.toolCallId || undefined,
            })),
          ];

          const response = await client.chat.completions.create({
            model: modelId,
            stream: true,
            messages,
            tools:
              mode === "build"
                ? EDITOR_TOOLS.map((t) => ({ type: "function", function: t }))
                : undefined,
          });

          let currentStatus: "thinking" | "building" = "thinking";

          for await (const part of response) {
            const choice = part.choices?.[0];
            const delta = choice?.delta;

            if (delta?.content) {
              if (currentStatus !== "thinking") {
                currentStatus = "thinking";
                writeStatus("thinking");
              }
              assistantText += delta.content;
              writeDelta(delta.content);
            }

            if (delta?.tool_calls) {
              if (currentStatus !== "building") {
                currentStatus = "building";
                writeStatus("building");
              }
              for (const tc of delta.tool_calls) {
                const index = tc.index;
                if (!toolCallsAccumulator[index]) {
                  toolCallsAccumulator[index] = {
                    id: tc.id,
                    type: "function",
                    function: { name: "", arguments: "" },
                  };
                }
                if (tc.function?.name) {
                  toolCallsAccumulator[index].function.name = tc.function.name;
                }
                if (tc.function?.arguments) {
                  toolCallsAccumulator[index].function.arguments +=
                    tc.function.arguments;
                }
              }
            }
          }

          // Send fully accumulated tool calls
          for (const tc of toolCallsAccumulator) {
            if (tc) writeToolCall(tc);
          }
        } else {
          // Gemini
          const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
          const model = genAI.getGenerativeModel(
            { model: modelId },
            { apiVersion: "v1beta" }
          );

          const geminiHistory: Array<{
            role: "user" | "model";
            parts: Array<{ text: string }>;
          }> = [
            { role: "user" as const, parts: [{ text: systemPrompt }] },
            {
              role: "model" as const,
              parts: [{ text: "Understood. I am ready to help." }],
            },
            ...history
              .filter((m) => m.role === "user" || m.role === "assistant")
              .map((m) => ({
                role:
                  m.role === "user" ? ("user" as const) : ("model" as const),
                parts: [{ text: m.content }],
              })),
          ];

          const chat = model.startChat({
            history: geminiHistory,
            tools:
              mode === "build"
                ? [{ functionDeclarations: EDITOR_TOOLS }]
                : undefined,
          });
          const result = await chat.sendMessageStream(message);

          for await (const chunk of result.stream) {
            const text = chunk.text();
            if (text) {
              assistantText += text;
              writeDelta(text);
            }

            const calls = chunk.functionCalls?.();
            if (calls) {
              writeStatus("building");
              for (const call of calls) {
                writeToolCall({
                  function: {
                    name: call.name,
                    arguments: JSON.stringify(call.args),
                  },
                });
              }
            }
          }
        }

        writeStatus("idle");
        controller.close();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown error";

        // Best-effort persist error into assistant message for traceability
        await db
          .update(darkAiChatMessages)
          .set({
            content: assistantText || `[Error]\n${msg}`,
            updatedAt: new Date(),
          })
          .where(eq(darkAiChatMessages.id, assistantMsgId))
          .catch(() => {});

        writeError(msg);
        writeDone();
        controller.close();
      }
    },
  });

  return new NextResponse(stream, { headers: sseHeaders() });
}
