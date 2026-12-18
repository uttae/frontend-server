import { cn } from "@/lib/utils";

import { PLAN_SEGMENT_RAIL_CLASS } from "./travelSegmentRailLayout";

export function TravelRouteRail({ className }: Readonly<{ className?: string }>) {
  return <div className={cn(PLAN_SEGMENT_RAIL_CLASS, className)} />;
}
