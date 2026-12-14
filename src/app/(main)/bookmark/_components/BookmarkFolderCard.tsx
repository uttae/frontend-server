import Image, { type StaticImageData } from "next/image";
import Link from "next/link";

import cafeCover from "@/assets/bookmark/cafe.webp";
import landmarkCover from "@/assets/bookmark/landmark.webp";
import mallCover from "@/assets/bookmark/mall.webp";
import moneyCover from "@/assets/bookmark/money.webp";
import musicCover from "@/assets/bookmark/music.webp";
import restaurantCover from "@/assets/bookmark/restaurant.webp";
import { MenuDotHorizontalIcon, TrashIcon, WriteIcon } from "@/assets/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { BOOKMARK_FOLDER_DEFAULT_ICON, type BookmarkFolder, type BookmarkFolderIconName } from "@/types/bookmark";

import { bookmarkFolderPath } from "../routes";
import { BookmarkFolderIcon } from "./BookmarkFolderIcon";
import styles from "./BookmarkFolderCard.module.css";

const COVER_BY_FOLDER_ICON: Record<BookmarkFolderIconName, StaticImageData | null> = {
  BOOKMARK: null,
  RESTAURANT: restaurantCover,
  CAFE: cafeCover,
  SHOPPING: mallCover,
  MUSIC: musicCover,
  MONEY: moneyCover,
  LANDMARK: landmarkCover,
};

const ROTATING_COVERS = [
  "/rooms/covers/desert-road.webp",
  "/rooms/covers/airplane-window.webp",
  "/rooms/covers/road-map.webp",
  "/rooms/covers/seaplane-island.webp",
  "/rooms/covers/rome-map-planning.webp",
  "/rooms/covers/travel-camera-map.webp",
  "/rooms/covers/passport-world-map.webp",
  "/rooms/covers/packed-suitcase.webp",
  "/rooms/covers/beach-reading.webp",
];

const COVER_SIZES = "(min-width: 1279px) 288px, (min-width: 768px) 40vw, 90vw";

type BookmarkFolderCardProps = {
  folder: BookmarkFolder;
  index: number;
  menuDisabled: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onMenuOpen: (trigger: HTMLElement) => void;
};

export function BookmarkFolderCard({
  folder,
  index,
  menuDisabled,
  onEdit,
  onDelete,
  onMenuOpen,
}: Readonly<BookmarkFolderCardProps>) {
  return (
    <div className="grid grid-cols-1 grid-rows-[auto_59px_auto]">
      <Link
        href={bookmarkFolderPath(folder.id)}
        className="col-start-1 row-span-3 row-start-1 grid grid-cols-1 grid-rows-subgrid rounded-t-[30px] rounded-b-[24px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div className="col-start-1 row-span-2 row-start-1 aspect-[353/177] rounded-t-[30px] bg-fill-subtle px-1.5 pt-1.25">
          <BookmarkFolderCover icon={folder.icon} index={index} />
        </div>
        <div
          className={cn(
            styles.panel,
            "col-start-1 row-span-2 row-start-2 flex min-w-0 flex-col gap-8.5 rounded-tl-[20px] rounded-b-[24px] bg-fill-subtle pt-4.75 pb-4 pl-5",
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5 pr-20">
            <BookmarkFolderIcon color={folder.color} icon={folder.icon} />
            <p className="truncate text-title-s text-text">{folder.title}</p>
          </div>
          <p className="pr-5 text-body-s-emphasis text-text-subtle">{folder.placeCount ?? 0}개의 장소</p>
        </div>
      </Link>
      <DropdownMenu
        onOpenChange={(open, { trigger }) => {
          if (open && trigger instanceof HTMLElement) onMenuOpen(trigger);
        }}
      >
        <DropdownMenuTrigger
          disabled={menuDisabled}
          aria-label="메뉴"
          className="group relative col-start-1 row-start-2 mr-3.25 cursor-pointer self-start justify-self-end rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed mobile:-my-1.5 mobile:py-1.5"
        >
          <span className="flex h-8 w-13.5 items-center justify-center rounded-full bg-fill-subtle text-icon transition-colors group-hover:bg-fill group-aria-expanded:bg-fill group-disabled:text-icon-disabled">
            <MenuDotHorizontalIcon size={20} />
          </span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem disabled={menuDisabled} onClick={onEdit}>
            <WriteIcon />
            편집
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" disabled={menuDisabled} onClick={onDelete}>
            <TrashIcon />
            삭제
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function BookmarkFolderCover({ icon, index }: Readonly<{ icon: BookmarkFolderIconName | null; index: number }>) {
  const cover =
    COVER_BY_FOLDER_ICON[icon ?? BOOKMARK_FOLDER_DEFAULT_ICON] ?? ROTATING_COVERS[index % ROTATING_COVERS.length];
  return (
    <div className="relative h-full rounded-t-4xl bg-fill-strong">
      <Image
        src={cover}
        alt=""
        fill
        sizes={COVER_SIZES}
        placeholder={typeof cover === "string" ? "empty" : "blur"}
        className="rounded-t-4xl object-cover"
      />
    </div>
  );
}
