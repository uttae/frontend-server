// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";

import { SelectedPlaceProvider, useSelectedPlace } from "@/contexts/SelectedPlaceContext";
import type { SearchResultCardProps } from "@/types/place";

import { useOpenPlaceOnMap } from "./useOpenPlaceOnMap";

const nav = vi.hoisted(() => ({ pathname: "/cost", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: nav.push }),
  useSearchParams: () => new URLSearchParams(),
}));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const place: SearchResultCardProps = {
  name: "성산일출봉",
  category: "관광지",
  rating: 4.6,
  googlePlaceId: "place-1",
  location: { lat: 33.458, lng: 126.942 },
};

let root: Root | null = null;

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  nav.push.mockReset();
});

type View = { open: ReturnType<typeof useOpenPlaceOnMap>; selected: SearchResultCardProps | null };

function Probe({ onRender }: { onRender: (view: View) => void }) {
  onRender({ open: useOpenPlaceOnMap(), selected: useSelectedPlace().selectedPlace });
  return null;
}

function renderOnPc(pathname: string) {
  nav.pathname = pathname;
  const view: Partial<View> = {};
  const mounted = createRoot(document.createElement("div"));
  root = mounted;
  act(() => {
    mounted.render(
      <SelectedPlaceProvider>
        <Probe onRender={(next) => Object.assign(view, next)} />
      </SelectedPlaceProvider>,
    );
  });
  return view;
}

it.each(["/cost", "/packing/12345678-1234-1234-1234-123456789abc"])(
  "PC에서 지도가 없는 %s에서 장소를 열면 장소를 고르고 일정으로 이동한다",
  (pathname) => {
    const view = renderOnPc(pathname);
    act(() => view.open?.(place, { analyticsSource: "chat" }));

    expect(view.selected).toEqual(place);
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push).toHaveBeenCalledWith("/plan");
  },
);

it.each(["/plan", "/bookmark", "/search", "/chat"])(
  "PC에서 지도가 보이는 %s에서 장소를 열면 이동하지 않고 장소만 고른다",
  (pathname) => {
    const view = renderOnPc(pathname);
    act(() => view.open?.(place, { analyticsSource: "chat" }));

    expect(view.selected).toEqual(place);
    expect(nav.push).not.toHaveBeenCalled();
  },
);
