import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { BookmarkPlacePreviewCard } from "@/app/(main)/bookmark/_components/BookmarkPlacePreviewCard";
import { MobileRoutePlaceDetail } from "@/app/(main)/map/_components/MobileRoutePlaceDetail";
import { OgPlacePreviewCard } from "@/components/chat/messages/OgPlacePreviewCard";
import { placePhotoUrlQueryKey } from "@/lib/place-photo-query";
import { HeroImage } from "./HeroSection";
import { SearchResultCard } from "./SearchResultCard";

const id = "place-1";
const name = "여행 장소";
const path = `/place-photos/${"a".repeat(64)}.jpg`;
const productionPhoto = `https://assets.uttae.app${path}`;
const qaPhoto = `https://api.qa.uttae.app${path}`;

it.each([
  {
    surface: "detail hero with a cached photo and a fallback",
    url: `https://qa-assets.uttae.app${path}`,
    element: <HeroImage googlePlaceId={id} name={name} fallbackImage={productionPhoto} />,
  },
  {
    surface: "expanded mobile map detail with an itinerary imageUrl",
    url: productionPhoto,
    element: <MobileRoutePlaceDetail active place={{ title: name, imageUrl: productionPhoto }} />,
  },
  {
    surface: "bookmark preview",
    url: `https://api.uttae.app${path}`,
    element: <BookmarkPlacePreviewCard name={name} googlePlaceId={id} />,
  },
  {
    surface: "search thumbnail with a supplied image",
    url: qaPhoto,
    element: <SearchResultCard name={name} category="" rating={null} image={qaPhoto} />,
  },
  {
    surface: "shared or recommended place in chat",
    url: "https://lh3.googleusercontent.com/example",
    element: <OgPlacePreviewCard name={name} formattedAddress="" googlePlaceId={id} onClick={() => {}} />,
  },
])("uses the source URL directly on the $surface", ({ url, element }) => {
  const client = new QueryClient();
  client.setQueryData(placePhotoUrlQueryKey(id), url);
  const html = renderToStaticMarkup(<QueryClientProvider client={client}>{element}</QueryClientProvider>);
  const photo = html.match(/<img\b[^>]*>/)?.[0];
  expect(photo).toContain(`src="${url}"`);
  expect(photo).toContain(`alt="${name}"`);
  expect(photo).not.toMatch(/srcset=|\/_next\/image/i);
  expect(photo).toMatch(/referrerpolicy="no-referrer"/i);
});
