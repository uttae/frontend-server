"use client";

import { useForm } from "@tanstack/react-form";
import { useId, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  BOOKMARK_FOLDER_DEFAULT_ICON,
  BOOKMARK_FOLDER_ICON_NAMES,
  type BookmarkFolder,
  type BookmarkFolderIconName,
} from "@/types/bookmark";
import { UNTITLED_BOOKMARK_CATEGORY_LABEL } from "@/lib/bookmark-untitled-category-name";
import {
  BOOKMARK_FOLDER_COLOR_PRESETS,
  BOOKMARK_FOLDER_TITLE_MAX_LENGTH,
  bookmarkFolderFormSchema,
  bookmarkFolderTitleSchema,
} from "@/lib/bookmarks/bookmark-folder-form";

import { BOOKMARK_FOLDER_ICON_GLYPHS } from "./BookmarkFolderIcon";

const CUSTOM_SWATCH_GRADIENT =
  "conic-gradient(from 90deg, rgb(130 73 244) 0%, rgb(98 92 241) 6.7703%, rgb(66 112 237) 13.541%, rgb(73 167 244) 19.24%, rgb(80 223 251) 24.939%, rgb(51 252 192) 37.543%, rgb(66 252 159) 40.742%, rgb(80 251 125) 43.941%, rgb(95 250 92) 47.14%, rgb(110 250 59) 50.339%, rgb(143 251 55) 53.587%, rgb(177 252 51) 56.835%, rgb(244 255 44) 63.331%, rgb(255 204 74) 74.84%, rgb(255 147 44) 80.689%, rgb(255 118 28) 83.614%, rgb(255 90 13) 86.538%, rgb(255 45 7) 93.269%, rgb(255 22 3) 96.635%, rgb(255 11 2) 98.317%, rgb(255 0 0) 100%)";

const SWATCH_CLASS =
  "size-9 cursor-pointer rounded-[16px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:ring-1 aria-pressed:ring-primary aria-pressed:ring-offset-2";

const ICON_SWATCH_CLASS =
  "grid size-9 cursor-pointer place-items-center rounded-[16px] bg-icon-inverse text-icon-disabled focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:text-icon-inverse";

const ICON_LABELS: Record<BookmarkFolderIconName, string> = {
  BOOKMARK: "북마크",
  RESTAURANT: "음식점",
  CAFE: "카페",
  SHOPPING: "쇼핑",
  MUSIC: "음악",
  MONEY: "돈",
  LANDMARK: "명소",
};

type Mode = "create" | "edit";

function initialTitle(mode: Mode, initialFolder: BookmarkFolder | null) {
  if (mode === "edit" && initialFolder) {
    return initialFolder.title.slice(0, BOOKMARK_FOLDER_TITLE_MAX_LENGTH);
  }
  return "";
}

function initialColor(mode: Mode, initialFolder: BookmarkFolder | null, defaultColor: string): string {
  if (mode === "edit" && initialFolder) return initialFolder.color;
  return defaultColor;
}

function initialIcon(mode: Mode, initialFolder: BookmarkFolder | null): BookmarkFolderIconName {
  if (mode === "edit" && initialFolder) return initialFolder.icon ?? BOOKMARK_FOLDER_DEFAULT_ICON;
  return BOOKMARK_FOLDER_DEFAULT_ICON;
}

