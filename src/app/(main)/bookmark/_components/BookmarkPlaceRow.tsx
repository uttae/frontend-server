"use client";

import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";

import { ChevronLeftIcon, LocationIcon, MenuDotVerticalIcon } from "@/assets/icons";
import { ConfirmDialog } from "@/components/settings/ConfirmDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useInViewport } from "@/hooks/useInViewport";
import { usePlacePhotoUrlQuery } from "@/hooks/usePlacePhotoUrl";
import { useBookmarkCategories, useDeleteRoomBookmarkItem, useMoveRoomBookmark } from "@/hooks/useRooms";
import { useVisiblePlacePhotoUrl } from "@/hooks/useVisiblePlacePhotoUrl";
import { PLAN_PLACE_CARD_TW } from "@/lib/layout-tokens";
import { handlePlacePhotoImageError } from "@/lib/places/place-photo-refresh";
import { cn } from "@/lib/utils";
import type { BookmarkedPlace } from "@/types/bookmark";

import { BookmarkFolderIcon } from "./BookmarkFolderIcon";

type MenuPhase = "main" | "pickCategory";

export function BookmarkPlaceRow({
  place,
  roomId,
  currentCategoryId,
  onOpenDetail,
}: {
  place: BookmarkedPlace;
  roomId: string;
  currentCategoryId: number;
  onOpenDetail: () => void;
}) {
  const { id, name, address, primaryTypeDisplayName, googlePlaceId } = place;
  const bookmarkId = Number.parseInt(id, 10);

  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPhase, setMenuPhase] = useState<MenuPhase>("main");

  const { data: categories } = useBookmarkCategories(roomId);
  const { mutate: moveBookmark, isPending: moving } = useMoveRoomBookmark();
  const { mutate: deleteItem, isPending: deleting } = useDeleteRoomBookmarkItem();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const busy = moving || deleting;
  const otherCategories = categories?.filter((c) => c.categoryId !== currentCategoryId) ?? [];

  const handleMoveTo = (targetCategoryId: number) => {
    if (!Number.isFinite(bookmarkId) || busy) return;
    moveBookmark(
      {
        roomId,
        bookmarkId,
        categoryId: targetCategoryId,
        fromCategoryId: currentCategoryId,
      },
      { onSuccess: () => setMenuOpen(false) },
    );
  };

  const handleDelete = () => {
    if (!Number.isFinite(bookmarkId) || busy) return;
    setConfirmOpen(true);
  };

  const handleConfirmDelete = () => {
    deleteItem(
      { roomId, bookmarkId, categoryId: currentCategoryId },
      {
        onSuccess: () => {
          setConfirmOpen(false);
          toast.success("북마크에서 삭제했어요.");
        },
      },
    );
  };

  return (
    <li className="flex items-start border-b border-border-subtle pt-3 pb-2.75">
      <button
        type="button"
        onClick={onOpenDetail}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-primary"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1 pl-1">
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-title-m text-text">{name}</span>
            {primaryTypeDisplayName ? (
              <span className={cn(PLAN_PLACE_CARD_TW.tag, "shrink-0")}>{primaryTypeDisplayName}</span>
            ) : null}
          </span>
          {address ? (
            <span className="flex min-w-0 items-center gap-1 text-body-m-regular text-text-subtle">
              <LocationIcon size={20} className="text-icon-subtle" />
              <span className="truncate">{address}</span>
            </span>
          ) : null}
        </span>
        <BookmarkPlaceThumbnail name={name} googlePlaceId={googlePlaceId} />
      </button>
      <DropdownMenu
        open={menuOpen}
        onOpenChange={setMenuOpen}
        onOpenChangeComplete={(open) => {
          if (!open) setMenuPhase("main");
        }}
      >
        <DropdownMenuTrigger
          disabled={busy}
          aria-label="장소 메뉴"
          className="shrink-0 cursor-pointer rounded-md p-2.5 text-icon-subtle transition-colors hover:bg-fill focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-icon-disabled aria-expanded:bg-fill"
        >
          <MenuDotVerticalIcon size={20} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="max-h-[min(22rem,var(--available-height))]">
          {menuPhase === "main" ? (
            <>
              <DropdownMenuItem closeOnClick={false} disabled={busy} onClick={() => setMenuPhase("pickCategory")}>
                카테고리 변경
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" disabled={busy} onClick={handleDelete}>
                삭제
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem closeOnClick={false} onClick={() => setMenuPhase("main")}>
                <ChevronLeftIcon />
                뒤로
              </DropdownMenuItem>
              {otherCategories.length === 0 ? (
                <p className="px-4 py-3.5 text-label-m-regular text-text-subtle">이동할 다른 카테고리가 없습니다.</p>
              ) : (
                otherCategories.map((c) => (
                  <DropdownMenuItem
                    key={c.categoryId}
                    closeOnClick={false}
                    disabled={busy}
                    onClick={() => handleMoveTo(c.categoryId)}
                  >
                    <BookmarkFolderIcon color={c.colorCode} icon={c.icon ?? null} size="sm" />
                    <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  </DropdownMenuItem>
                ))
              )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {confirmOpen ? (
        <ConfirmDialog
          destructive
          title="이 장소를 북마크에서 삭제할까요?"
          description="삭제한 장소는 복구할 수 없어요."
          confirmLabel="삭제"
          isPending={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setConfirmOpen(false)}
        />
      ) : null}
    </li>
  );
}

function BookmarkPlaceThumbnail({ name, googlePlaceId }: Readonly<{ name: string; googlePlaceId: string }>) {
  const [thumbnailRef, thumbnailInViewport] = useInViewport<HTMLSpanElement>();
  const { data: imageUrl } = usePlacePhotoUrlQuery(googlePlaceId, { enabled: thumbnailInViewport });
  const { visibleUrl, markUnavailable } = useVisiblePlacePhotoUrl(imageUrl);

  return (
    <span ref={thumbnailRef} className="relative size-22.5 shrink-0 overflow-hidden rounded-lg bg-fill-strong">
      {visibleUrl ? (
        <Image
          src={visibleUrl}
          alt=""
          fill
          unoptimized
          referrerPolicy="no-referrer"
          className="object-cover"
          draggable={false}
          onError={(event) =>
            handlePlacePhotoImageError({
              source: "bookmark-place-row",
              googlePlaceId,
              placeName: name,
              image: event.currentTarget,
              onPhotoUnavailable: markUnavailable,
            })
          }
        />
      ) : null}
      <span className={cn(PLAN_PLACE_CARD_TW.thumbnailMapMark, "right-2 bottom-2")} aria-hidden>
        <LocationIcon size={14} className="[&_path]:[stroke-width:1.2]" />
      </span>
    </span>
  );
}
