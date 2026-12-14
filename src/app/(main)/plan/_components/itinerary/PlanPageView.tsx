"use client";
import { PlanLoadingSkeleton } from "../PlanLoadingSkeleton";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { useCreateRoomSchedule, useDeleteRoomSchedule, useRoomSchedules } from "@/hooks/useRooms";
import { usePlanMapFocusStore } from "@/stores/plan-map-focus-store";
import { useSessionStore } from "@/stores/session-store";
import { usePlanScheduleRouteVisibilityStore } from "@/stores/plan-schedule-route-visibility-store";

import { dayNumberForInsertAfterDayIndex, mergeSchedulesWithPlaces, sortRoomSchedules } from "@/lib/plan/scheduleMerge";
import { MAIN_CARD_INNER_PADDING_X_CLASS, MAIN_SCROLLBAR_GUTTER_CLASS } from "@/lib/layout-tokens";
import { cn } from "@/lib/utils";
import { usePlanDayFilter, type MobilePlanDayFilter } from "@/stores/mobile-plan-day-filter-store";
import { ConfirmDialog } from "@/components/settings/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { usePlanReorder } from "@/hooks/usePlanReorder";

import { planCopy } from "@/lib/plan/planCopy";
import { useRoomDetail } from "@/hooks/useRoomDetail";
import { bucketMemberCount, toAnalyticsRoomRole } from "@/lib/analytics/context";
import { AnalyticsEvents, trackAnalyticsEvent } from "@/lib/analytics/track";
import { useMobileView } from "@/contexts/MobileViewContext";
import { MobilePlanView } from "../mobile/MobilePlanView";
import { PlanDayChipRow } from "../PlanDayChipRow";
import { PlanReorderDiscardDialog, type PlanReorderDiscard } from "../PlanReorderDiscardDialog";
import { PlanScheduleDayBlock } from "./PlanScheduleDayBlock";

const OUTSIDE_CLICK_SLOP_PX = 5;

