import { create } from "zustand";

type DesktopMapSearchState = {
  focusInput: (() => void) | null;
  setFocusInput: (fn: (() => void) | null) => void;
  calloutRequest: number;
  requestCallout: () => void;
  clearCallout: () => void;
};

export const useDesktopMapSearchStore = create<DesktopMapSearchState>((set) => ({
  focusInput: null,
  setFocusInput: (focusInput) => set({ focusInput }),
  calloutRequest: 0,
  requestCallout: () => set((state) => ({ calloutRequest: state.calloutRequest + 1 })),
  clearCallout: () => set({ calloutRequest: 0 }),
}));
