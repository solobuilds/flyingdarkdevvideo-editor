export const EDITOR_TOOLS = [
  {
    name: "add_background_color",
    description: "Adds a background color element to the timeline",
    parameters: {
      type: "object",
      properties: {
        color: {
          type: "string",
          description: "The hex color code (e.g., #000000)",
        },
        duration: { type: "number", description: "Duration in seconds" },
        startTime: { type: "number", description: "Start time in seconds" },
      },
      required: ["color"],
    },
  },
  {
    name: "add_text",
    description: "Adds a text element to the timeline",
    parameters: {
      type: "object",
      properties: {
        text: { type: "string", description: "The text content" },
        fontSize: { type: "number" },
        color: { type: "string" },
        startTime: { type: "number" },
        duration: { type: "number" },
      },
      required: ["text"],
    },
  },
  {
    name: "search_sounds",
    description: "Searches for sound effects based on a query",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "The search terms" },
      },
      required: ["query"],
    },
  },
  {
    name: "add_sound_effect",
    description:
      "Adds a sound effect to the timeline. Use search_sounds first to find the correct sound.",
    parameters: {
      type: "object",
      properties: {
        soundId: {
          type: "number",
          description: "The ID of the sound effect from search results",
        },
        startTime: { type: "number" },
      },
      required: ["soundId"],
    },
  },
  {
    name: "search_stickers",
    description: "Searches for stickers/icons based on a query",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "The search terms" },
      },
      required: ["query"],
    },
  },
  {
    name: "add_sticker",
    description:
      "Adds a sticker to the timeline. Use search_stickers first to find the correct icon name.",
    parameters: {
      type: "object",
      properties: {
        iconName: {
          type: "string",
          description: "The full icon name (prefix:name) from search results",
        },
        startTime: { type: "number" },
      },
      required: ["iconName"],
    },
  },
  {
    name: "split_element",
    description: "Splits an element at a specific time",
    parameters: {
      type: "object",
      properties: {
        elementId: { type: "string" },
        time: { type: "number" },
      },
      required: ["elementId", "time"],
    },
  },
  {
    name: "delete_element",
    description: "Deletes an element from the timeline",
    parameters: {
      type: "object",
      properties: {
        elementId: { type: "string" },
      },
      required: ["elementId"],
    },
  },
  {
    name: "move_element",
    description:
      "Moves an element to a new start time and optionally a different track (e.g. move to 'Main Track' or 'Audio 1')",
    parameters: {
      type: "object",
      properties: {
        elementId: { type: "string" },
        startTime: { type: "number", description: "New start time in seconds" },
        trackId: {
          type: "string",
          description: "Optional: New track ID to move the element to",
        },
      },
      required: ["elementId", "startTime"],
    },
  },
  {
    name: "duplicate_element",
    description: "Duplicates an existing element",
    parameters: {
      type: "object",
      properties: {
        elementId: { type: "string" },
      },
      required: ["elementId"],
    },
  },
  {
    name: "undo",
    description: "Undoes the last action",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "redo",
    description: "Redoes the previously undone action",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "search_media",
    description: "Searches for stock videos or images based on a query",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "The search terms" },
        type: {
          type: "string",
          enum: ["video", "image"],
          description: "The type of media to search for",
        },
      },
      required: ["query", "type"],
    },
  },
  {
    name: "add_media",
    description: "Adds a media asset to the timeline from search results",
    parameters: {
      type: "object",
      properties: {
        mediaUrl: {
          type: "string",
          description: "The URL of the media asset from search results",
        },
        type: { type: "string", enum: ["video", "image"] },
        startTime: { type: "number" },
        duration: {
          type: "number",
          description: "Optional duration for images (defaults to 5s)",
        },
      },
      required: ["mediaUrl", "type"],
    },
  },
  {
    name: "add_transition",
    description:
      "Adds a transition between two clips or at the start/end of a clip",
    parameters: {
      type: "object",
      properties: {
        elementId: {
          type: "string",
          description: "The ID of the element to add transition to",
        },
        position: {
          type: "string",
          enum: ["in", "out"],
          description: "Whether it's an 'in' transition or 'out' transition",
        },
        kind: {
          type: "string",
          enum: [
            "fade",
            "slide",
            "wipe",
            "flip",
            "clockWipe",
            "star",
            "circle",
            "rectangle",
          ],
          description: "The type of transition",
        },
        duration: {
          type: "number",
          description: "Duration of transition in seconds",
        },
        direction: {
          type: "string",
          enum: ["from-top", "from-bottom", "from-left", "from-right"],
          description: "Direction for slide/wipe transitions",
        },
      },
      required: ["elementId", "position", "kind"],
    },
  },
  {
    name: "update_text_element",
    description: "Updates properties of an existing text element",
    parameters: {
      type: "object",
      properties: {
        elementId: { type: "string" },
        text: { type: "string" },
        fontSize: { type: "number" },
        color: { type: "string", description: "Hex color code" },
        backgroundColor: {
          type: "string",
          description: "Hex color code or 'transparent'",
        },
        textAlign: { type: "string", enum: ["left", "center", "right"] },
        fontWeight: { type: "string", enum: ["normal", "bold"] },
        fontStyle: { type: "string", enum: ["normal", "italic"] },
        textDecoration: {
          type: "string",
          enum: ["none", "underline", "line-through"],
        },
        opacity: { type: "number", description: "0 to 1" },
        x: { type: "number", description: "X position relative to center" },
        y: { type: "number", description: "Y position relative to center" },
        rotation: { type: "number", description: "Rotation in degrees" },
        scale: { type: "number", description: "Uniform scale (1 = 100%)" },
      },
      required: ["elementId"],
    },
  },
  {
    name: "set_project_settings",
    description: "Updates global project settings like background and canvas",
    parameters: {
      type: "object",
      properties: {
        backgroundColor: {
          type: "string",
          description: "Hex color code or CSS gradient",
        },
        backgroundType: { type: "string", enum: ["color", "blur"] },
        blurIntensity: { type: "number", enum: [4, 8, 18] },
      },
    },
  },
  {
    name: "generate_captions",
    description:
      "Automatically generates captions for the video based on audio",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "search_transitions",
    description: "Searches for available transitions based on a query",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "The search terms (e.g., 'fade', 'slide', 'wipe')",
        },
      },
      required: ["query"],
    },
  },
];
