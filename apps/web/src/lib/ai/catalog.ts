/**
 * Central AI provider/model catalog used by:
 * - Dark-Ai Chat (OpenAI, Gemini)
 * - Dark-Ai Video Generator (HuggingFace, Google, Stability AI, Freepik)
 *
 * IMPORTANT:
 * - Do NOT put API keys here.
 * - This is UI/backend-shared metadata only.
 * - Treat this as the source of truth for dropdowns + basic validation.
 *
 * NOTE ABOUT VIDEO MODELS:
 * Each provider has different APIs and model identifiers. Not all models listed
 * here are guaranteed callable in your current backend yet. This catalog is
 * used for UI selection + basic validation, and should be kept in sync with
 * your backend provider implementations.
 */

export type ChatProviderId = "openai" | "gemini";
export type VideoProviderId =
  | "huggingface"
  | "google"
  | "stability"
  | "freepik";

export type ProviderId = ChatProviderId | VideoProviderId;

export type ProviderKind = "chat" | "video";

export type ModelCatalogEntry = {
  id: string;
  label: string;
  description?: string;
  /**
   * Whether the model supports streaming tokens (for chat).
   * Video providers can ignore this field.
   */
  supportsStreaming?: boolean;
  /**
   * Optional capability tags to help the UI (badges/filters) later.
   */
  tags?: Array<
    | "fast"
    | "quality"
    | "cheap"
    | "multimodal"
    | "image"
    | "video"
    | "text"
    | "experimental"
  >;
};

export type ProviderCatalogEntry = {
  id: ProviderId;
  kind: ProviderKind;
  label: string;
  description?: string;
  /**
   * Models exposed to UI. Backend should validate requests against these.
   */
  models: ModelCatalogEntry[];
  /**
   * Default model used when user hasn't selected anything.
   */
  defaultModelId: string;
};

export const CHAT_PROVIDERS: Record<ChatProviderId, ProviderCatalogEntry> = {
  openai: {
    id: "openai",
    kind: "chat",
    label: "OpenAI",
    description: "Chat models via OpenAI API",
    // NOTE: model names here are recommendations; adjust if you prefer different ones.
    models: [
      {
        id: "gpt-4o-mini",
        label: "GPT-4o mini",
        description: "Fast and cost-effective for most editing questions",
        supportsStreaming: true,
        tags: ["fast", "cheap", "text"],
      },
      {
        id: "gpt-4o",
        label: "GPT-4o",
        description: "Higher quality reasoning and responses",
        supportsStreaming: true,
        tags: ["quality", "text"],
      },
    ],
    defaultModelId: "gpt-4o-mini",
  },

  gemini: {
    id: "gemini",
    kind: "chat",
    label: "Gemini",
    description: "Chat models via Google Gemini API",
    models: [
      {
        id: "gemini-2.0-flash-001",
        label: "Gemini 2.0 Flash",
        description: "Next-gen fast model with improved reasoning",
        supportsStreaming: true,
        tags: ["fast", "cheap", "text", "multimodal"],
      },
      {
        id: "gemini-2.0-pro-exp-02-05",
        label: "Gemini 2.0 Pro",
        description: "Next-gen high performance model",
        supportsStreaming: true,
        tags: ["quality", "text", "multimodal"],
      },
      {
        id: "gemini-3-pro-preview",
        label: "Gemini 3 Pro (Preview)",
        description: "Cutting-edge research model",
        supportsStreaming: true,
        tags: ["quality", "text", "experimental"],
      },
      {
        id: "gemini-1.5-flash",
        label: "Gemini 1.5 Flash",
        description: "Fast responses, good general performance",
        supportsStreaming: true,
        tags: ["fast", "cheap", "text"],
      },
      {
        id: "gemini-1.5-pro-latest",
        label: "Gemini 1.5 Pro",
        description: "Higher quality responses for complex tasks",
        supportsStreaming: true,
        tags: ["quality", "text"],
      },
    ],
    defaultModelId: "gemini-2.0-flash-001",
  },
};

