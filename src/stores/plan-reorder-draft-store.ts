import { create } from "zustand";

import { mergeDraftOrder } from "@/lib/plan/reorderDraftOrder";
import type { PlanPlace } from "@/lib/plan/types";

export type PlanReorderDraft = { scheduleId: number; itemIds: number[] | null };

type PlanReorderDraftState = {
  draftByRoomId: Record<string, PlanReorderDraft>;
  setDraft: (roomId: string, draft: PlanReorderDraft) => void;
  clearDraft: (roomId: string) => void;
};

export const usePlanReorderDraftStore = create<PlanReorderDraftState>((set) => ({
  draftByRoomId: {},
  setDraft: (roomId, draft) => set((s) => ({ draftByRoomId: { ...s.draftByRoomId, [roomId]: draft } })),
  clearDraft: (roomId) =>
    set((s) => {
      if (!(roomId in s.draftByRoomId)) return s;
      const draftByRoomId = { ...s.draftByRoomId };
      delete draftByRoomId[roomId];
      return { draftByRoomId };
    }),
}));

export function placesInDraftOrder(
  places: PlanPlace[],
  draft: PlanReorderDraft | undefined,
  scheduleId: number,
): PlanPlace[] {
  if (draft?.scheduleId !== scheduleId || draft.itemIds === null) return places;
  const byItemId = new Map(places.map((place) => [place.itemId, place]));
  const serverItemIds = places.flatMap((place) => (typeof place.itemId === "number" ? [place.itemId] : []));
  return mergeDraftOrder(draft.itemIds, serverItemIds).flatMap((itemId) => {
    const place = byItemId.get(itemId);
    return place ? [place] : [];
  });
}
