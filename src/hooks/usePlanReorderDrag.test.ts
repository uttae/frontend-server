// @vitest-environment jsdom
import { act, type PointerEvent as ReactPointerEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { hookHarness } from "@/test/hook-harness";

import { moveItemId, planReorderRowOffset, usePlanReorderDrag } from "./usePlanReorderDrag";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const ROW_HEIGHT = 100;
const ROW_GAP = 8;

function box(top: number, height: number) {
  const el = document.createElement("div");
  el.getBoundingClientRect = () =>
    ({
      top,
      bottom: top + height,
      height,
      left: 0,
      right: 300,
      width: 300,
      x: 0,
      y: top,
      toJSON: () => ({}),
    }) as DOMRect;
  return el;
}

function pointer(type: string, clientY: number) {
  return Object.assign(new Event(type, { cancelable: true }), { pointerId: 1, clientY });
}

function setup(itemIds: number[], enabled = true) {
  const onReorder = vi.fn<(ids: number[]) => void>();
  const scrollRef = { current: box(0, 2000) };
  const hook = hookHarness(() => usePlanReorderDrag({ itemIds, enabled, rowGapPx: ROW_GAP, scrollRef, onReorder }));
  const register = () =>
    itemIds.forEach((id, index) => hook.current.registerRow(id, box(index * ROW_HEIGHT, ROW_HEIGHT)));
  const start = (itemId: number, clientY: number) =>
    act(async () =>
      hook.current.startDrag(itemId, {
        pointerId: 1,
        clientY,
        preventDefault: () => {},
      } as unknown as ReactPointerEvent<HTMLElement>),
    );
  const move = (clientY: number) =>
    act(async () => {
      window.dispatchEvent(pointer("pointermove", clientY));
    });
  const up = (clientY: number) =>
    act(async () => {
      window.dispatchEvent(pointer("pointerup", clientY));
    });
  return { hook, onReorder, register, start, move, up };
}

describe("usePlanReorderDrag", () => {
  it("끄는 동안 끄는 행은 포인터를 따라가고 사이 행은 비켜선다", async () => {
    const { hook, register, start, move, up } = setup([1, 2, 3]);
    try {
      await hook.render(undefined);
      register();
      await start(1, 50);
      await move(300);

      expect(hook.current.draggingItemId).toBe(1);
      expect(hook.current.rowStyle(1)?.transform).toBe("translateY(250px)");
      expect(hook.current.rowStyle(2)?.transform).toBe(`translateY(-${ROW_HEIGHT + ROW_GAP}px)`);
      expect(hook.current.rowStyle(3)?.transform).toBe(`translateY(-${ROW_HEIGHT + ROW_GAP}px)`);
      await up(300);
    } finally {
      await hook.unmount();
    }
  });

  it("놓으면 바뀐 순서를 한 번 넘기고 끄는 모양을 푼다", async () => {
    const { hook, onReorder, register, start, move, up } = setup([1, 2, 3]);
    try {
      await hook.render(undefined);
      register();
      await start(1, 50);
      await move(300);
      await up(300);

      expect(onReorder).toHaveBeenCalledExactlyOnceWith([2, 3, 1]);
      expect(hook.current.rowStyle(1)).toBeUndefined();
      expect(hook.current.draggingItemId).toBeNull();
    } finally {
      await hook.unmount();
    }
  });

  it("제자리에 놓으면 순서를 넘기지 않는다", async () => {
    const { hook, onReorder, register, start, move, up } = setup([1, 2]);
    try {
      await hook.render(undefined);
      register();
      await start(1, 50);
      await move(60);
      await up(60);

      expect(onReorder).not.toHaveBeenCalled();
    } finally {
      await hook.unmount();
    }
  });

  it("꺼져 있으면 끌기를 시작하지 않는다", async () => {
    const { hook, register, start } = setup([1, 2], false);
    try {
      await hook.render(undefined);
      register();
      await start(1, 50);

      expect(hook.current.draggingItemId).toBeNull();
    } finally {
      await hook.unmount();
    }
  });
});

describe("planReorderRowOffset", () => {
  it("뒤로 옮기면 사이 행을 위로 당긴다", () => {
    expect(planReorderRowOffset({ sourceIndex: 1, targetIndex: 3, index: 2, shift: 72 })).toBe(-72);
    expect(planReorderRowOffset({ sourceIndex: 1, targetIndex: 3, index: 0, shift: 72 })).toBe(0);
  });

  it("앞으로 옮기면 사이 행을 아래로 민다", () => {
    expect(planReorderRowOffset({ sourceIndex: 3, targetIndex: 1, index: 2, shift: 72 })).toBe(72);
  });
});

describe("moveItemId", () => {
  it("한 id를 새 자리로 옮긴다", () => {
    expect(moveItemId([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(moveItemId([1, 2, 3], 2, 0)).toEqual([3, 1, 2]);
  });
});
