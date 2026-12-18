// @vitest-environment jsdom
import { act } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PlanPlace } from "@/lib/plan/types";
import { usePlanReorderDraftStore } from "@/stores/plan-reorder-draft-store";
import { hookHarness } from "@/test/hook-harness";

import { usePlanReorder } from "./usePlanReorder";

const save = vi.hoisted(() => ({ order: vi.fn() }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/hooks/useRooms", async () => {
  const { useMutation } = await import("@tanstack/react-query");
  return {
    useSchedulePlanPlaces: () => ({ data: [place(100), place(101)] }),
    useRoomMembers: () => ({ data: undefined }),
    useSaveScheduleItemOrder: () =>
      useMutation({
        mutationFn: (vars: { roomId: string; scheduleId: number; itemIds: number[] }) => save.order(vars),
      }),
  };
});
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function place(itemId: number): PlanPlace {
  return { id: `item-${itemId}`, itemId, googlePlaceId: `g${itemId}`, title: `장소 ${itemId}` };
}

describe("usePlanReorder commit", () => {
  let client: QueryClient;
  let settle: { resolve: () => void; reject: (error: Error) => void };
  const onEditingScheduleChange = vi.fn();

  beforeEach(() => {
    client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    save.order.mockReturnValueOnce(
      new Promise<void>((resolve, reject) => {
        settle = { resolve, reject };
      }),
    );
    save.order.mockClear();
    toast.success.mockClear();
    toast.error.mockClear();
    onEditingScheduleChange.mockClear();
    usePlanReorderDraftStore.getState().setDraft("room-1", { scheduleId: 10, itemIds: [101, 100] });
  });

  afterEach(() => {
    client.clear();
    usePlanReorderDraftStore.getState().clearDraft("room-1");
  });

  async function startSave() {
    const hook = hookHarness(
      () => usePlanReorder({ roomId: "room-1", editingScheduleId: 10, onEditingScheduleChange }),
      (child) => <QueryClientProvider client={client}>{child}</QueryClientProvider>,
    );
    await hook.render(undefined);
    let committed!: Promise<void>;
    await act(async () => {
      committed = hook.current.commit();
    });
    expect(save.order).toHaveBeenLastCalledWith({ roomId: "room-1", scheduleId: 10, itemIds: [101, 100] });
    return { hook, committed };
  }

  it("ends edit mode and shows one saved toast while the screen stays", async () => {
    const { hook, committed } = await startSave();
    settle.resolve();
    await act(() => committed);

    expect(toast.success).toHaveBeenCalledExactlyOnceWith("변경사항이 저장되었습니다.");
    expect(toast.error).not.toHaveBeenCalled();
    expect(onEditingScheduleChange).toHaveBeenCalledExactlyOnceWith(null);
    expect(usePlanReorderDraftStore.getState().draftByRoomId["room-1"]).toBeUndefined();
    await hook.unmount();
  });

  it("keeps edit mode and shows one failure toast while the screen stays", async () => {
    const { hook, committed } = await startSave();
    settle.reject(new Error("일정 순서 저장 실패: 500"));
    await act(() => committed);

    expect(toast.error).toHaveBeenCalledExactlyOnceWith("순서를 저장하지 못했어요. 다시 시도해 주세요.");
    expect(toast.success).not.toHaveBeenCalled();
    expect(onEditingScheduleChange).not.toHaveBeenCalled();
    expect(usePlanReorderDraftStore.getState().draftByRoomId["room-1"]).toEqual({ scheduleId: 10, itemIds: [101, 100] });
    await hook.unmount();
  });

  it("shows one saved toast and leaves the route alone after the screen has unmounted", async () => {
    const { hook, committed } = await startSave();
    await hook.unmount();
    settle.resolve();
    await committed;

    expect(toast.success).toHaveBeenCalledExactlyOnceWith("변경사항이 저장되었습니다.");
    expect(toast.error).not.toHaveBeenCalled();
    expect(onEditingScheduleChange).not.toHaveBeenCalled();
  });

  it("shows one failure toast after the screen has unmounted", async () => {
    const { hook, committed } = await startSave();
    await hook.unmount();
    settle.reject(new Error("일정 순서 저장 실패: 500"));
    await committed;

    expect(toast.error).toHaveBeenCalledExactlyOnceWith("순서를 저장하지 못했어요. 다시 시도해 주세요.");
    expect(toast.success).not.toHaveBeenCalled();
    expect(onEditingScheduleChange).not.toHaveBeenCalled();
  });
});
