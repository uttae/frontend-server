export type BookmarkedPlace = {
  id: string;
  name: string;
  address: string;
  primaryTypeDisplayName?: string;
  googlePlaceId: string;
  location?: { lat: number; lng: number };
};

export const BOOKMARK_FOLDER_ICON_NAMES = [
  "BOOKMARK",
  "RESTAURANT",
  "CAFE",
  "SHOPPING",
  "MUSIC",
  "MONEY",
  "LANDMARK",
] as const;

export type BookmarkFolderIconName = (typeof BOOKMARK_FOLDER_ICON_NAMES)[number];

export const BOOKMARK_FOLDER_DEFAULT_ICON: BookmarkFolderIconName = "BOOKMARK";

export type BookmarkFolder = {
  id: string;
  title: string;
  color: string;
  icon: BookmarkFolderIconName | null;
  placeCount?: number;
};
