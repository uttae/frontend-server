import { create } from "zustand";

type DesktopMapSearchState = {
  focusInput: (() => void) | null;
  setFocusInput: (fn: (() => void) | null) => void;
};

export const useDesktopMapSearchStore = create<DesktopMapSearchState>((set) => ({
  focusInput: null,
  setFocusInput: (focusInput) => set({ focusInput }),
}));
