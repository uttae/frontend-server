// @vitest-environment jsdom
import { act } from "react";
import { QueryClient, QueryClientProvider, QueryObserver } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import type { RoomScheduleItem } from "@/lib/api/rooms/schedule-items";
import { PLAN_PLACE_PREVIEW_ERROR_TITLE } from "@/lib/plan/schedule-bulk-hydration";
import { schedulePlanPlacesQueryOptions } from "@/lib/plan/scheduleItemPlaces";
import type { PlanPlace } from "@/lib/plan/types";
import { roomSchedulesQueryKey, scheduleItemsQueryKey } from "@/lib/query-keys";
import { placePreviewQueryKey } from "@/lib/places/place-queries";
import { hydrateRoomSchedulesFromServer } from "@/lib/rooms";
import type { RoomScheduleWithItems } from "@/lib/api/rooms/schedules";
import { dispatchRoomScheduleEvent } from "@/lib/stomp/schedules-dispatch";
import { hookHarness } from "@/test/hook-harness";

import { useDeleteScheduleItem, useSaveScheduleItemOrder, useUpdateScheduleItemTravelMode } from "./useRooms";

const api = vi.hoisted(() => ({
  deleteScheduleItem: vi.fn(),
  saveScheduleItemOrder: vi.fn(),
  updateScheduleItemTravelMode: vi.fn(),
  getScheduleItems: vi.fn(),
  getRoomSchedules: vi.fn(),
  requestPlacePreview: vi.fn(),
}));
vi.mock("@/lib/api/places", async (original) => ({
  ...(await original<object>()),
  requestPlacePreview: api.requestPlacePreview,
}));
vi.mock("@/lib/client-env", () => ({
  clientEnv: { NEXT_PUBLIC_API_BASE_URL: "https://api.example.test" },
}));
vi.mock("@/lib/api/rooms/schedule-items", async (original) => ({
  ...(await original<object>()),
  deleteScheduleItem: api.deleteScheduleItem,
  saveScheduleItemOrder: api.saveScheduleItemOrder,
  updateScheduleItemTravelMode: api.updateScheduleItemTravelMode,
  getScheduleItems: api.getScheduleItems,
}));
vi.mock("@/lib/api/rooms/schedules", async (original) => ({
  ...(await original<object>()),
  getRoomSchedules: api.getRoomSchedules,
}));
vi.mock("@/lib/api/rooms", async (original) => ({
  ...(await original<object>()),
  getRoomDetail: vi.fn().mockRejectedValue(new Error("room detail unavailable")),
}));
vi.mock("@/lib/analytics/track", async (original) => ({
  ...(await original<object>()),
  trackAnalyticsEvent: vi.fn(),
}));
vi.mock("@/contexts/StompContext", () => ({
  useStompContext: () => ({ connected: true }),
}));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const place = (itemId: number): PlanPlace => ({
  id: `item-${itemId}`,
  itemId,
  googlePlaceId: `g${itemId}`,
  title: `장소 ${itemId}`,
});
const items = (...itemIds: number[]): RoomScheduleItem[] =>
  itemIds.map((itemId, orderIndex) => ({
    itemId,
    scheduleId: 10,
    googlePlaceId: `g${itemId}`,
    startTime: null,
    endTime: null,
    orderIndex,
    travelMode: "DRIVING",
    createdAt: "",
  }));

