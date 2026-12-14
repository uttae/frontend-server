import { z } from "zod";

import { BOOKMARK_FOLDER_ICON_NAMES } from "@/types/bookmark";

export const BOOKMARK_FOLDER_COLOR_PRESETS = [
  "#FF545B",
  "#FFA400",
  "#BEFF0C",
  "#00D123",
  "#0183FF",
  "#005BD9",
] as const;

export function nextBookmarkFolderColor(folderColors: readonly string[]): string {
  const used = new Set(folderColors.map((hex) => hex.trim().toLowerCase()));
  return (
    BOOKMARK_FOLDER_COLOR_PRESETS.find((hex) => !used.has(hex.toLowerCase())) ??
    BOOKMARK_FOLDER_COLOR_PRESETS[folderColors.length % BOOKMARK_FOLDER_COLOR_PRESETS.length]
  );
}

export const BOOKMARK_FOLDER_TITLE_MAX_LENGTH = 50;
export const BOOKMARK_FOLDER_TITLE_TOO_LONG_MESSAGE =
  `제목은 ${BOOKMARK_FOLDER_TITLE_MAX_LENGTH}자까지 쓸 수 있어요.` as const;

export const bookmarkFolderTitleSchema = z
  .string()
  .max(BOOKMARK_FOLDER_TITLE_MAX_LENGTH, BOOKMARK_FOLDER_TITLE_TOO_LONG_MESSAGE)
  .trim();

export const bookmarkFolderFormSchema = z.object({
  title: bookmarkFolderTitleSchema,
  color: z.string(),
  icon: z.enum(BOOKMARK_FOLDER_ICON_NAMES),
});
