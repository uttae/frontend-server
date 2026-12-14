"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";

import { MenuHamburgerIcon } from "@/assets/icons";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { useSchedulePlanPlaces } from "@/hooks/useRooms";
import { usePlanReorderDrag } from "@/hooks/usePlanReorderDrag";
import type { RoomSchedule } from "@/lib/api/rooms/schedules";
import { formatMobileDayDate } from "@/lib/plan/mobilePlanFormat";
import { planCopy } from "@/lib/plan/planCopy";
import { placesInDraftOrder, usePlanReorderDraftStore } from "@/stores/plan-reorder-draft-store";

import { PlanLoadingSkeleton } from "@/app/(main)/plan/_components/PlanLoadingSkeleton";
import { MobilePlanPlaceCard } from "@/app/(main)/plan/_components/mobile/MobilePlanPlaceCard";

const SHEET_HANDLE_STRIP_PX = 20;
const SHEET_DEFAULT_SNAP_POINT = 0.5;
const SHEET_MAX_HEIGHT = "70dvh";
const CARD_GAP_PX = 16;
const ignoreEdit = () => {};

export function MobilePlanReorderSheet({
  ref,
  roomId,
  schedule,
  dayNumber,
  badgeColor,
  isSaving,
  onCommit,
  onShowOnMap,
}: Readonly<{
  ref: (element: HTMLDivElement | null) => void;
  roomId: string;
  schedule: RoomSchedule;
  dayNumber: number;
  badgeColor: string;
  isSaving: boolean;
  onCommit: () => void;
  onShowOnMap: (itemId: number) => void;
}>) {
  const { scheduleId } = schedule;
  const [heightPx, setHeightPx] = useState<number | null>(null);
  const [portalContainer, setPortalContainer] = useState<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const setPopup = useCallback(
    (element: HTMLDivElement | null) => {
      popupRef.current = element;
      ref(element);
    },
    [ref],
  );

  const { data, isError } = useSchedulePlanPlaces(roomId, scheduleId);
  const draft = usePlanReorderDraftStore((s) => s.draftByRoomId[roomId]);
  const setDraft = usePlanReorderDraftStore((s) => s.setDraft);
  const places = placesInDraftOrder(data ?? [], draft, scheduleId);
  const drag = usePlanReorderDrag({
    itemIds: places.flatMap((place) => (typeof place.itemId === "number" ? [place.itemId] : [])),
    enabled: !isSaving,
    rowGapPx: CARD_GAP_PX,
    scrollRef: bodyRef,
    onReorder: (itemIds) => setDraft(roomId, { scheduleId, itemIds }),
  });

  let body: ReactNode;
  if (data) {
    body =
      places.length === 0 ? (
        <p className="py-4 text-center text-body-s-regular text-text-subtle">{planCopy.placesEmpty}</p>
      ) : (
        places.map((place, index) => {
          const itemId = place.itemId;
          if (typeof itemId !== "number") return null;
          return (
            <div
              key={place.id}
              ref={(el) => drag.registerRow(itemId, el)}
              style={drag.rowStyle(itemId)}
              className="flex items-center gap-1"
            >
              <div className="relative min-w-0 flex-1">
                <div inert>
                  <MobilePlanPlaceCard
                    place={place}
                    orderNumber={index + 1}
                    badgeColor={badgeColor}
                    onEditMemo={ignoreEdit}
                    onEditTime={ignoreEdit}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onShowOnMap(itemId)}
                  aria-label={`${index + 1}번째 장소 ${place.title} 지도에서 보기`}
                  className="absolute inset-0 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-primary-strong"
                />
              </div>
              <button
                type="button"
                aria-label={`${place.title} 순서 옮기기`}
                onPointerDown={(e) => drag.startDrag(itemId, e)}
                className="grid size-10 shrink-0 cursor-grab touch-none place-items-center text-icon-subtle"
              >
                <MenuHamburgerIcon size={24} />
              </button>
            </div>
          );
        })
      );
  } else if (isError) {
    body = <p className="py-4 text-center text-body-s-regular text-status-negative">장소 목록을 불러오지 못했어요.</p>;
  } else {
    body = <PlanLoadingSkeleton places />;
  }

  const snapPoint = heightPx ?? SHEET_DEFAULT_SNAP_POINT;
  const stayWhereReleased = () => {
    const popup = popupRef.current;
    const viewport = popup?.parentElement;
    if (!popup || !viewport) return;
    const releasedPx = viewport.getBoundingClientRect().bottom - popup.getBoundingClientRect().top;
    setHeightPx(Math.round(Math.min(Math.max(releasedPx, SHEET_HANDLE_STRIP_PX), popup.offsetHeight)));
  };

  const dateLabel = formatMobileDayDate(schedule.date);
  return (
    <>
      <div ref={setPortalContainer} className="contents" />
      <Drawer
        open
        modal={false}
        closeDisabled
        snapPoints={[SHEET_HANDLE_STRIP_PX, snapPoint]}
        snapPoint={snapPoint}
        onSnapPointChange={stayWhereReleased}
      >
        <DrawerContent
          ref={setPopup}
          className="h-[70dvh] rounded-t-2xl bg-fill shadow-[0_-2px_10px_0_rgb(31_34_41/0.1)] after:bg-fill"
          style={{
            paddingBottom: `min(${SHEET_MAX_HEIGHT} - ${SHEET_HANDLE_STRIP_PX}px, max(0px, var(--drawer-snap-point-offset, 0px) + var(--drawer-swipe-movement-y, 0px)))`,
          }}
          container={portalContainer}
        >
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex shrink-0 items-center gap-2 px-5 py-2.5">
              <DrawerTitle className="shrink-0">{dayNumber}일차</DrawerTitle>
              {dateLabel ? (
                <span className="min-w-0 truncate text-label-l-emphasis text-text-subtle">{dateLabel}</span>
              ) : null}
              <Button
                variant="text"
                className="ml-auto min-h-10 px-1.5 text-primary"
                loading={isSaving}
                loadingLabel="저장 중"
                onClick={onCommit}
              >
                완료
              </Button>
            </div>
            <div
              ref={bodyRef}
              className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 pb-4"
            >
              {body}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