it("refetches the day after the user's own delete so an older in-flight refetch cannot bring the place back", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const key = scheduleItemsQueryKey("room-1", 10);
  client.setQueryData(key, [place(100), place(101)]);
  const unwatch = new QueryObserver(client, schedulePlanPlacesQueryOptions(client, "room-1", 10)).subscribe(() => {});
  let resolveBeforeDelete!: (rows: RoomScheduleItem[]) => void;
  api.getScheduleItems
    .mockReturnValueOnce(
      new Promise<RoomScheduleItem[]>((resolve) => {
        resolveBeforeDelete = resolve;
      }),
    )
    .mockResolvedValueOnce(items(100));
  api.deleteScheduleItem.mockResolvedValue(undefined);
  const hook = hookHarness(
    () => useDeleteScheduleItem(),
    (child) => <QueryClientProvider client={client}>{child}</QueryClientProvider>,
  );
  try {
    await hook.render(undefined);
    void client.invalidateQueries({ queryKey: key, exact: true });
    await act(async () => {
      await hook.current.mutateAsync({ roomId: "room-1", scheduleId: 10, itemId: 101 });
    });
    resolveBeforeDelete(items(100, 101));
    await hook.flush();

    expect(api.getScheduleItems).toHaveBeenCalledTimes(2);
    expect(client.getQueryData<PlanPlace[]>(key)?.map((p) => p.itemId)).toEqual([100]);
  } finally {
    unwatch();
    await hook.unmount();
    client.clear();
  }
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function newClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

it.each(["GET last", "PATCH last", "later mode edit", "back to original mode"] as const)(
  "keeps the saved mode and concurrent server edits (%s)",
  async (order) => {
    const client = newClient();
    const key = scheduleItemsQueryKey("room-1", 10);
    client.setQueryData(key, [{ ...place(101), travelMode: "WALKING" }]);
    const unwatch = new QueryObserver(client, schedulePlanPlacesQueryOptions(client, "room-1", 10)).subscribe(() => {});
    const patch = deferred<RoomScheduleItem>();
    api.updateScheduleItemTravelMode.mockReturnValueOnce(patch.promise);
    const saved = items(101)[0];
    const remoteMode = order === "later mode edit" || order === "back to original mode";
    const travelMode = order === "back to original mode" ? "WALKING" : "TRANSIT";
    const latest = { ...saved, startTime: "11:30", travelMode: remoteMode ? travelMode : "DRIVING" };
    const day = deferred<RoomScheduleItem[]>();
    api.getScheduleItems.mockReset().mockReturnValueOnce(day.promise).mockResolvedValue([latest]);
    const hook = hookHarness(
      () => useUpdateScheduleItemTravelMode("room-1", 10, 101),
      (child) => <QueryClientProvider client={client}>{child}</QueryClientProvider>,
    );
    try {
      await hook.render(undefined);
      let saving!: Promise<RoomScheduleItem>;
      await act(async () => {
        saving = hook.current.mutateAsync("DRIVING");
      });
      await dispatchRoomScheduleEvent(client, {
        type: remoteMode ? "SCHEDULE_ITEM_TRAVEL_MODE_UPDATED" : "SCHEDULE_ITEM_UPDATED",
        roomId: "room-1",
        scheduleId: 10,
        itemId: 101,
        actorUserId: 2,
        scheduleIds: null,
        affectedRouteItemIds: [],
      });
      await vi.waitFor(() => expect(api.getScheduleItems).toHaveBeenCalledTimes(1));
      if (order !== "GET last") {
        day.resolve([latest]);
        await vi.waitFor(() => expect(client.getQueryData<PlanPlace[]>(key)?.[0].startTime).toBe("11:30"));
      }
      await act(async () => {
        patch.resolve(saved);
        await saving;
      });
      if (order === "GET last") {
        day.resolve([{ ...latest, travelMode: "WALKING" }]);
        await hook.flush();
      }
      expect(client.getQueryData<PlanPlace[]>(key)?.[0]).toMatchObject({
        travelMode: latest.travelMode,
        startTime: "11:30",
      });
      expect(api.getScheduleItems).toHaveBeenCalledTimes(order === "PATCH last" ? 1 : 2);
    } finally {
      unwatch();
      await hook.unmount();
      client.clear();
    }
  },
);

it("preserves an inactive day's remote invalidation across a mode save until the day reopens", async () => {
  const client = newClient();
  const key = scheduleItemsQueryKey("room-1", 10);
  client.setQueryData(
    key,
    [101, 103].map((id) => ({ ...place(id), travelMode: "WALKING" })),
  );
  const watch = () =>
    new QueryObserver(client, schedulePlanPlacesQueryOptions(client, "room-1", 10)).subscribe(() => {});
  let unwatch = watch();
  const patch = deferred<RoomScheduleItem>();
  api.updateScheduleItemTravelMode.mockReturnValueOnce(patch.promise);
  const [savedA, initialB] = items(101, 103);
  api.getScheduleItems
    .mockReset()
    .mockResolvedValue([savedA, { ...initialB, travelMode: "WALKING", startTime: "11:30" }]);
  const hook = hookHarness(
    () => useUpdateScheduleItemTravelMode("room-1", 10, 101),
    (child) => <QueryClientProvider client={client}>{child}</QueryClientProvider>,
  );
  try {
    await hook.render(undefined);
    let saving!: Promise<RoomScheduleItem>;
    await act(async () => {
      saving = hook.current.mutateAsync("DRIVING");
    });
    unwatch();
    await dispatchRoomScheduleEvent(client, {
      type: "SCHEDULE_ITEM_UPDATED",
      roomId: "room-1",
      scheduleId: 10,
      itemId: 103,
      actorUserId: 2,
      scheduleIds: null,
      affectedRouteItemIds: [],
    });
    await vi.waitFor(() => expect(client.getQueryState(key)?.isInvalidated).toBe(true));
    await act(async () => {
      patch.resolve(savedA);
      await saving;
    });
    expect(client.getQueryData<PlanPlace[]>(key)?.[0].travelMode).toBe("DRIVING");
    expect(api.getScheduleItems).not.toHaveBeenCalled();
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    unwatch = watch();
    await vi.waitFor(() => expect(client.getQueryData<PlanPlace[]>(key)?.[1].startTime).toBe("11:30"));
    expect(client.getQueryData<PlanPlace[]>(key)?.[0].travelMode).toBe("DRIVING");
    expect(api.getScheduleItems).toHaveBeenCalledTimes(1);
  } finally {
    unwatch();
    await hook.unmount();
    client.clear();
  }
});

it.each([
  { active: true, evicted: false, roomLast: true },
  { active: true, evicted: false, roomLast: true, recoverPreview: true },
  { active: false, evicted: false, roomLast: true },
  { active: false, evicted: false, roomLast: true, recoverPreview: true },
  { active: false, evicted: true, roomLast: true },
  { active: true, evicted: false, roomLast: false },
])(
  "reconciles room resync with a mode save (day active: $active, evicted: $evicted, room arrives last: $roomLast, delayed preview: $recoverPreview)",
  async ({ active, evicted, roomLast, recoverPreview }) => {
    const client = newClient();
    const roomId = "room-1";
    const key = scheduleItemsQueryKey(roomId, 10);
    const roomKey = roomSchedulesQueryKey(roomId);
    const schedule = { scheduleId: 10, roomId, dayNumber: 1, date: "2026-11-23", createdAt: "" };
    client.setQueryData(roomKey, [schedule]);
    client.setQueryData(
      key,
      [101, 103].map((id) => ({ ...place(id), travelMode: "WALKING" })),
    );
    const watchDay = () =>
      new QueryObserver(client, schedulePlanPlacesQueryOptions(client, roomId, 10)).subscribe(() => {});
    let unwatchDay = watchDay();
    const unwatchRoom = new QueryObserver(client, {
      queryKey: roomKey,
      staleTime: Infinity,
      queryFn: ({ signal }) => hydrateRoomSchedulesFromServer(client, roomId, signal),
    }).subscribe(() => {});
    const roomRead = deferred<RoomScheduleWithItems[]>();
    const patch = deferred<RoomScheduleItem>();
    const [savedA, originalB] = items(101, 103);
    const changedB = { ...originalB, travelMode: "WALKING", startTime: "11:30" };
    const walkingA = { ...savedA, travelMode: "WALKING" };
    const roomSnapshot = [{ ...schedule, items: [walkingA, changedB] }];
    const finalA = roomLast ? savedA : walkingA;
    const recovered = { googlePlaceId: changedB.googlePlaceId, name: "복구된 장소", formattedAddress: "서울" };
    const preview = deferred<typeof recovered>();
    if (recoverPreview) {
      client.setQueryData<PlanPlace[]>(key, (places) =>
        places?.map((p) => (p.itemId === changedB.itemId ? { ...p, title: PLAN_PLACE_PREVIEW_ERROR_TITLE } : p)),
      );
      api.requestPlacePreview.mockReset().mockReturnValueOnce(preview.promise);
    }
    for (const place of recoverPreview ? [savedA] : [savedA, changedB]) {
      client.setQueryData(placePreviewQueryKey(place.googlePlaceId), { name: place.googlePlaceId });
    }
    api.getRoomSchedules
      .mockReset()
      .mockReturnValueOnce(roomRead.promise)
      .mockResolvedValueOnce([{ ...schedule, items: [savedA, changedB] }]);
    api.getScheduleItems.mockReset().mockResolvedValue([finalA, changedB]);
    api.updateScheduleItemTravelMode.mockReturnValueOnce(patch.promise);
    const hook = hookHarness(
      () => useUpdateScheduleItemTravelMode(roomId, 10, 101),
      (child) => <QueryClientProvider client={client}>{child}</QueryClientProvider>,
    );
    try {
      await hook.render(undefined);
      let saving!: Promise<RoomScheduleItem>;
      await act(async () => {
        saving = hook.current.mutateAsync("DRIVING");
      });
      if (!active) unwatchDay();
      if (evicted) client.removeQueries({ queryKey: key, exact: true });
      const resync = dispatchRoomScheduleEvent(client, {
        type: "ROOM_SCHEDULES_RESYNCED",
        roomId,
        actorUserId: 2,
        scheduleId: null,
        itemId: null,
        scheduleIds: null,
        affectedRouteItemIds: [],
      });
      await vi.waitFor(() => expect(api.getRoomSchedules).toHaveBeenCalledTimes(1));
      expect(client.isFetching({ queryKey: key, exact: true })).toBe(0);
      if (!roomLast) {
        roomRead.resolve(roomSnapshot);
        await resync;
      }
      await act(async () => {
        patch.resolve(savedA);
        if (recoverPreview) {
          await vi.waitFor(() =>
            expect(api.requestPlacePreview).toHaveBeenCalledExactlyOnceWith(changedB.googlePlaceId),
          );
          preview.resolve(recovered);
        }
        await saving;
      });
      if (roomLast) {
        expect(client.getQueryData<PlanPlace[]>(key)?.[0].travelMode).toBe("DRIVING");
        roomRead.resolve(roomSnapshot);
        await resync;
        await hook.flush();
        expect(api.getRoomSchedules.mock.calls[0][1].signal.aborted).toBe(true);
      }
      expect(api.getRoomSchedules).toHaveBeenCalledTimes(roomLast ? 2 : 1);
      expect(client.getQueryData<RoomScheduleWithItems[]>(roomKey)?.[0].items).toEqual([finalA, changedB]);
      if (!active) unwatchDay = watchDay();
      expect(client.getQueryData<PlanPlace[]>(key)).toMatchObject([
        { itemId: 101, travelMode: finalA.travelMode },
        { itemId: 103, startTime: "11:30" },
      ]);
      if (recoverPreview) expect(client.getQueryData<PlanPlace[]>(key)?.[1].title).toBe(recovered.name);
      expect(api.getScheduleItems).toHaveBeenCalledTimes(roomLast ? 0 : 1);
    } finally {
      unwatchDay();
      unwatchRoom();
      await hook.unmount();
      client.clear();
    }
  },
);

describe("useSaveScheduleItemOrder", () => {
  function renderSave(client: QueryClient) {
    return hookHarness(
      () => useSaveScheduleItemOrder(),
      (child) => <QueryClientProvider client={client}>{child}</QueryClientProvider>,
    );
  }

  it("writes the saved order into the day cache without refetching", async () => {
    const client = newClient();
    const key = scheduleItemsQueryKey("room-1", 10);
    client.setQueryData(key, [place(100), place(101), place(102)]);
    api.saveScheduleItemOrder.mockResolvedValueOnce(items(102, 100, 101));
    api.getScheduleItems.mockReset();
    const hook = renderSave(client);
    try {
      await hook.render(undefined);
      await act(async () => {
        await hook.current.mutateAsync({ roomId: "room-1", scheduleId: 10, itemIds: [102, 100, 101] });
      });
      expect(api.saveScheduleItemOrder).toHaveBeenCalledExactlyOnceWith("room-1", 10, { itemIds: [102, 100, 101] });
      expect(client.getQueryData<PlanPlace[]>(key)?.map((p) => p.itemId)).toEqual([102, 100, 101]);
      expect(api.getScheduleItems).not.toHaveBeenCalled();
    } finally {
      await hook.unmount();
      client.clear();
    }
  });

  it("refetches the day when the merged response does not match the cached places", async () => {
    const client = newClient();
    const key = scheduleItemsQueryKey("room-1", 10);
    client.setQueryData(key, [place(100), place(101)]);
    const unwatch = new QueryObserver(client, schedulePlanPlacesQueryOptions(client, "room-1", 10)).subscribe(() => {});
    api.saveScheduleItemOrder.mockResolvedValueOnce(items(101, 100, 103));
    api.getScheduleItems.mockReset().mockResolvedValue(items(101, 100, 103));
    const hook = renderSave(client);
    try {
      await hook.render(undefined);
      await act(async () => {
        await hook.current.mutateAsync({ roomId: "room-1", scheduleId: 10, itemIds: [101, 100] });
      });
      expect(api.getScheduleItems).toHaveBeenCalledTimes(1);
    } finally {
      unwatch();
      await hook.unmount();
      client.clear();
    }
  });

  it("keeps the day cache and does not refetch when the save fails", async () => {
    const client = newClient();
    const key = scheduleItemsQueryKey("room-1", 10);
    client.setQueryData(key, [place(100), place(101)]);
    api.getScheduleItems.mockReset();
    api.saveScheduleItemOrder.mockRejectedValueOnce(new Error("일정 순서 저장 실패: 409"));
    const hook = renderSave(client);
    try {
      await hook.render(undefined);
      await act(async () => {
        await hook.current.mutateAsync({ roomId: "room-1", scheduleId: 10, itemIds: [101, 100] }).catch(() => {});
      });
      expect(client.getQueryData<PlanPlace[]>(key)?.map((p) => p.itemId)).toEqual([100, 101]);
      expect(api.getScheduleItems).not.toHaveBeenCalled();
    } finally {
      await hook.unmount();
      client.clear();
    }
  });
});
