// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";

import { SavedIcon, TravelMugIcon } from "@/assets/icons";
import { SelectedPlaceProvider } from "@/contexts/SelectedPlaceContext";
import { placePreviewQueryKey } from "@/lib/places/place-queries";
import { bookmarkCategoriesQueryKey, roomAllBookmarksQueryKey } from "@/lib/query-keys";

import { MapBookmarkPins } from "./MapBookmarkPins";

vi.mock("@vis.gl/react-google-maps", () => ({
  AdvancedMarker: ({ children }: { children: ReactNode }) => <div data-marker>{children}</div>,
}));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

async function renderGlyphMarkup(node: ReactNode) {
  const host = document.createElement("div");
  const root = createRoot(host);
  await act(async () => root.render(node));
  const markup = host.querySelector("svg")!.innerHTML;
  await act(async () => root.unmount());
  return markup;
}

function category(categoryId: number, colorCode: string, icon?: string) {
  return {
    categoryId,
    roomId: "room",
    name: `폴더 ${categoryId}`,
    colorCode,
    icon,
    createdBy: 1,
    createdAt: "2026-12-15T00:00:00Z",
    placeCount: 1,
  };
}

it("북마크 핀은 폴더의 아이콘과 색으로 그려지고, 아이콘이 없으면 기본 북마크 글리프를 쓴다", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(bookmarkCategoriesQueryKey("room"), [category(1, "#112233", "CAFE"), category(2, "#445566")]);
  client.setQueryData(roomAllBookmarksQueryKey("room"), [
    { bookmarkId: 11, categoryId: 1, googlePlaceId: "cafe-place" },
    { bookmarkId: 12, categoryId: 2, googlePlaceId: "plain-place" },
  ]);
  for (const googlePlaceId of ["cafe-place", "plain-place"]) {
    client.setQueryData(placePreviewQueryKey(googlePlaceId), {
      googlePlaceId,
      name: googlePlaceId,
      formattedAddress: "주소",
      location: { lat: 1, lng: 2 },
    });
  }
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () =>
      root.render(
        <QueryClientProvider client={client}>
          <SelectedPlaceProvider>
            <MapBookmarkPins roomId="room" enabled />
          </SelectedPlaceProvider>
        </QueryClientProvider>,
      ),
    );
    const tiles = [...host.querySelectorAll("[data-marker]")].map((marker) => marker.firstElementChild!);
    expect(tiles).toHaveLength(2);
    expect(tiles.map((tile) => (tile as HTMLElement).style.backgroundColor)).toEqual([
      "rgb(17, 34, 51)",
      "rgb(68, 85, 102)",
    ]);
    expect(tiles[0].querySelector("svg")!.innerHTML).toBe(await renderGlyphMarkup(<TravelMugIcon />));
    expect(tiles[1].querySelector("svg")!.innerHTML).toBe(await renderGlyphMarkup(<SavedIcon />));
  } finally {
    await act(async () => root.unmount());
    client.clear();
  }
});
