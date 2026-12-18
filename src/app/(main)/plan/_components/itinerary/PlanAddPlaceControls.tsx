"use client";

import { SavedIcon } from "@/assets/icons";
import { PlacesSearchInput } from "@/components/search/PlacesSearchInput";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PlanAddPlaceControlsProps = {
  coords: { lat: number; lng: number } | null;
  disabled?: boolean;
  autoFocus?: boolean;
  onPickPrediction: (prediction: google.maps.places.PlacePrediction) => void;
  onOpenBookmark: () => void;
  onDismiss: () => void;
  className?: string;
};

function isInsideAutocompleteMenu(node: EventTarget | null): boolean {
  return node instanceof Element && node.closest("[data-places-autocomplete-menu]") !== null;
}

export function PlanAddPlaceControls({
  coords,
  disabled = false,
  autoFocus = false,
  onPickPrediction,
  onOpenBookmark,
  onDismiss,
  className,
}: PlanAddPlaceControlsProps) {
  return (
    <div
      data-plan-insert-slot
      className={cn("flex items-center gap-2", className)}
      onKeyDown={(event) => {
        if (event.key === "Escape") onDismiss();
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next === null || event.currentTarget.contains(next) || isInsideAutocompleteMenu(next)) return;
        onDismiss();
      }}
    >
      <div className="min-w-0 flex-1">
        <PlacesSearchInput
          coords={coords}
          pickOnly
          leadingIcon="plus"
          placeholder="장소 추가"
          disabled={disabled}
          autoFocus={autoFocus}
          onSearch={() => {}}
          onPickPrediction={onPickPrediction}
        />
      </div>
      <Button
        variant="outline"
        tone="brand"
        size="md"
        aria-label="북마크에서 장소 추가"
        disabled={disabled}
        onClick={onOpenBookmark}
        className="size-12 rounded-full px-0"
      >
        <SavedIcon />
      </Button>
    </div>
  );
}
