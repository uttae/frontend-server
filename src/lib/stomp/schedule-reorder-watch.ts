import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { RoomMemberListResponse } from "@/lib/api/rooms/types";
import { roomMembersQueryKey } from "@/lib/query-keys";
import type { RoomScheduleChangedEvent } from "@/lib/stomp/schedule-events";

const reorderingScheduleIdByRoomId = new Map<string, number>();

export function watchScheduleReorder(roomId: string, scheduleId: number): () => void {
  reorderingScheduleIdByRoomId.set(roomId, scheduleId);
  return () => {
    if (reorderingScheduleIdByRoomId.get(roomId) === scheduleId) reorderingScheduleIdByRoomId.delete(roomId);
  };
}

function changedScheduleIds(event: RoomScheduleChangedEvent): readonly number[] {
  if (event.type === "ROOM_SCHEDULES_RESYNCED") return [];
  if (event.type === "SCHEDULE_ITEM_MOVED") return event.scheduleIds ?? [];
  return event.scheduleId === null ? [] : [event.scheduleId];
}

export function toastRemoteEditDuringReorder(
  queryClient: QueryClient,
  roomId: string,
  event: RoomScheduleChangedEvent,
): void {
  const scheduleId = reorderingScheduleIdByRoomId.get(roomId);
  if (scheduleId === undefined || !changedScheduleIds(event).includes(scheduleId)) return;
  const nickname = queryClient
    .getQueryData<RoomMemberListResponse>(roomMembersQueryKey(roomId))
    ?.members.find((member) => member.userId === event.actorUserId)?.nickname;
  toast.info(nickname ? `${nickname}님이 일정을 수정했습니다.` : "다른 멤버가 일정을 수정했습니다.", {
    id: `plan-reorder-remote-edit:${roomId}`,
  });
}
