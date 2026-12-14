"use client";
import { Spinner } from "@/components/ui/spinner";

import { useCallback, useEffect, useMemo, useState, type RefObject } from "react";
import { PlanLoadingSkeleton } from "../PlanLoadingSkeleton";
import { toast } from "sonner";

import { useCreateScheduleItem, useSchedulePlanPlaces } from "@/hooks/useRooms";
import { AnalyticsEvents, trackAnalyticsEvent } from "@/lib/analytics/track";
import { bucketItemCount } from "@/lib/analytics/context";
import { MenuHamburgerIcon } from "@/assets/icons";
import { usePlanReorderDrag } from "@/hooks/usePlanReorderDrag";
import { usePrefetchScheduleRoutes } from "@/hooks/usePrefetchScheduleRoutes";
import { cn } from "@/lib/utils";
import { placesInDraftOrder, usePlanReorderDraftStore } from "@/stores/plan-reorder-draft-store";
import { useMapCenterStore } from "@/stores/map-center-store";
import { schedulePlacesFingerprint } from "@/lib/plan/planTravelLocalStorage";
import { scheduleIdsToRouteColors, sortedScheduleIdsForRouteColors } from "@/lib/plan/planRouteDayColors";
import { usePlanScheduleRouteVisibilityStore } from "@/stores/plan-schedule-route-visibility-store";

import type { PlanPlace } from "@/lib/plan/types";

import { planCopy } from "@/lib/plan/planCopy";
import { PlanTravelTime } from "../travel-time/PlanTravelTime";
import { AddFromBookmarkModal } from "./AddFromBookmarkModal";
import { PlanAddPlaceControls } from "./PlanAddPlaceControls";
import { PlanPlaceCard } from "./PlanPlaceCard";
import { PlanTravelSegment } from "./PlanTravelSegment";

const EMPTY_PLAN_PLACES: PlanPlace[] = [];

export type PlanItineraryReorder = {
  scrollRef: RefObject<HTMLElement | null>;
  disabled: boolean;
};

export type PlanItineraryProps = {
  roomId: string;
  scheduleId: number;
  reorder?: PlanItineraryReorder;
};

const PLACE_GROUP_GAP_PX = 10;

