"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";

import { LocationIcon, MemoAddIcon, TimeClockIcon } from "@/assets/icons";
import { ConfirmDialog } from "@/components/settings/ConfirmDialog";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";

import { useInViewport } from "@/hooks/useInViewport";
import { useDeleteScheduleItem, useUpdateScheduleItem } from "@/hooks/useRooms";
import { usePlanPlaceCardPhoto } from "@/hooks/usePlanPlaceCardPhoto";
import { useVisiblePlacePhotoUrl } from "@/hooks/useVisiblePlacePhotoUrl";
import { bucketItemCount } from "@/lib/analytics/context";
import { AnalyticsEvents, trackAnalyticsEvent } from "@/lib/analytics/track";
import { PLAN_PLACE_CARD_TW } from "@/lib/layout-tokens";
import { handlePlacePhotoImageError } from "@/lib/places/place-photo-refresh";
import { formatScheduleTimeRange } from "@/lib/plan/scheduleTime";
import type { PlanPlace } from "@/lib/plan/types";
import { cn } from "@/lib/utils";
import { useSelectedPlace } from "@/contexts/SelectedPlaceContext";
import {
  PLAN_MAP_FOCUS_NO_LOCATION_MESSAGE,
  planPlaceFocusTarget,
  usePlanMapFocusStore,
} from "@/stores/plan-map-focus-store";

import { PlanItemMemoEditor, PlanItemMemoReadOnly } from "./PlanItemMemoForm";
import { PlanItemTimeEditor } from "./PlanItemTimeForm";
import { PlanOrderIndexBadge, PlanPlaceCardMenu } from "./PlanPlaceCardParts";

export type PlanPlaceCardProps = {
  place: PlanPlace;
  itineraryItemCount: number;
  displayOrderIndex: number;
  orderBadgeColor?: string;
  scheduleTimeEdit?: {
    roomId: string;
    scheduleId: number;
  };
  onInsertBelow?: () => void;
  reorderHandle?: ReactNode;
};

function stopCardActivation(e: React.SyntheticEvent) {
  e.stopPropagation();
}

