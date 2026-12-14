import { useMemo } from "react";
import { usePathname } from "next/navigation";

import { useMobileView } from "@/contexts/MobileViewContext";
import { useRoomSchedules } from "@/hooks/useRooms";
import { isPlanPathname } from "@/lib/mobile-view";
import { sortRoomSchedules } from "@/lib/plan/scheduleMerge";
import { usePlanDayFilter } from "@/stores/mobile-plan-day-filter-store";
import { usePlanMapFocusStore, type PlanMapFocus } from "@/stores/plan-map-focus-store";
import { usePlanReorderDraftStore } from "@/stores/plan-reorder-draft-store";

export type PlanItineraryMapDays = {
  scheduleIds: number[];
  chipScheduleId: number | null;
  webFocus: PlanMapFocus | null;
};

export function usePlanItineraryMapDays(
  roomId: string,
  routeDay: { scheduleId: number | null } | null,
  routeVisible: boolean,
): PlanItineraryMapDays {
  const { data: roomSchedules } = useRoomSchedules(roomId || null);
  const roomScheduleIds = useMemo(
    () => sortRoomSchedules(roomSchedules ?? []).map((s) => s.scheduleId),
    [roomSchedules],
  );
  const [dayFilter] = usePlanDayFilter(roomId, roomScheduleIds);
  const onPlanScreen = isPlanPathname(usePathname());
  const reorderDraft = usePlanReorderDraftStore((s) => s.draftByRoomId[roomId]);
  const { isMobileDevice } = useMobileView();

  const inRouteView = routeDay !== null;
  const routeDayScheduleId = routeDay?.scheduleId ?? null;
  const webFocus = usePlanMapFocusStore((s) =>
    !inRouteView && !isMobileDevice && s.focus && s.focus.roomId === roomId ? s.focus : null,
  );
  const reorderScheduleId =
    reorderDraft && roomScheduleIds.includes(reorderDraft.scheduleId) ? reorderDraft.scheduleId : null;
  const chipScheduleId =
    inRouteView || isMobileDevice
      ? null
      : (reorderScheduleId ?? (onPlanScreen && dayFilter !== "all" ? dayFilter : null));

  return useMemo(() => {
    const webFocusScheduleId = webFocus?.scheduleId ?? null;
    const pickScheduleIds = (): number[] => {
      if (inRouteView) return routeDayScheduleId !== null ? [routeDayScheduleId] : [];
      if (webFocusScheduleId !== null) return [webFocusScheduleId];
      if (!routeVisible) return [];
      if (chipScheduleId !== null) return [chipScheduleId];
      return roomScheduleIds;
    };
    return {
      scheduleIds: pickScheduleIds(),
      chipScheduleId,
      webFocus,
    };
  }, [chipScheduleId, inRouteView, roomScheduleIds, routeDayScheduleId, routeVisible, webFocus]);
}
