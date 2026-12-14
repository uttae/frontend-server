"use client";

import type { InsertAnchor } from "@/lib/plan/insertPosition";

import { PlanDayMenu } from "../itinerary/PlanDaySection";
import { MobilePlanItinerary } from "./MobilePlanItinerary";

type MobilePlanDaySectionProps = Readonly<{
  roomId: string;
  scheduleId: number;
  dayLabel: string;
  dateLabel: string;
  monthDayLabel: string;
  menuDisabled: boolean;
  onRequestReorder: () => void;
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
  onRequestReorder,
  onRequestInsertDayAfter,
  onRequestDeleteDay,
  onRequestAddPlace,
  recentlyAddedItemId,
  onPlaceAdded,
}: MobilePlanDaySectionProps) {
  return (
    <section aria-label={`${dayLabel} ${dateLabel}`} className="flex flex-col px-5 pb-5">
      <div className="flex items-center gap-2 py-3">
        <h2 className="text-title-l text-text">{dayLabel}</h2>
        {dateLabel ? <span className="text-label-l-emphasis text-text-subtle">{dateLabel}</span> : null}
        <PlanDayMenu
          className="ml-auto text-icon-subtle hover:bg-transparent"
          disabled={menuDisabled}
          onRequestReorder={onRequestReorder}
          onRequestInsertAfter={onRequestInsertDayAfter}
          onRequestDelete={onRequestDeleteDay}
        />
      </div>

      <MobilePlanItinerary
        roomId={roomId}
        scheduleId={scheduleId}
        monthDayLabel={monthDayLabel}
        onRequestAddPlace={(anchor) => onRequestAddPlace(scheduleId, anchor)}
        recentlyAddedItemId={recentlyAddedItemId}
        onPlaceAdded={onPlaceAdded}
      />
    </section>
  );
}
