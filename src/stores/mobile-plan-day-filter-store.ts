import { create } from "zustand";

export type MobilePlanDayFilter = "all" | number;

type MobilePlanDayFilterState = {
  filterByRoomId: Record<string, MobilePlanDayFilter>;
  setFilter: (roomId: string, filter: MobilePlanDayFilter) => void;
};

export const useMobilePlanDayFilterStore = create<MobilePlanDayFilterState>((set) => ({
  filterByRoomId: {},
  setFilter: (roomId, filter) => set((s) => ({ filterByRoomId: { ...s.filterByRoomId, [roomId]: filter } })),
}));

export function usePlanDayFilter(roomId: string, scheduleIds: readonly number[]) {
  const filter = useMobilePlanDayFilterStore((s) => s.filterByRoomId[roomId] ?? "all");
  const setRoomFilter = useMobilePlanDayFilterStore((s) => s.setFilter);
  const activeFilter: MobilePlanDayFilter = filter !== "all" && !scheduleIds.includes(filter) ? "all" : filter;
  return [activeFilter, (next: MobilePlanDayFilter) => setRoomFilter(roomId, next)] as const;
}
