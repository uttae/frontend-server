import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentType } from "react";

import {
  CoinIcon,
  SavedIcon,
  TravelFlagIcon,
  TravelMugIcon,
  TravelMusicIcon,
  TravelRestaurantIcon,
  TravelShoppingBagIcon,
  type IconProps,
} from "@/assets/icons";
import { cn } from "@/lib/utils";
import { BOOKMARK_FOLDER_DEFAULT_ICON, type BookmarkFolderIconName } from "@/types/bookmark";

export const BOOKMARK_FOLDER_ICON_GLYPHS: Record<BookmarkFolderIconName, ComponentType<IconProps>> = {
  BOOKMARK: SavedIcon,
  RESTAURANT: TravelRestaurantIcon,
  CAFE: TravelMugIcon,
  SHOPPING: TravelShoppingBagIcon,
  MUSIC: TravelMusicIcon,
  MONEY: CoinIcon,
  LANDMARK: TravelFlagIcon,
};

const bookmarkFolderIconVariants = cva("flex shrink-0 items-center justify-center", {
  variants: {
    size: {
      lg: "size-9 rounded-[16px]",
      md: "size-7 rounded-[12px]",
      sm: "size-5 rounded-[9px]",
    },
  },
  defaultVariants: { size: "lg" },
});

const glyphVariants = cva("[&_path]:stroke-icon-inverse", {
  variants: {
    size: {
      lg: "size-6",
      md: "size-[18px]",
      sm: "size-3",
    },
  },
  defaultVariants: { size: "lg" },
});

type BookmarkFolderIconProps = VariantProps<typeof bookmarkFolderIconVariants> & {
  color: string;
  icon: BookmarkFolderIconName | null;
  className?: string;
};

export function BookmarkFolderIcon({ color, icon, size, className }: Readonly<BookmarkFolderIconProps>) {
  const Glyph = BOOKMARK_FOLDER_ICON_GLYPHS[icon ?? BOOKMARK_FOLDER_DEFAULT_ICON];
  return (
    <span
      aria-hidden
      className={cn(bookmarkFolderIconVariants({ size }), className)}
      style={{ backgroundColor: color }}
    >
      <Glyph className={glyphVariants({ size })} />
    </span>
  );
}
