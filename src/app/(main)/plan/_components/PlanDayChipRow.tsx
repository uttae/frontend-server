import type { ReactNode } from "react";

import { Chip } from "@/components/ui/chip";
import { cn } from "@/lib/utils";
import type { MobilePlanDayFilter } from "@/stores/mobile-plan-day-filter-store";

type PlanDayChipRowProps = Readonly<{
  scheduleIds: readonly number[];
  selected: MobilePlanDayFilter;
  showAll: boolean;
  onSelect: (next: MobilePlanDayFilter) => void;
  className?: string;
  children?: ReactNode;
}>;

export function PlanDayChipRow({ scheduleIds, selected, showAll, onSelect, className, children }: PlanDayChipRowProps) {
  const chips: { key: MobilePlanDayFilter; label: string }[] = [
    ...(showAll ? [{ key: "all" as const, label: "전체 보기" }] : []),
    ...scheduleIds.map((scheduleId, index) => ({ key: scheduleId, label: `${index + 1}일차` })),
  ];
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <nav
        aria-label="일차 선택"
        className="flex min-w-0 flex-1 gap-2.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {chips.map(({ key, label }) => (
          <Chip
            key={key}
            variant="solid"
            size="md"
            className="bg-fill-subtle text-text-subtle text-label-m-regular aria-pressed:text-label-m-emphasis mobile:border mobile:border-border mobile:aria-pressed:border-transparent"
            render={<button type="button" onClick={() => onSelect(key)} aria-pressed={selected === key} />}
          >
            {label}
          </Chip>
        ))}
      </nav>
      {children}
    </div>
  );
}
