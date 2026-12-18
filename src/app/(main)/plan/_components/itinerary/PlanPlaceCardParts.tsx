import { useRef } from "react";

import {
  LocationAddIcon,
  MenuDotVerticalIcon,
  TimeClockIcon,
  TrashIcon,
  WriteAddIcon,
  WriteIcon,
} from "@/assets/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PLAN_PLACE_CARD_TW } from "@/lib/layout-tokens";
import { cn } from "@/lib/utils";

import { menuPointerBoundary } from "./PlanDaySection";

export function PlanOrderIndexBadge({
  orderIndex,
  backgroundColorHex,
  className,
}: {
  orderIndex: number;
  backgroundColorHex?: string;
  className?: string;
}) {
  const hex = typeof backgroundColorHex === "string" ? backgroundColorHex.trim() : "";
  const customBg = hex.length === 7 && hex.startsWith("#") && /^#[0-9a-fA-F]{6}$/.test(hex);

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center",
        PLAN_PLACE_CARD_TW.orderBadgeCompact,
        !customBg && "bg-primary",
        className,
      )}
      style={customBg ? { backgroundColor: hex } : undefined}
      aria-label={`${orderIndex}번째 장소`}
    >
      {orderIndex}
    </span>
  );
}

export function PlanPlaceCardMenu({
  placeTitle,
  deleteDisabled,
  onDelete,
  onInsertBelow,
  onSetTime,
  onAddMemo,
  hasMemo = false,
  className,
}: {
  placeTitle: string;
  deleteDisabled: boolean;
  onDelete: () => void;
  onInsertBelow?: () => void;
  onSetTime?: () => void;
  onAddMemo?: () => void;
  hasMemo?: boolean;
  className?: string;
}) {
  const focusMovedToInsertRef = useRef(false);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        {...menuPointerBoundary}
        aria-label={`${placeTitle} 메뉴`}
        className={cn(
          "-m-1 shrink-0 cursor-pointer rounded-md p-1 text-icon transition-colors hover:bg-fill aria-expanded:bg-fill",
          className,
        )}
      >
        <MenuDotVerticalIcon size={20} />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        {...menuPointerBoundary}
        finalFocus={() => {
          const keepInsertFocus = focusMovedToInsertRef.current;
          focusMovedToInsertRef.current = false;
          return !keepInsertFocus;
        }}
      >
        {onInsertBelow ? (
          <DropdownMenuItem
            onClick={() => {
              focusMovedToInsertRef.current = true;
              onInsertBelow();
            }}
          >
            <LocationAddIcon />
            아래에 장소 추가
          </DropdownMenuItem>
        ) : null}
        {onSetTime ? (
          <DropdownMenuItem onClick={onSetTime}>
            <TimeClockIcon />
            시간 설정
          </DropdownMenuItem>
        ) : null}
        {onAddMemo ? (
          <DropdownMenuItem onClick={onAddMemo}>
            {hasMemo ? <WriteIcon /> : <WriteAddIcon />}
            {hasMemo ? "메모 수정" : "메모 추가"}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem variant="destructive" disabled={deleteDisabled} onClick={onDelete}>
          <TrashIcon />이 일정 삭제
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
