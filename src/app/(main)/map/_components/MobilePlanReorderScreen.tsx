"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { MapWithDetailPanel, type MapRouteView } from "@/components/map";
import { Button } from "@/components/ui/button";
import { DrawerTitle } from "@/components/ui/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { useSelectedPlace } from "@/contexts/SelectedPlaceContext";
import { useCurrentRoomId } from "@/hooks/use-room-id";
import { usePlanReorder } from "@/hooks/usePlanReorder";
import { usePlanReorderLeaveGuard } from "@/hooks/usePlanReorderLeaveGuard";
import { usePrefetchScheduleRoutes } from "@/hooks/usePrefetchScheduleRoutes";
import { useRoomSchedules, useSchedulePlanPlaces } from "@/hooks/useRooms";
import { buildMapEditHref } from "@/lib/mobile-view";
import { formatMobileDayDate } from "@/lib/plan/mobilePlanFormat";
import { scheduleIdsToRouteColors, sortedScheduleIdsForRouteColors } from "@/lib/plan/planRouteDayColors";
import { sortRoomSchedules } from "@/lib/plan/scheduleMerge";
import type { PlanPlace } from "@/lib/plan/types";
import { cn } from "@/lib/utils";
import type { MobilePlanDayFilter } from "@/stores/mobile-plan-day-filter-store";

import { PlanDayChipRow } from "@/app/(main)/plan/_components/PlanDayChipRow";
import { PlanLoadingSkeleton } from "@/app/(main)/plan/_components/PlanLoadingSkeleton";
import {
  PlanReorderDiscardDialog,
  type PlanReorderDiscard,
} from "@/app/(main)/plan/_components/PlanReorderDiscardDialog";

import { MobilePlanReorderPlaceList } from "./MobilePlanReorderPlaceList";
import { MobilePlanReorderSheet } from "./MobilePlanReorderSheet";

const EMPTY_PLACES: PlanPlace[] = [];
const FALLBACK_DAY_COLOR = "#f12d33";
const ignoreMapClick = () => {};
const DAY_CHIP_ROW_CLASS = "shrink-0 border-b border-border bg-fill-subtle p-4";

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

  let sheetTitle: ReactNode = null;
  let sheetBody: ReactNode;
  if (schedule) {
    sheetTitle = <ReorderSheetTitle dayNumber={scheduleIds.indexOf(schedule.scheduleId) + 1} date={schedule.date} />;
    sheetBody = (
      <MobilePlanReorderPlaceList
        roomId={rid}
        scheduleId={schedule.scheduleId}
        badgeColor={dayColor}
        isSaving={reorder.isSaving}
        onShowOnMap={showOnMap}
      />
    );
  } else if (schedulesQuery.isError) {
    sheetBody = (
      <p className="px-5 py-4 text-center text-body-s-regular text-status-negative">
        일정 목록을 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.
      </p>
    );
  } else {
    sheetBody = <PlanLoadingSkeleton places className="px-5" />;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {schedulesQuery.data || schedulesQuery.isError ? (
        <PlanDayChipRow
          className={DAY_CHIP_ROW_CLASS}
          scheduleIds={scheduleIds}
          selected={editingScheduleId ?? "all"}
          showAll={false}
          onSelect={handleSelectDay}
        />
      ) : (
        <DayChipRowSkeleton />
      )}
      <MapWithDetailPanel mobileInline routeView={routeView} />
      {scheduleMissing ? null : (
        <MobilePlanReorderSheet
          title={sheetTitle}
          actions={
            <>
              <Button variant="text" disabled={reorder.isSaving} onClick={reorder.cancel} className="min-h-10 px-1.5">
                취소
              </Button>
              <Button
                variant="text"
                disabled={!schedule}
                loading={reorder.isSaving}
                loadingLabel="저장 중"
                onClick={reorder.commit}
                className="min-h-10 px-1.5 text-primary"
              >
                완료
              </Button>
            </>
          }
        >
          {sheetBody}
        </MobilePlanReorderSheet>
      )}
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

function DayChipRowSkeleton() {
  return (
    <div className={cn(DAY_CHIP_ROW_CLASS, "flex gap-2.5")}>
      {[0, 1, 2].map((chip) => (
        <Skeleton key={chip} className="h-9 w-16 rounded-full" />
      ))}
    </div>
  );
}

function ReorderSheetTitle({ dayNumber, date }: Readonly<{ dayNumber: number; date: string }>) {
  const dateLabel = formatMobileDayDate(date);
  return (
    <>
      <DrawerTitle className="shrink-0">{dayNumber}일차</DrawerTitle>
      {dateLabel ? <span className="min-w-0 truncate text-label-l-emphasis text-text-subtle">{dateLabel}</span> : null}
    </>
  );
}
