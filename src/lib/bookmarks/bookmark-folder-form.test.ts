import { describe, expect, it } from "vitest";

import {
  BOOKMARK_FOLDER_COLOR_PRESETS,
  BOOKMARK_FOLDER_TITLE_TOO_LONG_MESSAGE,
  bookmarkFolderFormSchema,
  bookmarkFolderTitleSchema,
  nextBookmarkFolderColor,
} from "./bookmark-folder-form";

describe("bookmarkFolderFormSchema", () => {
  it("allows an empty title and trims the title for save", () => {
    expect(bookmarkFolderFormSchema.parse({ title: "", color: "#EAB308", icon: "BOOKMARK" })).toEqual({
      title: "",
      color: "#EAB308",
      icon: "BOOKMARK",
    });
    expect(bookmarkFolderFormSchema.parse({ title: "  맛집  ", color: "#EAB308", icon: "CAFE" })).toEqual({
      title: "맛집",
      color: "#EAB308",
      icon: "CAFE",
    });
  });

  it("checks the typed length before trimming and puts the issue on title", () => {
    const result = bookmarkFolderFormSchema.safeParse({
      title: `${"가".repeat(50)} `,
      color: "#EAB308",
      icon: "BOOKMARK",
    });
    expect(result.error?.issues.map(({ path, message }) => ({ path, message }))).toEqual([
      { path: ["title"], message: BOOKMARK_FOLDER_TITLE_TOO_LONG_MESSAGE },
    ]);
    expect(bookmarkFolderTitleSchema.safeParse("가".repeat(50)).success).toBe(true);
  });
});

describe("nextBookmarkFolderColor", () => {
  it("picks the first preset no folder uses yet, ignoring case and custom colors", () => {
    expect(nextBookmarkFolderColor([])).toBe("#FF545B");
    expect(nextBookmarkFolderColor(["#ff545b", " #FFA400 "])).toBe("#BEFF0C");
    expect(nextBookmarkFolderColor(["#123456", "#FF545B"])).toBe("#FFA400");
  });

  it("cycles by folder count once every preset is used", () => {
    expect(nextBookmarkFolderColor([...BOOKMARK_FOLDER_COLOR_PRESETS])).toBe("#FF545B");
    expect(nextBookmarkFolderColor([...BOOKMARK_FOLDER_COLOR_PRESETS, "#123456"])).toBe("#FFA400");
  });
});