export function PlanPlaceCard({
  place,
  itineraryItemCount,
  displayOrderIndex,
  orderBadgeColor,
  scheduleTimeEdit,
  onInsertBelow,
  reorderHandle,
}: PlanPlaceCardProps) {
  const reordering = reorderHandle !== undefined;
  const { setSelectedPlace } = useSelectedPlace();
  const focusPlace = usePlanMapFocusStore((s) => s.focusPlace);
  const clearFocus = usePlanMapFocusStore((s) => s.clearFocus);
  const focusRoomId = scheduleTimeEdit?.roomId.trim() ?? "";
  const focusScheduleId = scheduleTimeEdit?.scheduleId ?? null;
  const focused = usePlanMapFocusStore(
    (s) =>
      s.focus !== null &&
      s.focus.roomId === focusRoomId &&
      s.focus.scheduleId === focusScheduleId &&
      s.focus.itemId === place.itemId,
  );
  const focusSeqToReveal = usePlanMapFocusStore((s) =>
    s.focus !== null &&
    s.focus.source !== "card" &&
    s.focus.roomId === focusRoomId &&
    s.focus.scheduleId === focusScheduleId &&
    s.focus.itemId === place.itemId
      ? s.focus.seq
      : null,
  );
  const articleRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (focusSeqToReveal === null) return;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    articleRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
  }, [focusSeqToReveal]);
  const [thumbnailRef, thumbnailInViewport] = useInViewport<HTMLElement>();
  const { resolvedPhotoUrl, photoLoading } = usePlanPlaceCardPhoto(place, {
    enabled: thumbnailInViewport,
  });
  const { visibleUrl: visiblePhotoUrl, markUnavailable: markPhotoUnavailable } =
    useVisiblePlacePhotoUrl(resolvedPhotoUrl);

  const [memoOpen, setMemoOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);

  const { mutateAsync: removeScheduleItemMutate, isPending: isDeletingItem } = useDeleteScheduleItem();
  const { mutateAsync: updateScheduleItemMutate, isPending: isUpdatingItem } = useUpdateScheduleItem();
  const [confirmTarget, setConfirmTarget] = useState<"item" | "memo" | null>(null);

  const canManageServerItem = Boolean(scheduleTimeEdit) && typeof place.itemId === "number";

  const handleDeleteScheduleItem = useCallback(async () => {
    if (!scheduleTimeEdit || typeof place.itemId !== "number") return;
    try {
      await removeScheduleItemMutate({
        roomId: scheduleTimeEdit.roomId,
        scheduleId: scheduleTimeEdit.scheduleId,
        itemId: place.itemId,
      });
      trackAnalyticsEvent(AnalyticsEvents.removeFromItinerary, {
        room_id: scheduleTimeEdit.roomId,
        item_count_bucket: bucketItemCount(itineraryItemCount - 1),
      });
      toast.success("일정에서 삭제했어요.");
      setConfirmTarget(null);
    } catch {
      toast.error("삭제하지 못했어요.");
    }
  }, [itineraryItemCount, scheduleTimeEdit, place.itemId, removeScheduleItemMutate]);

  const handleDeleteMemo = useCallback(async () => {
    if (!scheduleTimeEdit || typeof place.itemId !== "number") return;
    try {
      await updateScheduleItemMutate({
        roomId: scheduleTimeEdit.roomId,
        scheduleId: scheduleTimeEdit.scheduleId,
        itemId: place.itemId,
        body: { memo: "" },
      });
      toast.success("메모를 삭제했어요.");
      setConfirmTarget(null);
    } catch {
      toast.error("메모를 삭제하지 못했어요.");
    }
  }, [scheduleTimeEdit, place.itemId, updateScheduleItemMutate]);

  const handleCardClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      if (!focusRoomId || focusScheduleId === null || typeof place.itemId !== "number") return;
      if (focused) {
        clearFocus();
        setSelectedPlace(null);
        return;
      }
      const target = planPlaceFocusTarget(place, focusRoomId, focusScheduleId, "card");
      if (!target) return;
      setSelectedPlace(null);
      focusPlace(target);
      if (!target.location) toast.info(PLAN_MAP_FOCUS_NO_LOCATION_MESSAGE);
    },
    [clearFocus, focusPlace, focusRoomId, focusScheduleId, focused, place, setSelectedPlace],
  );

  const scheduleItemId = scheduleTimeEdit && typeof place.itemId === "number" ? place.itemId : null;

  const canEditScheduleItem = scheduleTimeEdit != null && scheduleItemId !== null;

  const rawGooglePlaceId = typeof place.googlePlaceId === "string" ? place.googlePlaceId.trim() : "";
  const hasGooglePlace = rawGooglePlaceId.length > 0;

  const memoText = typeof place.memo === "string" ? place.memo.trim() : "";
  const hasMemo = memoText.length > 0;
  const timeRange = formatScheduleTimeRange(place.startTime ?? "", place.endTime);
  const hasTime = Boolean(timeRange);

  const memoTrigger = canEditScheduleItem ? (
    <button
      type="button"
      onMouseDown={stopCardActivation}
      onClick={(e) => {
        stopCardActivation(e);
        setMemoOpen((v) => !v);
      }}
      aria-expanded={memoOpen}
      aria-label={hasMemo ? "메모 수정" : "메모 추가"}
      data-filled={hasMemo ? "" : undefined}
      className={cn("group", PLAN_PLACE_CARD_TW.actionButton, PLAN_PLACE_CARD_TW.actionButtonTrailing)}
    >
      <MemoAddIcon size={16} className={PLAN_PLACE_CARD_TW.memoActionIcon} />
      <span>메모</span>
    </button>
  ) : null;

  const timeTrigger = canEditScheduleItem ? (
    <button
      type="button"
      onMouseDown={stopCardActivation}
      onClick={(e) => {
        stopCardActivation(e);
        setTimeOpen((v) => !v);
      }}
      aria-expanded={timeOpen}
      aria-label={hasTime ? `시간 ${timeRange} 수정` : "시간 설정"}
      data-filled={hasTime ? "" : undefined}
      className={cn("group", PLAN_PLACE_CARD_TW.actionButton, "tabular-nums")}
    >
      <TimeClockIcon size={16} className={PLAN_PLACE_CARD_TW.actionIcon} />
      <span>{timeRange || "시간"}</span>
    </button>
  ) : null;

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="relative">
        <article
          ref={articleRef}
          onClick={handleCardClick}
          aria-current={focused || undefined}
          className={cn(
            "w-full cursor-pointer transition-colors",
            PLAN_PLACE_CARD_TW.article,
            focused && "ring-1 ring-primary",
          )}
        >
          <div className={PLAN_PLACE_CARD_TW.contents}>
            <div className={PLAN_PLACE_CARD_TW.placeInfo}>
              {(() => {
                const media = photoLoading ? (
                  <Spinner className="absolute inset-0 m-auto h-5 w-5" aria-hidden />
                ) : visiblePhotoUrl ? (
                  <Image
                    src={visiblePhotoUrl}
                    alt={place.title}
                    fill
                    unoptimized
                    referrerPolicy="no-referrer"
                    className="object-cover"
                    draggable={false}
                    onError={(event) =>
                      handlePlacePhotoImageError({
                        source: "plan-place-card",
                        googlePlaceId: place.googlePlaceId,
                        placeName: place.title,
                        image: event.currentTarget,
                        onPhotoUnavailable: markPhotoUnavailable,
                      })
                    }
                  />
                ) : null;
                const orderBadge = (
                  <PlanOrderIndexBadge orderIndex={displayOrderIndex} backgroundColorHex={orderBadgeColor} />
                );

                if (!hasGooglePlace) {
                  return (
                    <div ref={thumbnailRef} className={PLAN_PLACE_CARD_TW.thumbnail}>
                      {media}
                      {orderBadge}
                    </div>
                  );
                }

                return (
                  <div
                    ref={thumbnailRef}
                    className={cn(PLAN_PLACE_CARD_TW.thumbnail, "block cursor-pointer transition hover:brightness-105")}
                  >
                    {media}
                    {orderBadge}
                    <span className={PLAN_PLACE_CARD_TW.thumbnailMapMark} aria-hidden>
                      <LocationIcon size={14} className="[&_path]:[stroke-width:1.2]" />
                    </span>
                  </div>
                );
              })()}

              <div className={PLAN_PLACE_CARD_TW.contentColumn}>
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className={PLAN_PLACE_CARD_TW.title} title={place.title}>
                    {place.title}
                  </h3>
                  {place.primaryTypeDisplayName ? (
                    <span className={PLAN_PLACE_CARD_TW.tag}>
                      <span className="truncate">{place.primaryTypeDisplayName}</span>
                    </span>
                  ) : null}
                </div>

                {place.subtitle ? (
                  <p className={PLAN_PLACE_CARD_TW.address} title={place.subtitle}>
                    <span className="flex h-5 shrink-0 items-center text-icon-subtle">
                      <LocationIcon size={16} />
                    </span>
                    <span className="line-clamp-2 min-w-0 break-words">{place.subtitle}</span>
                  </p>
                ) : null}

                {timeRange && !canEditScheduleItem ? (
                  <span
                    className={cn(
                      "inline-flex w-fit items-center rounded-md bg-primary/10 px-2 py-0.5",
                      PLAN_PLACE_CARD_TW.titleCompact,
                      "text-body-s-regular mobile:text-body-xs-regular tabular-nums text-primary-strong",
                    )}
                  >
                    {timeRange}
                  </span>
                ) : null}
              </div>
            </div>
            {canManageServerItem && !reordering ? (
              <PlanPlaceCardMenu
                placeTitle={place.title}
                deleteDisabled={isDeletingItem}
                onDelete={() => setConfirmTarget("item")}
                onInsertBelow={onInsertBelow}
              />
            ) : null}
          </div>

          {canEditScheduleItem ? (
            <div className={PLAN_PLACE_CARD_TW.actionBar} inert={reordering}>
              <div className="flex min-w-0 flex-wrap items-center">
                {timeTrigger}
                {memoTrigger}
              </div>
            </div>
          ) : null}
        </article>
        {reorderHandle ? <div className="absolute top-1/2 left-full ml-4 -translate-y-1/2">{reorderHandle}</div> : null}
      </div>

      {canEditScheduleItem && !reordering && timeOpen && scheduleTimeEdit && scheduleItemId !== null ? (
        <PlanItemTimeEditor
          key={`time-${scheduleTimeEdit.scheduleId}-${scheduleItemId}`}
          roomId={scheduleTimeEdit.roomId}
          scheduleId={scheduleTimeEdit.scheduleId}
          itemId={scheduleItemId}
          startTime={place.startTime ?? ""}
          endTime={place.endTime}
          onClose={() => setTimeOpen(false)}
        />
      ) : null}

      {canEditScheduleItem && !reordering && memoOpen && scheduleTimeEdit && scheduleItemId !== null ? (
        <PlanItemMemoEditor
          key={`memo-${scheduleTimeEdit.scheduleId}-${scheduleItemId}`}
          roomId={scheduleTimeEdit.roomId}
          scheduleId={scheduleTimeEdit.scheduleId}
          itemId={scheduleItemId}
          memo={place.memo}
          onClose={() => setMemoOpen(false)}
        />
      ) : null}

      {hasMemo && (reordering || !memoOpen) ? (
        <div className="relative">
          <div inert={reordering}>
            <PlanItemMemoReadOnly
              memo={memoText}
              onDelete={canEditScheduleItem ? () => setConfirmTarget("memo") : undefined}
              isDeleting={isUpdatingItem}
            />
          </div>
          {reordering ? (
            <button
              type="button"
              onClick={handleCardClick}
              aria-label={`${place.title} 지도에서 보기`}
              className="absolute inset-0 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-primary"
            />
          ) : null}
        </div>
      ) : null}
      {confirmTarget === "item" ? (
        <ConfirmDialog
          destructive
          title="일정에서 이 장소를 삭제할까요?"
          description="이 장소와 연결된 모든 비용도 함께 삭제돼요."
          confirmLabel="삭제"
          isPending={isDeletingItem}
          onConfirm={() => void handleDeleteScheduleItem()}
          onCancel={() => setConfirmTarget(null)}
        />
      ) : null}
      {confirmTarget === "memo" ? (
        <ConfirmDialog
          destructive
          title="메모를 삭제할까요?"
          confirmLabel="삭제"
          isPending={isUpdatingItem}
          onConfirm={() => void handleDeleteMemo()}
          onCancel={() => setConfirmTarget(null)}
        />
      ) : null}
    </div>
  );
}
