// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BookmarkEmptyState } from "@/app/(main)/bookmark/_components/BookmarkEmptyState";
import { MapPlaceSearchInput } from "./MapPlaceSearchInput";
import { apiFetch } from "@/lib/api/client";
import { useDesktopMapSearchStore } from "@/stores/desktop-map-search-store";
import { useMapCenterStore } from "@/stores/map-center-store";

const view = vi.hoisted(() => ({ isMobileDevice: false }));
vi.mock("@/contexts/MobileViewContext", () => ({ useMobileView: () => ({ isMobileDevice: view.isMobileDevice }) }));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("@/lib/api/client", () => ({ apiFetch: vi.fn() }));

const CALLOUT_TEXT = "여기서 장소를 찾아 북마크에 저장하세요";
const prediction = {
  placeId: "first",
  structuredFormat: { mainText: { text: "추천", matches: null }, secondaryText: { text: "주소", matches: null } },
  text: { text: "추천 주소", matches: null },
};
let host: HTMLDivElement, root: Root;
const callout = () => host.querySelector<HTMLElement>('[role="status"]');
const addButton = () =>
  [...host.querySelectorAll<HTMLElement>("button")].find((button) => button.textContent?.includes("장소 추가하기"))!;
const openSearchButton = () => host.querySelector<HTMLElement>('[aria-label="장소 검색 열기"]')!;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.useFakeTimers();
  view.isMobileDevice = false;
  useDesktopMapSearchStore.setState({ focusInput: null, calloutRequest: 0 });
  useMapCenterStore.setState({ mapCenter: { lat: 1, lng: 2 } });
  vi.mocked(apiFetch)
    .mockReset()
    .mockImplementation(async (url) =>
      String(url).endsWith("/places/sessions")
        ? Response.json({ sessionToken: "token", expiresAt: Date.now() + 1800000 }, { status: 201 })
        : Response.json({ suggestions: [{ placePrediction: prediction }] }),
    );
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
});

function renderBookmarkWithSearch() {
  return act(async () =>
    root.render(
      <>
        <BookmarkEmptyState />
        <MapPlaceSearchInput
          collapsible
          onConfirm={async () => true}
          onInvalidate={() => {}}
          onClear={() => {}}
          scopeKey="a"
        />
      </>,
    ),
  );
}

async function finishAnimation(element: HTMLElement) {
  await act(async () => {
    for (const type of ["animationend", "webkitAnimationEnd"])
      element.dispatchEvent(new Event(type, { bubbles: true }));
  });
}

async function type(value: string) {
  await act(async () => {
    const input = host.querySelector("input")!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => vi.advanceTimersByTimeAsync(250));
}

it("PC에서 장소 추가하기를 누르면 검색창 아래에 안내 말풍선이 뜬다", async () => {
  await renderBookmarkWithSearch();
  expect(callout()).toBeNull();

  await act(async () => addButton().click());

  expect(callout()?.textContent).toBe(CALLOUT_TEXT);
  expect(host.querySelector("input")).not.toBeNull();
});

it("안내 말풍선은 애니메이션이 끝나면 사라지고 다시 누르면 다시 뜬다", async () => {
  await renderBookmarkWithSearch();
  await act(async () => addButton().click());
  const shown = callout()!;

  await finishAnimation(shown);
  expect(callout()).toBeNull();

  await act(async () => addButton().click());
  expect(callout()?.textContent).toBe(CALLOUT_TEXT);
  expect(callout()).not.toBe(shown);
});

it("말풍선이 떠 있을 때 바깥을 클릭해 검색창이 접히면 다시 펼쳐도 말풍선이 뜨지 않는다", async () => {
  await renderBookmarkWithSearch();
  await act(async () => addButton().click());
  expect(callout()).not.toBeNull();

  await act(async () => void document.body.dispatchEvent(new Event("pointerdown", { bubbles: true })));
  expect(callout()).toBeNull();

  await act(async () => openSearchButton().click());
  expect(host.querySelector("input")).not.toBeNull();
  expect(callout()).toBeNull();
});

it("안내 말풍선은 자동완성 드롭다운보다 아래 층에 그려진다", async () => {
  await renderBookmarkWithSearch();
  await act(async () => addButton().click());
  await type("도쿄");

  const dropdown = host.querySelector<HTMLElement>('[role="listbox"]')!;
  expect(dropdown).not.toBeNull();
  expect(callout()!.compareDocumentPosition(dropdown) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(callout()!.parentElement).toBe(dropdown.parentElement);
});

it("모바일 기기에서는 안내 말풍선이 뜨지 않는다", async () => {
  view.isMobileDevice = true;
  await act(async () =>
    root.render(
      <>
        <BookmarkEmptyState />
        <MapPlaceSearchInput
          mobile
          onConfirm={async () => true}
          onInvalidate={() => {}}
          onClear={() => {}}
          scopeKey="a"
        />
      </>,
    ),
  );
  expect(host.querySelector("a")?.textContent).toContain("장소 추가하기");

  await act(async () => useDesktopMapSearchStore.getState().requestCallout());

  expect(callout()).toBeNull();
});
