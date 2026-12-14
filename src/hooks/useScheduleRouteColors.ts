import { useMemo } from "react";

import { useRoomSchedules } from "@/hooks/useRooms";
import { scheduleIdsToRouteColors } from "@/lib/plan/planRouteDayColors";

export function useScheduleRouteColors(roomId: string | null): ReadonlyMap<number, string> {
  const { data: schedules } = useRoomSchedules(roomId);
  return useMemo(
    () => scheduleIdsToRouteColors((schedules ?? []).map((s) => s.scheduleId).sort((a, b) => a - b)),
    [schedules],
  );
}