export function AddBookmarkModal({
  mode,
  initialFolder,
  busy = false,
  onClose,
  onSave,
  untitledNameHint,
  defaultColor = BOOKMARK_FOLDER_COLOR_PRESETS[0],
  formError = null,
  finalFocus,
}: {
  mode: Mode;
  initialFolder: BookmarkFolder | null;
  busy?: boolean;
  onClose: () => void;
  onSave: (payload: { title: string; color: string; icon: BookmarkFolderIconName }) => void;
  untitledNameHint?: string;
  defaultColor?: string;
  formError?: string | null;
  finalFocus?: ComponentProps<typeof DialogContent>["finalFocus"];
}) {
  const formId = useId();
  const form = useForm({
    defaultValues: {
      title: initialTitle(mode, initialFolder),
      color: initialColor(mode, initialFolder, defaultColor),
      icon: initialIcon(mode, initialFolder),
    },
    onSubmit: ({ value }) => {
      onSave(bookmarkFolderFormSchema.parse(value));
    },
  });

  return (
    <Dialog
      open
      closeDisabled={busy}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent finalFocus={finalFocus}>
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "북마크 편집" : "새 북마크 생성"}</DialogTitle>
        </DialogHeader>
        {formError ? (
          <p className="text-body-m-regular mobile:text-body-s-regular text-primary" role="alert">
            {formError}
          </p>
        ) : null}

        <form
          id={formId}
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (busy || form.state.isSubmitting) return;
            void form.handleSubmit();
          }}
        >
          <form.Field name="title" validators={{ onChange: bookmarkFolderTitleSchema }}>
            {(field) => {
              const error = field.state.meta.errors[0]?.message;
              const errorId = `${formId}-title-error`;
              return (
                <Field>
                  <FieldLabel htmlFor={`${formId}-title`} className="text-label-l-regular">
                    제목
                  </FieldLabel>
                  <Input
                    id={`${formId}-title`}
                    type="text"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder={untitledNameHint ?? UNTITLED_BOOKMARK_CATEGORY_LABEL}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                  />
                  <FieldError id={errorId}>{error}</FieldError>
                </Field>
              );
            }}
          </form.Field>

          <form.Field name="color">
            {(field) => {
              const labelId = `${formId}-color-label`;
              const custom = !BOOKMARK_FOLDER_COLOR_PRESETS.some(
                (hex) => hex.toLowerCase() === field.state.value.toLowerCase(),
              );
              return (
                <div role="group" aria-labelledby={labelId} className="flex flex-col gap-3">
                  <span id={labelId} className="text-label-l-regular text-text">
                    색상
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {BOOKMARK_FOLDER_COLOR_PRESETS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={hex}
                        aria-pressed={field.state.value.toLowerCase() === hex.toLowerCase()}
                        onClick={() => field.handleChange(hex)}
                        className={SWATCH_CLASS}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <span
                      data-selected={custom ? "" : undefined}
                      className="relative size-9 rounded-[16px] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary data-selected:ring-1 data-selected:ring-primary data-selected:ring-offset-2"
                      style={{ backgroundImage: CUSTOM_SWATCH_GRADIENT }}
                    >
                      <input
                        type="color"
                        aria-label="직접 선택"
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        className="absolute inset-0 size-full cursor-pointer opacity-0"
                      />
                    </span>
                  </div>
                </div>
              );
            }}
          </form.Field>

          <form.Subscribe selector={(state) => state.values.color}>
            {(color) => (
              <form.Field name="icon">
                {(field) => {
                  const labelId = `${formId}-icon-label`;
                  return (
                    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-3">
                      <span id={labelId} className="text-label-l-regular text-text">
                        아이콘
                      </span>
                      <div className="flex flex-wrap gap-2.5">
                        {BOOKMARK_FOLDER_ICON_NAMES.map((name) => {
                          const Glyph = BOOKMARK_FOLDER_ICON_GLYPHS[name];
                          const selected = field.state.value === name;
                          return (
                            <button
                              key={name}
                              type="button"
                              aria-label={ICON_LABELS[name]}
                              aria-pressed={selected}
                              onClick={() => field.handleChange(name)}
                              className={ICON_SWATCH_CLASS}
                              style={selected ? { backgroundColor: color } : undefined}
                            >
                              <Glyph />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                }}
              </form.Field>
            )}
          </form.Subscribe>
        </form>

        <DialogFooter>
          <DialogClose render={<Button variant="weak" />}>취소</DialogClose>
          <Button type="submit" form={formId} loading={busy} loadingLabel={mode === "edit" ? "저장 중" : "추가 중"}>
            {mode === "edit" ? "저장" : "확인"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
