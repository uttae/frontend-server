"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { MapWithDetailPanel } from "@/components/map";
import { useMobileView } from "@/contexts/MobileViewContext";
import { readMapEditParams, readMapRouteParams } from "@/lib/mobile-view";

import { MobilePlanReorderScreen } from "./_components/MobilePlanReorderScreen";
import { useMobileRouteView } from "./_components/useMobileRouteView";

export default function MapPage() {
  const router = useRouter();
  const { isMobileDevice } = useMobileView();
  const searchParams = useSearchParams();
  const route = readMapRouteParams(searchParams);
  const edit = readMapEditParams(searchParams);
  const routeView = useMobileRouteView({
    active: isMobileDevice && route.active,
    day: route.day,
    initialItemId: route.itemId,
  });

  useEffect(() => {
    if (!isMobileDevice) router.replace("/plan");
  }, [isMobileDevice, router]);

  if (!isMobileDevice) return null;
  if (edit.active) return <MobilePlanReorderScreen scheduleId={edit.scheduleId} />;
  return (
    <MapWithDetailPanel mobileInline routeView={routeView.mapRouteView} onOpenRouteView={routeView.open}>
      {routeView.overlay}
    </MapWithDetailPanel>
  );
}
