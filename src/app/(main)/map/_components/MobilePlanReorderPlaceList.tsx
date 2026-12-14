import { useRef, type ReactNode } from "react";

import { MenuHamburgerIcon } from "@/assets/icons";
import { useSchedulePlanPlaces } from "@/hooks/useRooms";
import { usePlanReorderDrag } from "@/hooks/usePlanReorderDrag";
import { planCopy } from "@/lib/plan/planCopy";
import { placesInDraftOrder, usePlanReorderDraftStore } from "@/stores/plan-reorder-draft-store";

import { PlanLoadingSkeleton } from "@/app/(main)/plan/_components/PlanLoadingSkeleton";
import { MobilePlanPlaceCard } from "@/app/(main)/plan/_components/mobile/MobilePlanPlaceCard";

const CARD_GAP_PX = 16;
const ignoreEdit = () => {};

export function MobilePlanReorderPlaceList({
  roomId,
  scheduleId,
  badgeColor,
  isSaving,
  onShowOnMap,
}: Readonly<{
  roomId: string;
  scheduleId: number;
  badgeColor: string;
  isSaving: boolean;
  onShowOnMap: (itemId: number) => void;
}>) {
  const bodyRef = useRef<HTMLDivElement>(null);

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

  return (
    <div ref={bodyRef} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 pb-4">
      {body}
    </div>
  );
}
