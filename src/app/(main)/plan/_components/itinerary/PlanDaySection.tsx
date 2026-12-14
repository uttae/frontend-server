"use client";

import { MenuDotHorizontalIcon, PlusIcon, TrashIcon, WriteIcon } from "@/assets/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { usePlanScheduleRouteVisibilityStore } from "@/stores/plan-schedule-route-visibility-store";
import { useState } from "react";
import type { ReactNode, SyntheticEvent } from "react";

export type PlanDaySectionProps = {
  title: string;
  subtitle?: string;
  itineraryScheduleId?: number | null;
  children?: ReactNode;
  onRequestReorder?: () => void;
  onRequestDeleteSchedule?: () => void;
  onRequestInsertScheduleAfter?: () => void;
  isDeleteScheduleDisabled?: boolean;
  isScheduleMenuDisabled?: boolean;
};

const stopPropagation = (event: SyntheticEvent) => event.stopPropagation();
export const menuPointerBoundary = {
  onClick: stopPropagation,
  onMouseDown: stopPropagation,
  onPointerDown: stopPropagation,
  onTouchStart: stopPropagation,
};

export function PlanDaySection({
  title,
  subtitle,
  itineraryScheduleId,
  children,
  onRequestReorder,
  onRequestDeleteSchedule,
  onRequestInsertScheduleAfter,
  isDeleteScheduleDisabled = false,
  isScheduleMenuDisabled = false,
}: PlanDaySectionProps) {
  const trackedSid =
    typeof itineraryScheduleId === "number" && Number.isFinite(itineraryScheduleId) ? itineraryScheduleId : undefined;

  const routeVisible = usePlanScheduleRouteVisibilityStore((s) =>
    trackedSid !== undefined ? (s.visibleByScheduleId[trackedSid] ?? true) : false,
  );
  const setRouteVisible = usePlanScheduleRouteVisibilityStore((s) => s.setRouteVisible);

  const showScheduleMenu =
    onRequestReorder != null || onRequestDeleteSchedule != null || onRequestInsertScheduleAfter != null;

  return (
    <section className="flex flex-col gap-2.5" aria-label={subtitle ? `${title} ${subtitle}` : title}>
      <div className="flex flex-col">
        <div className="flex h-20 items-center gap-2 pl-3">
          <h2 className="shrink-0 text-title-l text-text">{title}</h2>
          {subtitle ? (
            <span className="min-w-0 truncate text-label-l-emphasis text-text-subtle">{subtitle}</span>
          ) : null}
          {showScheduleMenu ? (
            <PlanDayMenu
              className="ml-auto"
              disabled={isScheduleMenuDisabled}
              isDeleteDisabled={isDeleteScheduleDisabled}
              onRequestReorder={onRequestReorder}
              onRequestInsertAfter={onRequestInsertScheduleAfter}
              onRequestDelete={onRequestDeleteSchedule}
            />
          ) : null}
        </div>
        {trackedSid !== undefined ? (
          <div className="flex min-h-5 items-center justify-end">
            <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-label-m-regular text-text-subtle select-none">
              경로 보기
              <Switch
                size="sm"
                checked={routeVisible}
                onCheckedChange={(checked) => setRouteVisible(trackedSid, checked)}
              />
            </label>
          </div>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function PlanDayMenu({
  disabled = false,
  isDeleteDisabled = false,
  onRequestReorder,
  onRequestInsertAfter,
  onRequestDelete,
  className,
}: Readonly<{
  disabled?: boolean;
  isDeleteDisabled?: boolean;
  onRequestReorder?: () => void;
  onRequestInsertAfter?: () => void;
  onRequestDelete?: () => void;
  className?: string;
}>) {
  const [open, setOpen] = useState(false);
  return (
    <DropdownMenu open={open && !disabled} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        {...menuPointerBoundary}
        aria-label="일차 메뉴"
        disabled={disabled}
        className={cn(
          "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-icon transition-colors hover:bg-fill-strong disabled:cursor-not-allowed disabled:opacity-40",
          className,
        )}
      >
        <MenuDotHorizontalIcon size={20} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" {...menuPointerBoundary}>
        {onRequestReorder ? (
          <DropdownMenuItem onClick={onRequestReorder}>
            <WriteIcon />
            순서 변경
          </DropdownMenuItem>
        ) : null}
        {onRequestInsertAfter ? (
          <DropdownMenuItem onClick={onRequestInsertAfter}>
            <PlusIcon />
            일차 추가
          </DropdownMenuItem>
        ) : null}
        {onRequestDelete ? (
          <DropdownMenuItem variant="destructive" disabled={isDeleteDisabled} onClick={onRequestDelete}>
            <TrashIcon />
            일차 삭제
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
