import { Skeleton } from "@/components/ui/skeleton";

export function BookmarkListSkeleton() {
  return (
    <div aria-busy="true">
      <output className="sr-only">북마크 불러오는 중</output>
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex justify-end border-b border-border-subtle pt-3 pb-2.75 pr-10">
          <Skeleton className="size-22.5 rounded-lg" />
        </div>
      ))}
    </div>
  );
}
