import type { ReactNode } from "react";

import { MainPageHeader } from "@/components/layout/MainPageHeader";
import { useMobileView } from "@/contexts/MobileViewContext";

export function BookmarkPageHeader({ action }: Readonly<{ action?: ReactNode }>) {
  const { isMobileDevice } = useMobileView();
  return (
    <MainPageHeader
      title="북마크"
      description={isMobileDevice ? "마음에 드는 장소를 저장해보세요." : "마음에 드는 장소를 저장하세요."}
      action={action}
    />
  );
}
