import { create } from "zustand";
import { persist } from "zustand/middleware";

interface DarkAiState {
  isOpen: boolean;
  width: number; // percentage (ResizablePanel sizing)

  setOpen: (open: boolean) => void;
  open: () => void;
  close: () => void;
  toggle: () => void;

  setWidth: (width: number) => void;
}

export const useDarkAiStore = create<DarkAiState>()(
  persist(
    (set, get) => ({
      isOpen: false,
      width: 26,

      setOpen: (open) => set({ isOpen: open }),
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      toggle: () => set({ isOpen: !get().isOpen }),

      setWidth: (width) => set({ width }),
    }),
    {
      name: "dark-ai-panel",
      partialize: (state) => ({
        isOpen: state.isOpen,
        width: state.width,
      }),
    }
  )
);
