"use client";

import { PlanDaySection } from "./PlanDaySection";
import { PlanItinerary, type PlanItineraryReorder } from "./PlanItinerary";

type PlanScheduleDayBlockProps = {
  roomId: string;
  scheduleId: number;
  title: string;
  subtitle?: string;
  dateHeading?: string;
  reorder?: PlanItineraryReorder;
  onRequestReorder?: () => void;
  onRequestDeleteSchedule?: () => void;
  onRequestInsertScheduleAfter?: () => void;
  isScheduleMenuDisabled?: boolean;
};

export function PlanScheduleDayBlock({
  roomId,
  scheduleId,
  title,
  subtitle,
  dateHeading,
  reorder,
  onRequestReorder,
  onRequestDeleteSchedule,
  onRequestInsertScheduleAfter,
  isScheduleMenuDisabled = false,
}: PlanScheduleDayBlockProps) {
  return (
    <PlanDaySection
      title={title}
      subtitle={dateHeading ?? subtitle}
      itineraryScheduleId={scheduleId}
      onRequestReorder={onRequestReorder}
      onRequestDeleteSchedule={onRequestDeleteSchedule}
      onRequestInsertScheduleAfter={onRequestInsertScheduleAfter}
      isScheduleMenuDisabled={isScheduleMenuDisabled}
    >
      <PlanItinerary roomId={roomId} scheduleId={scheduleId} reorder={reorder} />
    </PlanDaySection>
  );
}
