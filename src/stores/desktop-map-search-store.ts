import { create } from "zustand";

type DesktopMapSearchState = {
  focusInput: (() => void) | null;
  setFocusInput: (fn: (() => void) | null) => void;
  calloutRequest: number;
  requestCallout: () => void;
};

export const useDesktopMapSearchStore = create<DesktopMapSearchState>((set) => ({
  focusInput: null,
  setFocusInput: (focusInput) => set({ focusInput }),
  calloutRequest: 0,
  requestCallout: () => set((state) => ({ calloutRequest: state.calloutRequest + 1 })),
}));
