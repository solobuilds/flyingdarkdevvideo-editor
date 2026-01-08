/**
 * Shared transitions catalog for the editor.
 *
 * Notes:
 * - This is intentionally "data only" (no runtime rendering here).
 * - Ported from the `video-editor` project's transitions list.
 * - FlyingDarkDev currently doesn't apply transitions during canvas render; this file
 *   is used by the UI (Step 1-3) to browse/select transitions.
 */

export type TransitionType = "transition";

export type TransitionKind =
  | "none"
  | "fade"
  | "slide"
  | "wipe"
  | "flip"
  | "clockWipe"
  | "star"
  | "circle"
  | "rectangle";

export type TransitionDirection =
  | "from-top"
  | "from-bottom"
  | "from-left"
  | "from-right";

export interface TransitionDefinition {
  id: string;
  type: TransitionType;
  kind: TransitionKind;

  /**
   * Optional display name (used for some directional transitions).
   * If omitted, the UI should derive a label from `kind`.
   */
  name?: string;

  /**
   * Duration in seconds.
   * In the source project most transitions are 0.5s (except "none").
   */
  duration: number;

  /**
   * Optional direction for directional transitions (slide/wipe).
   */
  direction?: TransitionDirection;

  /**
   * Preview image URL (remote).
   */
  preview: string;
}

// From iTransition interface, omit fromId, toId (as in source project)
export const TRANSITIONS: TransitionDefinition[] = [
  {
    id: "1",
    kind: "none",
    duration: 0,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/transition-none.png",
    type: "transition",
  },
  {
    id: "2",
    kind: "fade",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/fade.webp",
    type: "transition",
  },
  {
    id: "3",
    kind: "slide",
    name: "slide up",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/slide-up.webp",
    type: "transition",
    direction: "from-bottom",
  },
  {
    id: "4",
    kind: "slide",
    name: "slide down",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/slide-down.webp",
    type: "transition",
    direction: "from-top",
  },
  {
    id: "5",
    kind: "slide",
    name: "slide left",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/slide-left.webp",
    type: "transition",
    direction: "from-right",
  },
  {
    id: "6",
    kind: "slide",
    name: "slide right",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/slide-right.webp",
    type: "transition",
    direction: "from-left",
  },
  {
    id: "7",
    kind: "wipe",
    name: "wipe up",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/wipe-up.webp",
    type: "transition",
    direction: "from-bottom",
  },
  {
    id: "8",
    kind: "wipe",
    name: "wipe down",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/wipe-down.webp",
    type: "transition",
    direction: "from-top",
  },
  {
    id: "9",
    kind: "wipe",
    name: "wipe left",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/wipe-left.webp",
    type: "transition",
    direction: "from-right",
  },
  {
    id: "10",
    kind: "wipe",
    name: "wipe right",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/wipe-right.webp",
    type: "transition",
    direction: "from-left",
  },
  {
    id: "11",
    kind: "flip",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/flip.webp",
    type: "transition",
  },
  {
    id: "12",
    kind: "clockWipe",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/clock-wipe.webp",
    type: "transition",
  },
  {
    id: "13",
    kind: "star",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/star.webp",
    type: "transition",
  },
  {
    id: "14",
    kind: "circle",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/circle.webp",
    type: "transition",
  },
  {
    id: "15",
    kind: "rectangle",
    duration: 0.5,
    preview: "https://ik.imagekit.io/wombo/transitions-v2/rectangle.webp",
    type: "transition",
  },
];

/**
 * Simple helper for UI labels.
 */
export function getTransitionLabel(t: TransitionDefinition): string {
  if (t.name?.trim()) return t.name;
  switch (t.kind) {
    case "none":
      return "none";
    case "fade":
      return "fade";
    case "slide":
      return "slide";
    case "wipe":
      return "wipe";
    case "flip":
      return "flip";
    case "clockWipe":
      return "clock wipe";
    case "star":
      return "star";
    case "circle":
      return "circle";
    case "rectangle":
      return "rectangle";
    default: {
      const _exhaustive: never = t.kind;
      return String(_exhaustive);
    }
  }
}
