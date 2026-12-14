"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { MapWithDetailPanel, type MapRouteView } from "@/components/map";
import { Button } from "@/components/ui/button";
import { useSelectedPlace } from "@/contexts/SelectedPlaceContext";
import { useCurrentRoomId } from "@/hooks/use-room-id";
import { usePlanReorder } from "@/hooks/usePlanReorder";
import { usePlanReorderLeaveGuard } from "@/hooks/usePlanReorderLeaveGuard";
import { usePrefetchScheduleRoutes } from "@/hooks/usePrefetchScheduleRoutes";
import { useRoomSchedules, useSchedulePlanPlaces } from "@/hooks/useRooms";
import { buildMapEditHref } from "@/lib/mobile-view";
import { scheduleIdsToRouteColors, sortedScheduleIdsForRouteColors } from "@/lib/plan/planRouteDayColors";
import { sortRoomSchedules } from "@/lib/plan/scheduleMerge";
import type { PlanPlace } from "@/lib/plan/types";
import type { MobilePlanDayFilter } from "@/stores/mobile-plan-day-filter-store";

import { PlanDayChipRow } from "@/app/(main)/plan/_components/PlanDayChipRow";
import {
  PlanReorderDiscardDialog,
  type PlanReorderDiscard,
} from "@/app/(main)/plan/_components/PlanReorderDiscardDialog";

import { MobilePlanReorderSheet } from "./MobilePlanReorderSheet";

const EMPTY_PLACES: PlanPlace[] = [];
const FALLBACK_DAY_COLOR = "#f12d33";
const ignoreMapClick = () => {};

type MapFocus = { scheduleId: number | null; itemId: number | null; camera: MapRouteView["camera"] };

export function MobilePlanReorderScreen({ scheduleId }: Readonly<{ scheduleId: number | null }>) {
  const router = useRouter();
  const { roomId } = useCurrentRoomId();
  const rid = typeof roomId === "string" ? roomId.trim() : "";
  const { setSelectedPlace } = useSelectedPlace();

  const schedulesQuery = useRoomSchedules(rid || null);
  const schedules = useMemo(() => sortRoomSchedules(schedulesQuery.data ?? []), [schedulesQuery.data]);
  const scheduleIds = schedules.map((s) => s.scheduleId);
  const schedule = schedules.find((s) => s.scheduleId === scheduleId);
  const editingScheduleId = schedule?.scheduleId ?? null;
  const scheduleMissing = schedulesQuery.data !== undefined && schedule === undefined;

  useEffect(() => {
    if (scheduleMissing) router.replace("/plan");
  }, [router, scheduleMissing]);

  const reorder = usePlanReorder({
    roomId: rid,
    editingScheduleId,
    onEditingScheduleChange: (next) => {
      if (next === null) router.replace("/plan");
      else router.replace(buildMapEditHref(next));
    },
  });
  const [pendingDiscard, setPendingDiscard] = useState<PlanReorderDiscard | null>(null);
  usePlanReorderLeaveGuard(reorder.hasChanges, reorder.isSaving, (proceed) =>
    setPendingDiscard({ kind: "leave", proceed }),
  );
  const [sheetElement, setSheetElement] = useState<HTMLDivElement | null>(null);
  const [mapFocus, setMapFocus] = useState<MapFocus>({
    scheduleId: editingScheduleId,
    itemId: null,
    camera: { kind: "fit", seq: 0 },
  });
  if (mapFocus.scheduleId !== editingScheduleId) {
    setMapFocus({ scheduleId: editingScheduleId, itemId: null, camera: { kind: "fit", seq: mapFocus.camera.seq + 1 } });
  }
  const showOnMap = (itemId: number) =>
    setMapFocus((prev) => ({ ...prev, itemId, camera: { kind: "pan", seq: prev.camera.seq + 1 } }));

  const placesQuery = useSchedulePlanPlaces(rid || null, editingScheduleId);
  const places = placesQuery.data ?? EMPTY_PLACES;

  const routesReady = usePrefetchScheduleRoutes(
    rid,
    editingScheduleId ?? -1,
    places,
    editingScheduleId !== null && placesQuery.isSuccess && !placesQuery.isFetching && places.length >= 2,
  );
  const locations = useMemo(
    () =>
      places.flatMap((p) =>
        p.location && typeof p.itemId === "number"
          ? [{ itemId: p.itemId, lat: p.location.lat, lng: p.location.lng }]
          : [],
      ),
    [places],
  );
  const colorBySchedule = useMemo(
    () =>
      scheduleIdsToRouteColors(
        sortedScheduleIdsForRouteColors(Object.fromEntries(schedules.map((s) => [s.scheduleId, true]))),
      ),
    [schedules],
  );
  const dayColor =
    editingScheduleId === null ? FALLBACK_DAY_COLOR : (colorBySchedule.get(editingScheduleId) ?? FALLBACK_DAY_COLOR);

  useEffect(() => {
    setSelectedPlace(null);
  }, [setSelectedPlace]);

  const routeView: MapRouteView = {
    scheduleId: editingScheduleId,
    color: dayColor,
    focusedItemId: mapFocus.itemId,
    routesReady,
    onStopClick: ignoreMapClick,
    camera: mapFocus.camera,
    locations,
    expanded: false,
    coverElement: sheetElement,
    candidate: null,
    onPlaceClick: ignoreMapClick,
    onCandidateClick: ignoreMapClick,
    onBackgroundClick: ignoreMapClick,
  };

  const handleSelectDay = (next: MobilePlanDayFilter) => {
    if (next === "all" || next === editingScheduleId || reorder.isSaving) return;
    if (reorder.hasChanges) setPendingDiscard({ kind: "switch-day", scheduleId: next });
    else reorder.start(next);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PlanDayChipRow
        className="shrink-0 border-b border-border bg-fill-subtle p-4"
        scheduleIds={scheduleIds}
        selected={editingScheduleId ?? "all"}
        showAll={false}
        onSelect={handleSelectDay}
      />
      <MapWithDetailPanel mobileInline routeView={routeView} />
      {schedule ? (
        <MobilePlanReorderSheet
          ref={setSheetElement}
          roomId={rid}
          schedule={schedule}
          dayNumber={scheduleIds.indexOf(schedule.scheduleId) + 1}
          badgeColor={dayColor}
          isSaving={reorder.isSaving}
          actions={
            <>
              <Button variant="text" disabled={reorder.isSaving} onClick={reorder.cancel} className="min-h-10 px-1.5">
                취소
              </Button>
              <Button
                variant="text"
                loading={reorder.isSaving}
                loadingLabel="저장 중"
                onClick={reorder.commit}
                className="min-h-10 px-1.5 text-primary"
              >
                완료
              </Button>
            </>
          }
          onShowOnMap={showOnMap}
        />
      ) : null}
      {pendingDiscard ? (
        <PlanReorderDiscardDialog
          discard={pendingDiscard}
          onConfirm={() => {
            if (pendingDiscard.kind === "switch-day") {
              reorder.start(pendingDiscard.scheduleId);
            } else {
              reorder.discard();
              pendingDiscard.proceed();
            }
            setPendingDiscard(null);
          }}
          onCancel={() => setPendingDiscard(null)}
        />
      ) : null}
    </div>
  );
}
