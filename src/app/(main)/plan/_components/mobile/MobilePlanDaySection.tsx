"use client";

import { useState } from "react";

import { CalendarAddIcon, SettingsIcon, TrashIcon } from "@/assets/icons";
import { Drawer, DrawerBody, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import type { InsertAnchor } from "@/lib/plan/insertPosition";

import { MobilePlanItinerary } from "./MobilePlanItinerary";
import { MobileSheetMenuItem } from "./MobileSheetMenuItem";

type MobilePlanDaySectionProps = Readonly<{
  roomId: string;
  scheduleId: number;
  dayLabel: string;
  dateLabel: string;
  monthDayLabel: string;
  menuDisabled: boolean;
  onRequestInsertDayAfter: () => void;
  onRequestDeleteDay: () => void;
  onRequestAddPlace: (scheduleId: number, anchor: InsertAnchor | null) => void;
  recentlyAddedItemId: number | null;
  onPlaceAdded: (itemId: number) => void;
}>;

export function MobilePlanDaySection({
  roomId,
  scheduleId,
  dayLabel,
  dateLabel,
  monthDayLabel,
  menuDisabled,
  onRequestInsertDayAfter,
  onRequestDeleteDay,
  onRequestAddPlace,
  recentlyAddedItemId,
  onPlaceAdded,
}: MobilePlanDaySectionProps) {
  const [manageOpen, setManageOpen] = useState(false);

  return (
    <section aria-label={`${dayLabel} ${dateLabel}`} className="flex flex-col px-5 pb-5">
      <div className="flex items-center gap-2 py-3">
        <h2 className="text-title-l text-text">{dayLabel}</h2>
        {dateLabel ? <span className="text-label-l-emphasis text-text-subtle">{dateLabel}</span> : null}
        <div className="ml-auto flex items-center">
          <button
            type="button"
            onClick={() => setManageOpen(true)}
            disabled={menuDisabled}
            aria-label={`${dayLabel} 일정 관리`}
            className="flex size-10 items-center justify-center disabled:opacity-40"
          >
            <SettingsIcon className="text-icon-subtle" />
          </button>
        </div>
      </div>

      <MobilePlanItinerary
        roomId={roomId}
        scheduleId={scheduleId}
        monthDayLabel={monthDayLabel}
        onRequestAddPlace={(anchor) => onRequestAddPlace(scheduleId, anchor)}
        recentlyAddedItemId={recentlyAddedItemId}
        onPlaceAdded={onPlaceAdded}
      />

      <Drawer open={manageOpen} onOpenChange={setManageOpen}>
        <DrawerContent closeLabel="일정 관리 닫기" size="half">
          <DrawerHeader>
            <DrawerTitle>일정 관리</DrawerTitle>
          </DrawerHeader>
          <DrawerBody className="gap-2">
            <MobileSheetMenuItem
              icon={CalendarAddIcon}
              label="일차 추가"
              disabled={menuDisabled}
              onClick={() => {
                setManageOpen(false);
                onRequestInsertDayAfter();
              }}
            />
            <MobileSheetMenuItem
              icon={TrashIcon}
              label="일차 삭제"
              danger
              disabled={menuDisabled}
              onClick={() => {
                setManageOpen(false);
                onRequestDeleteDay();
              }}
            />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </section>
  );
}
