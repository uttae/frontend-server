"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { usePlacePhotoUrlQuery } from "@/hooks/usePlacePhotoUrl";
import { useVisiblePlacePhotoUrl } from "@/hooks/useVisiblePlacePhotoUrl";
import { handlePlacePhotoImageError } from "@/lib/places/place-photo-refresh";

export function HeroSkeleton() {
  return <Skeleton className="h-full rounded-none" />;
}

export function HeroImage({
  googlePlaceId,
  fallbackImage,
  name,
}: {
  googlePlaceId?: string;
  fallbackImage?: string;
  name: string;
}) {
  const { data: queriedPhotoUrl, isLoading } = usePlacePhotoUrlQuery(googlePlaceId);
  const { visibleUrl: photoUrl, markUnavailable } = useVisiblePlacePhotoUrl(queriedPhotoUrl || fallbackImage || null);

  if (!photoUrl && isLoading) {
    return <HeroSkeleton />;
  }

  if (!photoUrl) {
    return <div className="h-full bg-light-gray" />;
  }

  return (
    <div className="h-full overflow-hidden">
      <img
        src={photoUrl}
        referrerPolicy="no-referrer"
        alt={name}
        className="h-full w-full object-cover"
        onError={(event) =>
          handlePlacePhotoImageError({
            source: "place-hero",
            googlePlaceId,
            placeName: name,
            image: event.currentTarget,
            onPhotoUnavailable: markUnavailable,
          })
        }
      />
    </div>
  );
}
