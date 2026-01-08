"use client";

import { useTimelineStore } from "@/stores/timeline-store";
import { usePlaybackStore } from "@/stores/playback-store";
import { useProjectStore } from "@/stores/project-store";
import { useSoundsStore } from "@/stores/sounds-store";
import { useStickersStore } from "@/stores/stickers-store";
import { useDarkAiChatStore } from "@/stores/dark-ai-chat-store";
import { TRANSITIONS, getTransitionLabel } from "@/data/transitions";
import { nanoid } from "nanoid";
import { toast } from "sonner";
import { extractTimelineAudio } from "@/lib/mediabunny-utils";
import { encryptWithRandomKey, arrayBufferToBase64 } from "@/lib/zk-encryption";
import { DEFAULT_TEXT_ELEMENT } from "@/constants/text-constants";
import { TextElement } from "@/types/timeline";

export function useAiToolExecutor() {
  const {
    addElementToTrack,
    tracks,
    updateElementStartTime,
    setElementInTransition,
    setElementOutTransition,
    updateTextElement,
    removeElementFromTrackWithRipple,
    splitAndKeepLeft,
    undo,
    redo,
    duplicateElement,
    insertTrackAt,
    moveElementToTrack,
  } = useTimelineStore();
  const { currentTime } = usePlaybackStore();
  const {
    activeProject,
    updateProjectBackground,
    updateProjectBackgroundType,
    updateProjectBlurIntensity,
  } = useProjectStore();
  const { addToolResult, continueChatWithToolResults } = useDarkAiChatStore();

  // Helper to get fresh timeline context for AI
  const getTimelineSummary = () => {
    return {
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
  };

  const executeTool = (toolCall: any) => {
    const { function: fn, id: toolCallId } = toolCall;
    if (!fn) return;

    const name = fn.name;
    let args: any = {};
    try {
      args =
        typeof fn.arguments === "string"
          ? JSON.parse(fn.arguments)
          : fn.arguments;
    } catch (e) {
      console.error("Failed to parse tool arguments", e);
      return;
    }

    console.log(`Executing AI tool: ${name}`, args);

    switch (name) {
      case "add_background_color":
        handleAddBackgroundColor(args);
        break;
      case "add_text":
        handleAddText(args);
        break;
      case "search_sounds":
        handleSearchSounds(args, toolCallId);
        break;
      case "add_sound_effect":
        handleAddSoundEffect(args, toolCallId);
        break;
      case "search_stickers":
        handleSearchStickers(args, toolCallId);
        break;
      case "add_sticker":
        handleAddSticker(args, toolCallId);
        break;
      case "add_transition":
        handleAddTransition(args);
        break;
      case "update_text_element":
        handleUpdateTextElement(args);
        break;
      case "split_element":
        handleSplitElement(args);
        break;
      case "delete_element":
        handleDeleteElement(args);
        break;
      case "move_element":
        handleMoveElement(args);
        break;
      case "duplicate_element":
        handleDuplicateElement(args);
        break;
      case "search_media":
        handleSearchMedia(args, toolCallId);
        break;
      case "add_media":
        handleAddMedia(args, toolCallId);
        break;
      case "undo":
        undo();
        toast.success("Undone");
        break;
      case "redo":
        redo();
        toast.success("Redone");
        break;
      case "set_project_settings":
        handleSetProjectSettings(args);
        break;
      case "generate_captions":
        handleGenerateCaptions();
        break;
      case "search_transitions":
        handleSearchTransitions(args, toolCallId);
        break;
      default:
        console.warn(`Unknown tool: ${name}`);
    }
  };

  const handleUpdateTextElement = (args: any) => {
    const { elementId, scale, ...updates } = args;

    // Find trackId
    const track = tracks.find((t) =>
      t.elements.some((e) => e.id === elementId)
    );
    if (!track) {
      toast.error("Text element not found");
      return;
    }

    const finalUpdates: any = { ...updates };
    if (scale !== undefined) {
      finalUpdates.scaleX = scale;
      finalUpdates.scaleY = scale;
    }

    updateTextElement(track.id, elementId, finalUpdates);
    toast.success("Updated text element");
  };

  const handleSplitElement = (args: any) => {
    const { elementId, time = currentTime } = args;
    const track = tracks.find((t) =>
      t.elements.some((e) => e.id === elementId)
    );
    if (!track) {
      toast.error("Element not found to split");
      return;
    }
    splitAndKeepLeft(track.id, elementId, time);
    toast.success("Element split");
  };

  const handleDeleteElement = (args: any) => {
    const { elementId } = args;
    const track = tracks.find((t) =>
      t.elements.some((e) => e.id === elementId)
    );
    if (!track) {
      toast.error("Element not found to delete");
      return;
    }
    removeElementFromTrackWithRipple(track.id, elementId);
    toast.success("Element deleted");
  };

  const handleMoveElement = (args: any) => {
    const { elementId, startTime, trackId } = args;
    const track = tracks.find((t) =>
      t.elements.some((e) => e.id === elementId)
    );
    if (!track) {
      toast.error("Element not found to move");
      return;
    }

    if (startTime !== undefined) {
      updateElementStartTime(track.id, elementId, startTime);
    }

    if (trackId && trackId !== track.id) {
      moveElementToTrack(track.id, trackId, elementId);
    }

    toast.success("Element moved");
  };

  const handleSearchMedia = async (args: any, toolCallId?: string) => {
    const { query, type } = args;
    toast.info(`Searching stock ${type}s for: ${query}...`);

    // Since we don't have a real Pexels API yet, we'll provide some generic high-quality placeholders
    // that look like real search results to the AI.
    const results = [
      {
        id: "stock-1",
        title: `${query} (High Quality)`,
        url:
          type === "video"
            ? "https://assets.mixkit.co/videos/preview/mixkit-forest-stream-in-the-sunlight-529-large.mp4"
            : "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80",
        type,
        duration: type === "video" ? 15 : 5,
      },
      {
        id: "stock-2",
        title: `${query} (Alternative)`,
        url:
          type === "video"
            ? "https://assets.mixkit.co/videos/preview/mixkit-beautiful-landscape-of-mountains-and-lakes-1448-large.mp4"
            : "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&q=80",
        type,
        duration: type === "video" ? 12 : 5,
      },
    ];

    if (toolCallId) {
      addToolResult({
        toolCallId,
        content: JSON.stringify(results),
      });
      continueChatWithToolResults({ context: getTimelineSummary() });
    }
  };

  const handleAddMedia = async (args: any, toolCallId?: string) => {
    const { mediaUrl, type, startTime = currentTime, duration = 5 } = args;

    if (!activeProject) {
      toast.error("No active project");
      return;
    }

    toast.info(`Adding stock ${type} to timeline...`);

    try {
      // In a real app, we'd download the file and add it to MediaStore
      // For the AI agent "Build" mode, we'll add it directly to a track

      let trackId = tracks.find((t) => t.type === "media")?.id;
      if (!trackId) {
        trackId = insertTrackAt("media", 0);
      }

      const element: any = {
        id: nanoid(),
        type: "media",
        name: `Stock ${type}`,
        startTime,
        duration,
        trimStart: 0,
        trimEnd: 0,
        mediaId: `stock-${nanoid(5)}`,
        url: mediaUrl,
        opacity: 1,
        x: 0,
        y: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
      };

      addElementToTrack(trackId, element);
      toast.success(`Added stock ${type} to timeline`);

      if (toolCallId) {
        addToolResult({
          toolCallId,
          content: `Successfully added stock ${type} to timeline`,
        });
        continueChatWithToolResults({ context: getTimelineSummary() });
      }
    } catch (e) {
      console.error("Failed to add media", e);
      toast.error("Failed to add media");
    }
  };

  const handleDuplicateElement = (args: any) => {
    const { elementId } = args;
    const track = tracks.find((t) =>
      t.elements.some((e) => e.id === elementId)
    );
    if (!track) {
      toast.error("Element not found to duplicate");
      return;
    }
    duplicateElement(track.id, elementId);
    toast.success("Element duplicated");
  };

  const handleSetProjectSettings = (args: any) => {
    if (args.backgroundColor) updateProjectBackground(args.backgroundColor);
    if (args.backgroundType) updateProjectBackgroundType(args.backgroundType);
    if (args.blurIntensity) updateProjectBlurIntensity(args.blurIntensity);
    toast.success("Project settings updated");
  };

  const handleAddTransition = (args: any) => {
    const { elementId, position, kind, duration = 1, direction } = args;

    const track = tracks.find((t) =>
      t.elements.some((e) => e.id === elementId)
    );
    if (!track) {
      toast.error("Element not found on timeline");
      return;
    }

    const transitionMeta = { kind, duration, direction };

    if (position === "in") {
      setElementInTransition(track.id, elementId, transitionMeta);
    } else {
      setElementOutTransition(track.id, elementId, transitionMeta);
    }

    toast.success(`Added ${kind} ${position}-transition`);
  };

  const handleGenerateCaptions = async () => {
    toast.info("Extracting audio for captions...");
    try {
      const audioBlob = await extractTimelineAudio();
      toast.info("Encrypting & uploading audio...");

      const audioBuffer = await audioBlob.arrayBuffer();
      const encryptionResult = await encryptWithRandomKey(audioBuffer);
      const encryptedBlob = new Blob([encryptionResult.encryptedData]);

      const uploadResponse = await fetch("/api/get-upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileExtension: "wav" }),
      });

      if (!uploadResponse.ok) throw new Error("Failed to get upload URL");
      const { uploadUrl, fileName } = await uploadResponse.json();

      await fetch(uploadUrl, {
        method: "PUT",
        body: encryptedBlob,
      });

      toast.info("Transcribing audio...");
      const transcriptionResponse = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: fileName,
          language: "auto",
          decryptionKey: arrayBufferToBase64(encryptionResult.key),
          iv: arrayBufferToBase64(encryptionResult.iv),
        }),
      });

      if (!transcriptionResponse.ok) throw new Error("Transcription failed");
      const { segments } = await transcriptionResponse.json();

      const shortCaptions: Array<{
        text: string;
        startTime: number;
        duration: number;
      }> = [];

      let globalEndTime = 0;
      segments.forEach((segment: any) => {
        const words = segment.text.trim().split(/\s+/);
        const segmentDuration = segment.end - segment.start;
        const wordsPerSecond = words.length / segmentDuration;

        const chunks: string[] = [];
        for (let i = 0; i < words.length; i += 3) {
          chunks.push(words.slice(i, i + 3).join(" "));
        }

        let chunkStartTime = segment.start;
        chunks.forEach((chunk) => {
          const chunkWords = chunk.split(/\s+/).length;
          const chunkDuration = Math.max(0.8, chunkWords / wordsPerSecond);
          let adjustedStartTime = chunkStartTime;

          if (adjustedStartTime < globalEndTime) {
            adjustedStartTime = globalEndTime;
          }

          shortCaptions.push({
            text: chunk,
            startTime: adjustedStartTime,
            duration: chunkDuration,
          });

          globalEndTime = adjustedStartTime + chunkDuration;
          chunkStartTime += chunkDuration;
        });
      });

      const captionTrackId = insertTrackAt("text", 0);
      shortCaptions.forEach((caption, index) => {
        addElementToTrack(captionTrackId, {
          ...DEFAULT_TEXT_ELEMENT,
          name: `Caption ${index + 1}`,
          content: caption.text,
          duration: caption.duration,
          startTime: caption.startTime,
          fontSize: 65,
          fontWeight: "bold",
        } as TextElement);
      });

      toast.success(`Generated ${shortCaptions.length} captions!`);
    } catch (error) {
      console.error("AI Caption generation failed:", error);
      toast.error("Failed to generate captions. Please try again.");
    }
  };

  const handleAddBackgroundColor = (args: any) => {
    const { color, duration = 5, startTime = currentTime } = args;

    // Find or create a text track for the color block (or use a media track if preferred)
    // Actually, text track is better for "background" elements that are just colored rectangles
    let trackId = tracks.find(
      (t) => t.type === "text" && t.name.includes("Background")
    )?.id;
    if (!trackId) {
      trackId = tracks.find((t) => t.type === "text")?.id;
    }

    if (!trackId) {
      trackId = insertTrackAt("text", tracks.length);
    }

    addElementToTrack(trackId, {
      ...DEFAULT_TEXT_ELEMENT,
      name: "Background Color",
      content: "", // Empty content
      startTime,
      duration,
      backgroundColor: color,
      // Make it fill the screen by default?
      x: 0,
      y: 0,
      scaleX: 100, // Very large to cover background
      scaleY: 100,
    } as any);

    toast.success(`Added background color element: ${color}`);
  };

  const handleAddText = (args: any) => {
    const {
      text,
      color = "#ffffff",
      fontSize = 40,
      duration = 5,
      startTime = currentTime,
    } = args;

    let trackId = tracks.find((t) => t.type === "text")?.id;
    if (!trackId) {
      // Create a text track if none exists
      const store = useTimelineStore.getState() as any;
      if (store.addTrack) {
        trackId = store.addTrack("text");
      }
    }

    if (!trackId) {
      toast.error("No tracks available to add text");
      return;
    }

    addElementToTrack(trackId, {
      type: "text",
      name: text,
      content: text,
      startTime,
      duration,
      trimStart: 0,
      trimEnd: 0,
      fontSize,
      fontFamily: "Inter",
      color,
      backgroundColor: "transparent",
      textAlign: "center",
      fontWeight: "normal",
      fontStyle: "normal",
      textDecoration: "none",
      x: 0,
      y: 0,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      opacity: 1,
    } as any);

    toast.success(`Added text: "${text}"`);
  };

  const handleSearchSounds = async (args: any, toolCallId?: string) => {
    const { query } = args;
    toast.info(`Searching sounds for: ${query}...`);
    try {
      const response = await fetch(
        `/api/sounds/search?q=${encodeURIComponent(query)}&type=effects&page=1`
      );
      if (response.ok) {
        const data = await response.json();
        const results = data.results.slice(0, 5).map((r: any) => ({
          id: r.id,
          name: r.name,
          duration: r.duration,
          username: r.username,
        }));

        if (toolCallId) {
          addToolResult({
            toolCallId,
            content: JSON.stringify(results),
          });
          continueChatWithToolResults({ context: getTimelineSummary() });
        }
      }
    } catch (e) {
      console.error("Sound search failed", e);
    }
  };

  const handleAddSoundEffect = async (args: any, toolCallId?: string) => {
    const { soundId } = args;
    toast.info(`Adding sound ${soundId}...`);

    // We need to find the sound details first or have them.
    // Since we just searched, the store might have them, but it's safer to fetch or use the ID.
    // useSoundsStore has addSoundToTimeline which takes a SoundEffect object.

    try {
      // For now, let's assume we need to fetch the specific sound details if we don't have them
      // But useSoundsStore.addSoundToTimeline is the best way.
      // We can try to get it from the search results in the store.
      const soundsStore = useSoundsStore.getState();
      const sound =
        soundsStore.searchResults.find((s) => s.id === soundId) ||
        soundsStore.topSoundEffects.find((s) => s.id === soundId);

      if (sound) {
        await soundsStore.addSoundToTimeline(sound);
        if (toolCallId) {
          addToolResult({
            toolCallId,
            content: "Successfully added sound to timeline",
          });
          continueChatWithToolResults({ context: getTimelineSummary() });
        }
      } else {
        toast.error(
          "Sound not found in recent search results. Please search again."
        );
      }
    } catch (e) {
      console.error("Failed to add sound", e);
    }
  };

  const handleSearchStickers = async (args: any, toolCallId?: string) => {
    const { query } = args;
    toast.info(`Searching stickers for: ${query}...`);
    try {
      const stickersStore = useStickersStore.getState();
      await stickersStore.searchStickers(query);
      const results = stickersStore.searchResults?.icons.slice(0, 10) || [];

      if (toolCallId) {
        addToolResult({
          toolCallId,
          content: JSON.stringify(results),
        });
        continueChatWithToolResults({ context: getTimelineSummary() });
      }
    } catch (e) {
      console.error("Sticker search failed", e);
    }
  };

  const handleAddSticker = async (args: any, toolCallId?: string) => {
    const { iconName } = args;
    toast.info(`Adding sticker: ${iconName}...`);
    try {
      const stickersStore = useStickersStore.getState();
      await stickersStore.addStickerToTimeline(iconName);

      if (toolCallId) {
        addToolResult({
          toolCallId,
          content: `Successfully added sticker ${iconName} to timeline`,
        });
        continueChatWithToolResults({ context: getTimelineSummary() });
      }
    } catch (e) {
      console.error("Failed to add sticker", e);
    }
  };

  const handleSearchTransitions = (args: any, toolCallId?: string) => {
    const { query } = args;
    const q = query.toLowerCase();

    const results = TRANSITIONS.filter((t) => {
      const label = getTransitionLabel(t).toLowerCase();
      return (
        label.includes(q) ||
        t.kind.toLowerCase().includes(q) ||
        (t.direction && t.direction.toLowerCase().includes(q))
      );
    })
      .slice(0, 10)
      .map((t) => ({
        id: t.id,
        name: getTransitionLabel(t),
        kind: t.kind,
        duration: t.duration,
        direction: t.direction,
        preview: t.preview,
      }));

    if (toolCallId) {
      addToolResult({
        toolCallId,
        content: JSON.stringify(results),
      });
      continueChatWithToolResults({ context: getTimelineSummary() });
    }
  };

  return { executeTool };
}