export const VIDEO_PROVIDERS: Record<VideoProviderId, ProviderCatalogEntry> = {
  huggingface: {
    id: "huggingface",
    kind: "video",
    label: "Hugging Face",
    description: "Hugging Face (hosted models / inference endpoints)",
    models: [
      {
        id: "Wan-AI/Wan2.1-T2V-14B",
        label: "Wan 2.1 (T2V 14B)",
        description: "Latest text-to-video model from Wan-AI",
        tags: ["video", "quality"],
      },
      {
        id: "tencent/HunyuanVideo",
        label: "HunyuanVideo",
        description: "High-quality video generation by Tencent",
        tags: ["video", "quality"],
      },
      {
        id: "Lightricks/LTX-Video",
        label: "LTX Video",
        description: "Real-time video generation by Lightricks",
        tags: ["video", "fast"],
      },
      {
        id: "genmo/mochi-1-preview",
        label: "Mochi 1 Preview",
        description: "High-fidelity motion model by Genmo",
        tags: ["video", "experimental"],
      },
      {
        id: "stabilityai/stable-video-diffusion-img2vid-xt",
        label: "Stable Video Diffusion XT",
        description: "SVD-XT for high-quality image-to-video",
        tags: ["video", "experimental"],
      },
      {
        id: "cerspense/zeroscope_v2_576w",
        label: "ZeroScope v2 (576w)",
        description: "Classic community text-to-video model",
        tags: ["video", "fast"],
      },
    ],
    defaultModelId: "tencent/HunyuanVideo",
  },

  google: {
    id: "google",
    kind: "video",
    label: "Google",
    description:
      "Google video generation (model availability depends on access)",
    models: [
      {
        id: "veo-2",
        label: "Veo 2",
        description:
          "High-quality text-to-video (requires proper Google access)",
        tags: ["video", "experimental"],
      },
      {
        id: "veo-1",
        label: "Veo 1",
        description: "Earlier Veo variant (requires proper Google access)",
        tags: ["video", "experimental"],
      },
      {
        id: "imagen-video",
        label: "Imagen Video",
        description:
          "Research/preview naming used in some contexts (access varies)",
        tags: ["video", "experimental"],
      },
      {
        id: "placeholder-google-video",
        label: "Google Video (Custom)",
        description:
          "Use when your backend is wired to a specific Google video generation API/model",
        tags: ["video", "experimental"],
      },
    ],
    defaultModelId: "veo-2",
  },

  stability: {
    id: "stability",
    kind: "video",
    label: "Stability AI",
    description: "Stability AI video generation (SVD)",
    models: [
      {
        id: "stable-video-diffusion-img2vid-xt",
        label: "SVD XT",
        description: "High-quality image-to-video diffusion",
        tags: ["video", "quality"],
      },
      {
        id: "stable-video-diffusion-img2vid",
        label: "SVD",
        description: "Standard image-to-video diffusion",
        tags: ["video"],
      },
    ],
    defaultModelId: "stable-video-diffusion-img2vid-xt",
  },

  freepik: {
    id: "freepik",
    kind: "video",
    label: "Freepik",
    description: "Freepik AI Video (Kling, Minimax, PixVerse)",
    models: [
      {
        id: "minimax-hailuo-02-768p",
        label: "MiniMax Hailuo 02",
        description: "High-quality text/image to video (768p)",
        tags: ["video", "quality"],
      },
      {
        id: "kling-v2-1-master",
        label: "Kling v2.1 Master",
        description: "Professional grade video generation",
        tags: ["video", "quality"],
      },
      {
        id: "pixverse-v5",
        label: "PixVerse v5",
        description: "Fast and creative video generation",
        tags: ["video", "fast"],
      },
      {
        id: "wan-v2-2-720p",
        label: "Wan v2.2 (720p)",
        description: "Modern video generation at 720p",
        tags: ["video", "quality"],
      },
    ],
    defaultModelId: "minimax-hailuo-02-768p",
  },
};

export const PROVIDERS: Record<ProviderId, ProviderCatalogEntry> = {
  ...CHAT_PROVIDERS,
  ...VIDEO_PROVIDERS,
};

export function isChatProviderId(id: string): id is ChatProviderId {
  return id === "openai" || id === "gemini";
}

export function isVideoProviderId(id: string): id is VideoProviderId {
  return (
    id === "huggingface" ||
    id === "google" ||
    id === "stability" ||
    id === "freepik"
  );
}

export function getProvider(id: ProviderId): ProviderCatalogEntry {
  return PROVIDERS[id];
}

export function getProviderModels(id: ProviderId): ModelCatalogEntry[] {
  return PROVIDERS[id].models;
}

export function getDefaultModelId(id: ProviderId): string {
  return PROVIDERS[id].defaultModelId;
}

export function isValidModelForProvider(
  providerId: ProviderId,
  modelId: string
): boolean {
  return PROVIDERS[providerId].models.some((m) => m.id === modelId);
}

/**
 * Helper to pick an effective model id, falling back to provider default.
 */
export function resolveModelId(
  providerId: ProviderId,
  modelId?: string | null
): string {
  if (modelId && isValidModelForProvider(providerId, modelId)) return modelId;
  return getDefaultModelId(providerId);
}
