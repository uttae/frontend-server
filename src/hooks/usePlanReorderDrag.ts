"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";

const AUTO_SCROLL_EDGE_PX = 72;
const AUTO_SCROLL_MAX_SPEED_PX = 14;

type RowSnapshot = { itemId: number; center: number; height: number };

type ActiveDrag = {
  pointerId: number;
  sourceIndex: number;
  rows: RowSnapshot[];
  startContentY: number;
  lastClientY: number;
  dy: number;
  targetIndex: number;
};

export function planReorderRowOffset({
  sourceIndex,
  targetIndex,
  index,
  shift,
}: {
  sourceIndex: number;
  targetIndex: number;
  index: number;
  shift: number;
}): number {
  if (sourceIndex < targetIndex && index > sourceIndex && index <= targetIndex) return -shift;
  if (sourceIndex > targetIndex && index >= targetIndex && index < sourceIndex) return shift;
  return 0;
}

export function moveItemId(itemIds: readonly number[], fromIndex: number, toIndex: number): number[] {
  const next = [...itemIds];
  const [moved] = next.splice(fromIndex, 1);
  if (moved === undefined) return next;
  next.splice(toIndex, 0, moved);
  return next;
}

function autoScrollSpeed(y: number, top: number, bottom: number): number {
  if (y < top + AUTO_SCROLL_EDGE_PX) {
    return -AUTO_SCROLL_MAX_SPEED_PX * (1 - Math.max(0, y - top) / AUTO_SCROLL_EDGE_PX);
  }
  if (y > bottom - AUTO_SCROLL_EDGE_PX) {
    return AUTO_SCROLL_MAX_SPEED_PX * (1 - Math.max(0, bottom - y) / AUTO_SCROLL_EDGE_PX);
  }
  return 0;
}

export type PlanReorderDrag = {
  draggingItemId: number | null;
  registerRow: (itemId: number, el: HTMLElement | null) => void;
  startDrag: (itemId: number, e: ReactPointerEvent<HTMLElement>) => void;
  rowStyle: (itemId: number) => CSSProperties | undefined;
};

export function usePlanReorderDrag({
  itemIds,
  enabled,
  rowGapPx = 0,
  scrollRef,
  onReorder,
}: {
  itemIds: readonly number[];
  enabled: boolean;
  rowGapPx?: number;
  scrollRef?: RefObject<HTMLElement | null>;
  onReorder: (itemIds: number[]) => void;
}): PlanReorderDrag {
  const rows = useRef(new Map<number, HTMLElement>());
  const activeRef = useRef<ActiveDrag | null>(null);
  const [active, setActive] = useState<ActiveDrag | null>(null);
  const rafRef = useRef<number | null>(null);

  const updateActive = useCallback((next: ActiveDrag | null) => {
    activeRef.current = next;
    setActive(next);
  }, []);

  const registerRow = useCallback((itemId: number, el: HTMLElement | null) => {
    if (el) rows.current.set(itemId, el);
    else rows.current.delete(itemId);
  }, []);

  const toContentY = useCallback(
    (clientY: number) => {
      const scroll = scrollRef?.current;
      if (!scroll) return clientY;
      return clientY - scroll.getBoundingClientRect().top + scroll.scrollTop;
    },
    [scrollRef],
  );

  const updateTarget = useCallback(
    (clientY: number) => {
      const drag = activeRef.current;
      if (!drag) return;
      const dy = toContentY(clientY) - drag.startContentY;
      const sourceRow = drag.rows[drag.sourceIndex];
      if (!sourceRow) return;
      const center = sourceRow.center + dy;
      let targetIndex = 0;
      drag.rows.forEach((row, i) => {
        if (i !== drag.sourceIndex && row.center < center) targetIndex += 1;
      });
      updateActive({ ...drag, lastClientY: clientY, dy, targetIndex });
    },
    [toContentY, updateActive],
  );

  const finishDrag = useCallback(() => {
    const drag = activeRef.current;
    if (!drag) return;
    updateActive(null);
    if (drag.sourceIndex === drag.targetIndex) return;
    onReorder(
      moveItemId(
        drag.rows.map((row) => row.itemId),
        drag.sourceIndex,
        drag.targetIndex,
      ),
    );
  }, [onReorder, updateActive]);

  const startDrag = useCallback(
    (itemId: number, e: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || activeRef.current) return;
      const sourceIndex = itemIds.indexOf(itemId);
      if (sourceIndex < 0) return;
      const snapshot = itemIds.flatMap((id) => {
        const el = rows.current.get(id);
        if (!el) return [];
        const r = el.getBoundingClientRect();
        return [{ itemId: id, center: toContentY(r.top) + r.height / 2, height: r.height }];
      });
      if (snapshot.length !== itemIds.length) return;
      e.preventDefault();
      updateActive({
        pointerId: e.pointerId,
        sourceIndex,
        rows: snapshot,
        startContentY: toContentY(e.clientY),
        lastClientY: e.clientY,
        dy: 0,
        targetIndex: sourceIndex,
      });
    },
    [enabled, itemIds, toContentY, updateActive],
  );

  const dragging = active !== null;
  useEffect(() => {
    if (!dragging) return;
    function onMove(ev: PointerEvent) {
      if (ev.pointerId !== activeRef.current?.pointerId) return;
      ev.preventDefault();
      updateTarget(ev.clientY);
    }
    function onUp(ev: PointerEvent) {
      if (ev.pointerId !== activeRef.current?.pointerId) return;
      finishDrag();
    }
    function tick() {
      const drag = activeRef.current;
      const scroll = scrollRef?.current;
      if (drag && scroll) {
        const rect = scroll.getBoundingClientRect();
        const y = drag.lastClientY;
        const speed = autoScrollSpeed(y, rect.top, rect.bottom);
        if (speed !== 0) {
          const before = scroll.scrollTop;
          scroll.scrollTop += speed;
          if (scroll.scrollTop !== before) updateTarget(y);
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    }
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [dragging, finishDrag, scrollRef, updateTarget]);

  const rowStyle = useCallback(
    (itemId: number): CSSProperties | undefined => {
      if (!active) return undefined;
      const index = active.rows.findIndex((row) => row.itemId === itemId);
      if (index < 0) return undefined;
      if (index === active.sourceIndex) {
        return { transform: `translateY(${active.dy}px)`, position: "relative", zIndex: 20 };
      }
      const shift = (active.rows[active.sourceIndex]?.height ?? 0) + rowGapPx;
      const offset = planReorderRowOffset({
        sourceIndex: active.sourceIndex,
        targetIndex: active.targetIndex,
        index,
        shift,
      });
      return { transform: `translateY(${offset}px)`, transition: "transform 150ms ease-out", position: "relative" };
    },
    [active, rowGapPx],
  );

  const draggingItemId = active ? (active.rows[active.sourceIndex]?.itemId ?? null) : null;
  return useMemo(
    () => ({ draggingItemId, registerRow, startDrag, rowStyle }),
    [draggingItemId, registerRow, rowStyle, startDrag],
  );
}
