import Image from "next/image";
import Link from "next/link";

import emptyIllustration from "@/assets/bookmark/bookmark-empty.png";
import { LocationAddIcon } from "@/assets/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { useMobileView } from "@/contexts/MobileViewContext";
import { MOBILE_MAP_PATH } from "@/lib/mobile-view";
import { useDesktopMapSearchStore } from "@/stores/desktop-map-search-store";

export function BookmarkEmptyState() {
  const { isMobileDevice } = useMobileView();
  return (
    <div className="flex flex-col items-center pt-48.5 text-center mobile:flex-1 mobile:justify-center mobile:pt-0 mobile:pb-22">
      <Image src={emptyIllustration} alt="" width={120} height={120} className="mobile:size-25" />
      <div className="flex flex-col items-center gap-6">
        <div className="flex flex-col gap-1.5">
          <p className="text-label-xl-emphasis text-text">아직 저장한 장소가 없어요</p>
          <p className="text-label-m-regular text-text-subtle">가보고 싶은 장소를 북마크에 저장해 보세요</p>
        </div>
        {isMobileDevice ? (
          <Link href={MOBILE_MAP_PATH} className={buttonVariants({ variant: "weak", size: "sm" })}>
            <LocationAddIcon data-icon="inline-start" />
            장소 추가하기
          </Link>
        ) : (
          <Button
            variant="weak"
            size="sm"
            onClick={() => {
              const { focusInput, requestCallout } = useDesktopMapSearchStore.getState();
              focusInput?.();
              requestCallout();
            }}
          >
            <LocationAddIcon data-icon="inline-start" />
            장소 추가하기
          </Button>
        )}
      </div>
    </div>
  );
}
