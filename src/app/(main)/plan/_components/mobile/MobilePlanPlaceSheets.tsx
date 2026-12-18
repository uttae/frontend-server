"use client";

import { toast } from "sonner";

import { ConfirmDialog } from "@/components/settings/ConfirmDialog";
import { useDeleteScheduleItem } from "@/hooks/useRooms";
import { bucketItemCount } from "@/lib/analytics/context";
import { AnalyticsEvents, trackAnalyticsEvent } from "@/lib/analytics/track";
import { resolveInsertIndex, type InsertAnchor } from "@/lib/plan/insertPosition";
import type { PlanPlace } from "@/lib/plan/types";

import { AddFromBookmarkModal } from "../itinerary/AddFromBookmarkModal";
import { MobileMemoSheet } from "./MobileMemoSheet";
import { MobileTimeSheet } from "./MobileTimeSheet";

export type MobilePlanPlaceSheet =
  { kind: "memo" | "time" | "delete"; place: PlanPlace } | { kind: "bookmark"; anchor: InsertAnchor | null };

export function MobilePlanPlaceSheets({
  roomId,
  scheduleId,
  places,
  monthDayLabel,
  sheet,
  onChangeSheet,
  onPlaceAdded,
}: Readonly<{
  roomId: string;
  scheduleId: number;
  places: PlanPlace[];
  monthDayLabel?: string;
  sheet: MobilePlanPlaceSheet | null;
  onChangeSheet: (sheet: MobilePlanPlaceSheet | null) => void;
  onPlaceAdded: (itemId: number) => void;
}>) {
  const { mutateAsync: removeItem, isPending: isRemoving } = useDeleteScheduleItem();
  const close = () => onChangeSheet(null);

  if (!sheet) return null;

  if (sheet.kind === "bookmark") {
    return (
      <AddFromBookmarkModal
        roomId={roomId}
        scheduleId={scheduleId}
        places={places}
        insertIndex={resolveInsertIndex(places, sheet.anchor)}
        onAdded={(item) => onPlaceAdded(item.itemId)}
        onClose={close}
      />
    );
  }

  const place = places.find((p) => typeof p.itemId === "number" && p.itemId === sheet.place.itemId) ?? sheet.place;
  const itemId = typeof place.itemId === "number" ? place.itemId : null;

  async function handleDelete() {
    if (itemId === null) return;
    try {
      await removeItem({ roomId, scheduleId, itemId });
      trackAnalyticsEvent(AnalyticsEvents.removeFromItinerary, {
        room_id: roomId,
        item_count_bucket: bucketItemCount(places.length - 1),
      });
      toast.success("일정에서 삭제했어요.");
      close();
    } catch {
      toast.error("삭제하지 못했어요.");
    }
  }

  if (sheet.kind === "memo" && itemId !== null) {
    return (
      <MobileMemoSheet
        roomId={roomId}
        scheduleId={scheduleId}
        itemId={itemId}
        placeName={place.title}
        memo={place.memo ?? ""}
        onClose={close}
      />
    );
  }

  if (sheet.kind === "time" && itemId !== null) {
    return (
      <MobileTimeSheet
        roomId={roomId}
        scheduleId={scheduleId}
        itemId={itemId}
        placeName={place.title}
        dateLabel={monthDayLabel}
        startTime={place.startTime}
        endTime={place.endTime}
        onClose={close}
      />
    );
  }

  if (sheet.kind === "delete") {
    return (
      <ConfirmDialog
        destructive
        title="일정에서 이 장소를 삭제할까요?"
        description="이 장소와 연결된 모든 비용도 함께 삭제돼요."
        confirmLabel="삭제"
        isPending={isRemoving}
        onConfirm={() => void handleDelete()}
        onCancel={close}
      />
    );
  }

  return null;
}