export function PlanItinerary({ roomId, scheduleId, reorder }: PlanItineraryProps) {
  const mapCenter = useMapCenterStore((s) => s.mapCenter);
  const visibleByScheduleId = usePlanScheduleRouteVisibilityStore((s) => s.visibleByScheduleId);
  const routeColorByScheduleId = useMemo(
    () => scheduleIdsToRouteColors(sortedScheduleIdsForRouteColors(visibleByScheduleId)),
    [visibleByScheduleId],
  );
  const orderBadgeColor = routeColorByScheduleId.get(scheduleId) ?? "#f12d33";

  const {
    data: placesData,
    isLoading,
    isFetching: isFetchingPlaces,
    isError,
  } = useSchedulePlanPlaces(roomId, scheduleId);

  const places = placesData ?? EMPTY_PLAN_PLACES;
  const draft = usePlanReorderDraftStore((s) => s.draftByRoomId[roomId]);
  const setDraft = usePlanReorderDraftStore((s) => s.setDraft);
  const listPlaces = useMemo(() => placesInDraftOrder(places, draft, scheduleId), [draft, places, scheduleId]);
  const listItemIds = useMemo(
    () => listPlaces.flatMap((place) => (typeof place.itemId === "number" ? [place.itemId] : [])),
    [listPlaces],
  );
  const drag = usePlanReorderDrag({
    itemIds: listItemIds,
    enabled: reorder !== undefined && !reorder.disabled,
    rowGapPx: PLACE_GROUP_GAP_PX,
    scrollRef: reorder?.scrollRef,
    onReorder: (itemIds) => setDraft(roomId, { scheduleId, itemIds }),
  });

  const scheduleFingerprint = useMemo(() => schedulePlacesFingerprint(places), [places]);

  const routeQueryEnabled =
    !isLoading && !isFetchingPlaces && !isError && places.length >= 2 && scheduleFingerprint.length > 0;

  const routesBatchSettled = usePrefetchScheduleRoutes(roomId, scheduleId, places, routeQueryEnabled);

  const existingItemIds = useMemo(
    () => new Set(places.map((p) => p.itemId).filter((id): id is number => typeof id === "number")),
    [places],
  );
  const { mutateAsync: createItem, isPending: isAdding } = useCreateScheduleItem();

  const [activeInsertIndex, setActiveInsertIndex] = useState<number | null>(null);
  const [bookmarkModal, setBookmarkModal] = useState<{
    insertIndex?: number;
  } | null>(null);

  useEffect(() => {
    if (activeInsertIndex === null) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Node)) return;
      if (target instanceof Element && target.closest("[data-plan-insert-slot], [data-places-autocomplete-menu]"))
        return;
      setActiveInsertIndex(null);
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [activeInsertIndex]);

  const handlePickPrediction = useCallback(
    async (prediction: google.maps.places.PlacePrediction, insertIndex?: number) => {
      const googlePlaceId = prediction.placeId;
      if (!googlePlaceId) {
        toast.error("장소 식별 정보를 찾을 수 없어요.");
        return;
      }
      const index = insertIndex ?? places.length;
      try {
        await createItem({
          roomId,
          scheduleId,
          googlePlaceId,
          insertIndex: index,
          placesSnapshot: places,
        });
        trackAnalyticsEvent(AnalyticsEvents.addToItinerary, {
          room_id: roomId,
          item_count_bucket: bucketItemCount(places.length + 1),
          interaction_source: "search",
        });
        setActiveInsertIndex(null);
      } catch {
        toast.error("장소를 일정에 추가하지 못했어요.");
      }
    },
    [createItem, places, roomId, scheduleId],
  );

  const addControlsDisabled = isAdding;
  const bottomInsertActive = activeInsertIndex !== null && activeInsertIndex >= places.length;
  const dismissInsert = () => setActiveInsertIndex(null);

  return (
    <div className="flex flex-col gap-2.5">
      {isLoading ? <PlanLoadingSkeleton places /> : null}

      {isError ? (
        <p className="py-4 text-center text-body-m-regular mobile:text-body-s-regular text-primary">
          장소 목록을 불러오지 못했어요.
        </p>
      ) : null}

      {!isLoading && places.length === 0 ? (
        <p className="py-4 text-center text-body-m-regular mobile:text-body-s-regular text-dark-gray">
          {planCopy.placesEmpty}
        </p>
      ) : null}

      {listPlaces.map((place, index) => {
        const insertIndex = index + 1;
        const itemId = place.itemId;
        const next = listPlaces[index + 1];
        const nextItemId = next?.itemId;

        return (
          <div
            key={place.id}
            ref={reorder && typeof itemId === "number" ? (el) => drag.registerRow(itemId, el) : undefined}
            style={typeof itemId === "number" ? drag.rowStyle(itemId) : undefined}
            className={cn("flex flex-col gap-2", reorder && "pr-14")}
          >
            <PlanPlaceCard
              place={place}
              itineraryItemCount={listPlaces.length}
              displayOrderIndex={index + 1}
              orderBadgeColor={orderBadgeColor}
              scheduleTimeEdit={{ roomId, scheduleId }}
              onInsertBelow={() => setActiveInsertIndex(insertIndex)}
              reorderHandle={
                reorder && typeof itemId === "number" ? (
                  <button
                    type="button"
                    aria-label={`${place.title} 순서 옮기기`}
                    disabled={reorder.disabled}
                    onPointerDown={(e) => drag.startDrag(itemId, e)}
                    className="flex size-10 cursor-grab touch-none items-center justify-center rounded-md text-icon-subtle active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <MenuHamburgerIcon size={24} />
                  </button>
                ) : undefined
              }
            />
            {next && typeof itemId === "number" && typeof nextItemId === "number" ? (
              <PlanTravelSegment>
                <PlanTravelTime
                  contentOnly
                  className="w-full"
                  roomId={roomId}
                  scheduleId={scheduleId}
                  segmentSourceItemId={itemId}
                  destinationItemId={nextItemId}
                  scheduleFingerprint={scheduleFingerprint}
                  travelMode={place.travelMode}
                  originGooglePlaceId={place.googlePlaceId}
                  originPlaceName={place.title}
                  destinationGooglePlaceId={next.googlePlaceId}
                  destinationPlaceName={next.title}
                  routeQueryEnabled={
                    placesData !== undefined &&
                    !isFetchingPlaces &&
                    routesBatchSettled &&
                    existingItemIds.has(itemId) &&
                    existingItemIds.has(nextItemId)
                  }
                />
              </PlanTravelSegment>
            ) : null}
            {!reorder && activeInsertIndex === insertIndex && insertIndex < listPlaces.length ? (
              <PlanAddPlaceControls
                coords={mapCenter}
                disabled={addControlsDisabled}
                autoFocus
                onPickPrediction={(p) => void handlePickPrediction(p, insertIndex)}
                onOpenBookmark={() => setBookmarkModal({ insertIndex })}
                onDismiss={dismissInsert}
              />
            ) : null}
          </div>
        );
      })}

      {reorder ? null : (
        <div className="flex flex-col gap-2">
          <PlanAddPlaceControls
            key={bottomInsertActive ? "insert-below-last" : "bottom"}
            coords={mapCenter}
            disabled={addControlsDisabled}
            autoFocus={bottomInsertActive}
            onPickPrediction={(p) => void handlePickPrediction(p)}
            onOpenBookmark={() => setBookmarkModal({})}
            onDismiss={dismissInsert}
          />
          {isAdding ? <Spinner aria-label="장소 추가 중" /> : null}
        </div>
      )}

      {bookmarkModal ? (
        <AddFromBookmarkModal
          roomId={roomId}
          scheduleId={scheduleId}
          places={places}
          insertIndex={bookmarkModal.insertIndex}
          onClose={() => {
            setBookmarkModal(null);
            setActiveInsertIndex(null);
          }}
        />
      ) : null}
    </div>
  );
}
