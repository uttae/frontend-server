import type { ReactNode } from "react";

import { TravelRouteRail } from "@/app/(main)/plan/_components/travel-time/TravelRouteRail";

export function PlanTravelSegment({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex gap-2">
      <TravelRouteRail />
      <div className="flex min-h-10 min-w-0 flex-1 items-center pr-3">{children}</div>
    </div>
  );
}
