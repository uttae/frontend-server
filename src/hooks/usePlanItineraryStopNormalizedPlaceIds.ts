"use client";

import { useQueries, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { usePlanItineraryMapDays } from "@/hooks/usePlanItineraryMapDays";
import { useRoomSchedules } from "@/hooks/useRooms";
import { normalizeGooglePlaceResourceId } from "@/lib/maps";
import { schedulePlanPlacesQueryOptions } from "@/lib/plan/scheduleItemPlaces";
import { useSessionStore } from "@/stores/session-store";

const EMPTY = new Set<string>();

export function usePlanItineraryStopNormalizedPlaceIds(enabled: boolean, routeVisible: boolean): ReadonlySet<string> {
  const roomIdRaw = useSessionStore((s) => s.currentRoomId);
  const rid = typeof roomIdRaw === "string" ? roomIdRaw.trim() : "";
  const queryClient = useQueryClient();
  const { isSuccess: schedulesHydrated } = useRoomSchedules(rid || null);

  const { scheduleIds: drawnScheduleIds } = usePlanItineraryMapDays(rid, null, routeVisible);

  const placesQueries = useQueries({
    queries: drawnScheduleIds.map((scheduleId) => ({
      ...schedulePlanPlacesQueryOptions(queryClient, rid, scheduleId),
      enabled: enabled && rid.length > 0 && drawnScheduleIds.length > 0 && schedulesHydrated,
      refetchOnWindowFocus: false,
    })),
  });

  return useMemo(() => {
    if (!enabled || rid.length === 0) return EMPTY;

    const ids = new Set<string>();
    drawnScheduleIds.forEach((_, bucketIdx) => {
      const places = placesQueries[bucketIdx]?.data ?? [];
      for (const place of places) {
        const gid = typeof place.googlePlaceId === "string" ? place.googlePlaceId.trim() : "";
        if (!gid.length) continue;
        ids.add(normalizeGooglePlaceResourceId(gid));
      }
    });
    return ids;
  }, [enabled, rid, drawnScheduleIds, placesQueries]);
}
