"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { toast } from "sonner";

import { useSaveScheduleItemOrder, useSchedulePlanPlaces } from "@/hooks/useRooms";
import type { PlanPlace } from "@/lib/plan/types";
import { scheduleItemsQueryKey } from "@/lib/query-keys";
import { usePlanReorderDraftStore } from "@/stores/plan-reorder-draft-store";

function itemIdsOf(places: PlanPlace[] | undefined): number[] {
  return (places ?? []).flatMap((place) => (typeof place.itemId === "number" ? [place.itemId] : []));
}

function sameOrder(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((itemId, index) => itemId === b[index]);
}

export function usePlanReorder({
  roomId,
  editingScheduleId,
  onEditingScheduleChange,
}: {
  roomId: string;
  editingScheduleId: number | null;
  onEditingScheduleChange: (scheduleId: number | null) => void;
}) {
  const queryClient = useQueryClient();
  const draft = usePlanReorderDraftStore((s) => s.draftByRoomId[roomId]);
  const setDraft = usePlanReorderDraftStore((s) => s.setDraft);
  const clearDraft = usePlanReorderDraftStore((s) => s.clearDraft);
  const { data: serverPlaces } = useSchedulePlanPlaces(roomId, editingScheduleId);
  const { mutate: saveOrder, isPending: isSaving } = useSaveScheduleItemOrder();

  const editingItemIds = draft?.scheduleId === editingScheduleId ? draft.itemIds : null;
  const hasChanges = editingItemIds !== null && !sameOrder(editingItemIds, itemIdsOf(serverPlaces));

  useEffect(() => () => clearDraft(roomId), [clearDraft, roomId]);

  const snapshot = useCallback(
    (scheduleId: number) => {
      const places = queryClient.getQueryData<PlanPlace[]>(scheduleItemsQueryKey(roomId, scheduleId));
      setDraft(roomId, { scheduleId, itemIds: places ? itemIdsOf(places) : null });
    },
    [queryClient, roomId, setDraft],
  );

  const start = useCallback(
    (scheduleId: number) => {
      snapshot(scheduleId);
      onEditingScheduleChange(scheduleId);
    },
    [onEditingScheduleChange, snapshot],
  );

  const cancel = useCallback(() => {
    clearDraft(roomId);
    onEditingScheduleChange(null);
  }, [clearDraft, onEditingScheduleChange, roomId]);

  const commit = () => {
    if (editingScheduleId === null || isSaving) return;
    if (editingItemIds === null || !hasChanges) {
      cancel();
      return;
    }
    saveOrder(
      { roomId, scheduleId: editingScheduleId, itemIds: editingItemIds },
      {
        onSuccess: () => {
          clearDraft(roomId);
          onEditingScheduleChange(null);
          toast.success("변경사항이 저장되었습니다.");
        },
        onError: () => toast.error("순서를 저장하지 못했어요. 다시 시도해 주세요."),
      },
    );
  };

  return { isSaving, hasChanges, start, cancel, commit };
}
