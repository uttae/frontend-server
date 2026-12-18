"use client";

import { useRef, useState, type ReactNode } from "react";

import { Drawer, DrawerContent } from "@/components/ui/drawer";

const SHEET_HANDLE_STRIP_PX = 20;
const SHEET_DEFAULT_SNAP_POINT = 0.5;
const SHEET_MAX_HEIGHT = "70dvh";

export function MobilePlanReorderSheet({
  title,
  actions,
  children,
}: Readonly<{
  title: ReactNode;
  actions: ReactNode;
  children: ReactNode;
}>) {
  const [heightPx, setHeightPx] = useState<number | null>(null);
  const [portalContainer, setPortalContainer] = useState<HTMLDivElement | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const snapPoint = heightPx ?? SHEET_DEFAULT_SNAP_POINT;
  const stayWhereReleased = () => {
    const popup = popupRef.current;
    const viewport = popup?.parentElement;
    if (!popup || !viewport) return;
    const releasedPx = viewport.getBoundingClientRect().bottom - popup.getBoundingClientRect().top;
    setHeightPx(Math.round(Math.min(Math.max(releasedPx, SHEET_HANDLE_STRIP_PX), popup.offsetHeight)));
  };

  return (
    <>
      <div ref={setPortalContainer} className="contents" />
      <Drawer
        open
        modal={false}
        closeDisabled
        snapPoints={[SHEET_HANDLE_STRIP_PX, snapPoint]}
        snapPoint={snapPoint}
        onSnapPointChange={stayWhereReleased}
      >
        <DrawerContent
          ref={popupRef}
          className="h-[70dvh] rounded-t-2xl bg-fill shadow-[0_-2px_10px_0_rgb(31_34_41/0.1)] after:bg-fill"
          style={{
            paddingBottom: `min(${SHEET_MAX_HEIGHT} - ${SHEET_HANDLE_STRIP_PX}px, max(0px, var(--drawer-snap-point-offset, 0px) + var(--drawer-swipe-movement-y, 0px)))`,
          }}
          container={portalContainer}
        >
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex shrink-0 items-center gap-2 px-5 py-2.5">
              {title}
              <div className="ml-auto flex shrink-0 items-center gap-1">{actions}</div>
            </div>
            {children}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
