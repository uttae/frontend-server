import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { placePhotoUrlQueryKey } from "@/lib/place-photo-query";
import { PlanPlaceCard } from "./PlanPlaceCard";

it.each([
  `https://api.qa.uttae.app/place-photos/${"a".repeat(64)}.jpg`,
  `https://qa-assets.uttae.app/place-photos/${"b".repeat(64)}.jpg`,
  "https://lh3.googleusercontent.com/example",
])("renders the supplied place photo directly: %s", (photoUrl) => {
  const queryClient = new QueryClient();
  const googlePlaceId = "test-place";
  queryClient.setQueryData(placePhotoUrlQueryKey(googlePlaceId), photoUrl);

  const html = renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      <PlanPlaceCard
        place={{ id: "1", title: "Place", googlePlaceId }}
        itineraryItemCount={1}
        displayOrderIndex={1}
        isDragging={false}
        onDragStart={() => {}}
        onDragEnd={() => {}}
      />
    </QueryClientProvider>,
  );

  const thumbnail = html.match(/<img\b[^>]*>/)?.[0];
  expect(thumbnail).toContain(`src="${photoUrl}"`);
  expect(thumbnail).not.toMatch(/srcset=|\/_next\/image/i);
  expect(thumbnail).toMatch(/referrerpolicy="no-referrer"/i);
});
