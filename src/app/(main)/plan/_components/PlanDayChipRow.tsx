import { Chip } from "@/components/ui/chip";
import { cn } from "@/lib/utils";
import type { MobilePlanDayFilter } from "@/stores/mobile-plan-day-filter-store";

type PlanDayChipRowProps = Readonly<{
  scheduleIds: readonly number[];
  selected: MobilePlanDayFilter;
  onSelect: (next: MobilePlanDayFilter) => void;
  className?: string;
}>;

export function PlanDayChipRow({ scheduleIds, selected, onSelect, className }: PlanDayChipRowProps) {
  const chips: { key: MobilePlanDayFilter; label: string }[] = [
    { key: "all", label: "전체 보기" },
    ...scheduleIds.map((scheduleId, index) => ({ key: scheduleId, label: `${index + 1}일차` })),
  ];
  return (
    <nav
      aria-label="일차 선택"
      className={cn("flex gap-2.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", className)}
    >
      {chips.map(({ key, label }) => (
        <Chip
          key={key}
          variant="outline"
          size="md"
          render={<button type="button" onClick={() => onSelect(key)} aria-pressed={selected === key} />}
        >
          {label}
        </Chip>
      ))}
    </nav>
  );
}
