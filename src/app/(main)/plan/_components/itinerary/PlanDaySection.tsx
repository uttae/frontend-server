"use client";

import { ArrowSortIcon, MenuDotHorizontalIcon, TrashIcon } from "@/assets/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useState } from "react";
import type { ReactNode, SyntheticEvent } from "react";

export type PlanDaySectionProps = {
  title: string;
  subtitle?: string;
  children?: ReactNode;
  onRequestReorder?: () => void;
  onRequestDeleteSchedule?: () => void;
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
  children,
  onRequestReorder,
  onRequestDeleteSchedule,
  isDeleteScheduleDisabled = false,
  isScheduleMenuDisabled = false,
}: PlanDaySectionProps) {
  const showScheduleMenu = onRequestReorder != null || onRequestDeleteSchedule != null;

  return (
    <section className="flex flex-col gap-2.5" aria-label={subtitle ? `${title} ${subtitle}` : title}>
      <div className="flex h-20 items-center gap-2 pl-3">
        <h2 className="shrink-0 text-title-l text-text">{title}</h2>
        {subtitle ? <span className="min-w-0 truncate text-label-l-emphasis text-text-subtle">{subtitle}</span> : null}
        {showScheduleMenu ? (
          <PlanDayMenu
            className="ml-auto"
            disabled={isScheduleMenuDisabled}
            isDeleteDisabled={isDeleteScheduleDisabled}
            onRequestReorder={onRequestReorder}
            onRequestDelete={onRequestDeleteSchedule}
          />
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
  onRequestDelete,
  className,
}: Readonly<{
  disabled?: boolean;
  isDeleteDisabled?: boolean;
  onRequestReorder?: () => void;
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
            <ArrowSortIcon />
            일차 순서 변경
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