export function PlanPageView() {
  const { isMobileDevice } = useMobileView();
  const clearPlanFocus = usePlanMapFocusStore((s) => s.clearFocus);
  useEffect(() => () => clearPlanFocus(), [clearPlanFocus]);

  const storedId = useSessionStore((s) => s.currentRoomId);
  const roomId = typeof storedId === "string" && storedId.trim().length > 0 ? storedId.trim() : "";
  const roomIdForQueries = roomId.length > 0 ? roomId : null;

  const { data: roomDetail } = useRoomDetail(roomIdForQueries);

  const lastTrackedPlanIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!roomDetail || lastTrackedPlanIdRef.current === roomDetail.id) return;
    lastTrackedPlanIdRef.current = roomDetail.id;
    trackAnalyticsEvent(AnalyticsEvents.viewPlan, {
      room_id: roomDetail.id,
      member_count_bucket: bucketMemberCount(roomDetail.memberCount),
      role: toAnalyticsRoomRole(roomDetail.role),
    });
  }, [roomDetail]);

  const { data: schedules, isPending, isError, isLoadingError } = useRoomSchedules(roomIdForQueries);
  const { mutate: deleteSchedule, isPending: isDeletingSchedule } = useDeleteRoomSchedule();
  const [dayToDelete, setDayToDelete] = useState<{
    scheduleId: number;
    isLast: boolean;
  } | null>(null);
  const { mutateAsync: createScheduleAsync, isPending: isCreatingSchedule } = useCreateRoomSchedule();

  const scheduleList = useMemo(() => schedules ?? [], [schedules]);
  const sortedSchedules = useMemo(() => sortRoomSchedules(scheduleList), [scheduleList]);

  const scheduleIds = useMemo(() => sortedSchedules.map((s) => s.scheduleId), [sortedSchedules]);
  const scheduleIdsKey = scheduleIds.join(",");

  useLayoutEffect(() => {
    const ids = scheduleIdsKey.length > 0 ? scheduleIdsKey.split(",").map(Number).filter(Number.isFinite) : [];
    usePlanScheduleRouteVisibilityStore.getState().syncRouteVisibility(ids);
  }, [scheduleIdsKey]);

  const [dayFilter, setDayFilter] = usePlanDayFilter(roomId, scheduleIds);

  const [editingScheduleIdState, setEditingScheduleId] = useState<number | null>(null);
  const editingScheduleId =
    editingScheduleIdState !== null && scheduleIds.includes(editingScheduleIdState) ? editingScheduleIdState : null;
  const handleEditingScheduleChange = useCallback(
    (scheduleId: number | null) => {
      clearPlanFocus();
      setEditingScheduleId(scheduleId);
    },
    [clearPlanFocus],
  );
  const reorder = usePlanReorder({ roomId, editingScheduleId, onEditingScheduleChange: handleEditingScheduleChange });
  const { cancel: cancelReorder, isSaving: isSavingOrder, hasChanges: hasOrderChanges } = reorder;
  const [pendingDiscard, setPendingDiscard] = useState<PlanReorderDiscard | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chipRowRef = useRef<HTMLDivElement>(null);
  const editingDayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editingScheduleId === null || isSavingOrder || pendingDiscard !== null) return;
    const isOutside = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return false;
      if (editingDayRef.current?.contains(target) || chipRowRef.current?.contains(target)) return false;
      if (target.closest("[data-sonner-toaster]")) return false;
      const onScrollbar =
        target instanceof HTMLElement && target.clientWidth > 0 && event.offsetX >= target.clientWidth;
      return !onScrollbar;
    };
    let pointerStart: { x: number; y: number } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      pointerStart = { x: event.clientX, y: event.clientY };
      if (!hasOrderChanges && isOutside(event)) cancelReorder();
    };
    const onClickCapture = (event: MouseEvent) => {
      const start = pointerStart;
      pointerStart = null;
      const dragged =
        start !== null && Math.hypot(event.clientX - start.x, event.clientY - start.y) > OUTSIDE_CLICK_SLOP_PX;
      if (!hasOrderChanges || dragged || !isOutside(event)) return;
      event.preventDefault();
      event.stopPropagation();
      setPendingDiscard({ kind: "leave" });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (hasOrderChanges) setPendingDiscard({ kind: "leave" });
      else cancelReorder();
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("click", onClickCapture, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("click", onClickCapture, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [cancelReorder, editingScheduleId, hasOrderChanges, isSavingOrder, pendingDiscard]);

  const handleSelectDay = (next: MobilePlanDayFilter) => {
    if (editingScheduleId === null) {
      if (next !== dayFilter) clearPlanFocus();
      setDayFilter(next);
      return;
    }
    if (next === "all" || next === editingScheduleId || isSavingOrder) return;
    if (hasOrderChanges) setPendingDiscard({ kind: "switch-day", scheduleId: next });
    else reorder.start(next);
  };

  const planDays = useMemo(
    () => (scheduleList.length > 0 ? mergeSchedulesWithPlaces(scheduleList) : []),
    [scheduleList],
  );

  const handleDeleteScheduleDay = useCallback(
    (dayIndex: number) => {
      if (!roomId.length) return;
      if (isDeletingSchedule) return;
      const sid = sortedSchedules[dayIndex]?.scheduleId;
      if (sid == null) return;
      setDayToDelete({ scheduleId: sid, isLast: sortedSchedules.length === 1 });
    },
    [isDeletingSchedule, roomId, sortedSchedules],
  );

  const handleConfirmDeleteScheduleDay = useCallback(() => {
    if (!dayToDelete) return;
    const { isLast } = dayToDelete;
    deleteSchedule(
      { roomId, scheduleId: dayToDelete.scheduleId },
      {
        onSuccess: () => {
          setDayToDelete(null);
          toast.success(isLast ? "일차를 비웠어요." : "일차를 삭제했어요.");
        },
      },
    );
  }, [dayToDelete, deleteSchedule, roomId]);

  const handleInsertScheduleAfter = useCallback(
    (dayIndex: number) => {
      if (!roomId.length) return;
      if (isCreatingSchedule) return;
      const dayNumber = dayNumberForInsertAfterDayIndex(dayIndex);
      void createScheduleAsync({ roomId, body: { dayNumber } }).catch((e) => {
        toast.error(e instanceof Error && e.message.trim() ? e.message : "일차를 추가하지 못했어요.");
      });
    },
    [createScheduleAsync, isCreatingSchedule, roomId],
  );

  const showInitialLoading = Boolean(roomId.length > 0 && isPending && schedules === undefined);

  const deleteDayDialog = dayToDelete ? (
    <ConfirmDialog
      destructive
      title={dayToDelete.isLast ? "이 일차를 비울까요?" : "이 일차를 삭제할까요?"}
      description={
        dayToDelete.isLast
          ? "마지막 일차는 남고, 이 일차의 모든 장소와 비용이 삭제돼요."
          : "이 일차에 포함된 모든 장소와 비용도 함께 삭제돼요."
      }
      confirmLabel={dayToDelete.isLast ? "비우기" : "삭제"}
      isPending={isDeletingSchedule}
      onConfirm={handleConfirmDeleteScheduleDay}
      onCancel={() => setDayToDelete(null)}
    />
  ) : null;

  if (isMobileDevice) {
    return (
      <>
        <MobilePlanView
          roomId={roomId}
          schedules={sortedSchedules}
          isLoading={showInitialLoading}
          isError={isLoadingError}
          menuDisabled={isCreatingSchedule || isDeletingSchedule}
          onRequestDeleteDay={handleDeleteScheduleDay}
        />
        {deleteDayDialog}
      </>
    );
  }

  const statusClassName = cn(
    "rounded-xl border border-gray-border bg-white py-3 text-body-m-regular mobile:text-body-s-regular",
    MAIN_CARD_INNER_PADDING_X_CLASS,
  );

  const visibleDays = planDays.flatMap((day, dayIndex) => {
    const scheduleId = sortedSchedules[dayIndex]!.scheduleId;
    if (editingScheduleId !== null) {
      if (scheduleId !== editingScheduleId) return [];
      return [
        <div key={day.id} ref={editingDayRef}>
          <PlanScheduleDayBlock
            roomId={roomId}
            scheduleId={scheduleId}
            title={day.dayLabel}
            subtitle={day.dateLabel}
            dateHeading={day.shortDateLabel}
            reorder={{ scrollRef, disabled: isSavingOrder }}
            isScheduleMenuDisabled
          />
        </div>,
      ];
    }
    if (dayFilter !== "all" && dayFilter !== scheduleId) return [];
    return [
      <PlanScheduleDayBlock
        key={day.id}
        roomId={roomId}
        scheduleId={scheduleId}
        title={day.dayLabel}
        subtitle={day.dateLabel}
        dateHeading={day.shortDateLabel}
        onRequestReorder={() => reorder.start(scheduleId)}
        onRequestDeleteSchedule={() => handleDeleteScheduleDay(dayIndex)}
        onRequestInsertScheduleAfter={() => handleInsertScheduleAfter(dayIndex)}
        isScheduleMenuDisabled={isCreatingSchedule || isDeletingSchedule}
      />,
    ];
  });

  return (
    <>
      <div ref={scrollRef} className={cn("min-h-0 flex-1 overflow-y-auto bg-fill", MAIN_SCROLLBAR_GUTTER_CLASS)}>
        {scheduleIds.length > 0 ? (
          <div ref={chipRowRef} className="sticky top-0 z-30 bg-fill px-5 py-4">
            <PlanDayChipRow
              scheduleIds={scheduleIds}
              selected={editingScheduleId ?? dayFilter}
              showAll={editingScheduleId === null}
              onSelect={handleSelectDay}
            >
              {editingScheduleId !== null ? (
                <Button
                  tone="brand"
                  size="sm"
                  loading={isSavingOrder}
                  loadingLabel="저장 중"
                  onClick={reorder.commit}
                  className="shrink-0"
                >
                  완료
                </Button>
              ) : null}
            </PlanDayChipRow>
          </div>
        ) : null}
        <div className="flex flex-col gap-2.5 px-5 pb-5">
          {showInitialLoading ? <PlanLoadingSkeleton /> : null}
          {isError ? (
            <p className={cn(statusClassName, "text-primary")}>
              일정 목록을 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.
            </p>
          ) : null}
          {!showInitialLoading && !isError && planDays.length === 0 ? (
            <p className={cn(statusClassName, "text-dark-gray")}>{planCopy.scheduleEmpty}</p>
          ) : null}
          {visibleDays}
        </div>
      </div>
      {deleteDayDialog}
      {pendingDiscard ? (
        <PlanReorderDiscardDialog
          discard={pendingDiscard}
          onConfirm={() => {
            if (pendingDiscard.kind === "switch-day") reorder.start(pendingDiscard.scheduleId);
            else cancelReorder();
            setPendingDiscard(null);
          }}
          onCancel={() => setPendingDiscard(null)}
        />
      ) : null}
    </>
  );
}
