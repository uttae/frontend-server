import Link from "next/link";

import { MainPageHeader } from "@/components/layout/MainPageHeader";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BookmarkFolder } from "@/types/bookmark";

import { BOOKMARK_LIST_PATH } from "../routes";

export function BookmarkFolderDetailHeader({ folder }: Readonly<{ folder?: BookmarkFolder }>) {
  return (
    <MainPageHeader
      title={folder?.title}
      description={folder ? `${folder.placeCount ?? 0}개의 장소` : undefined}
      action={
        <Link href={BOOKMARK_LIST_PATH} className={cn(buttonVariants({ variant: "outline", tone: "brand", size: "sm" }), "mobile:hidden")}>
          목록으로 돌아가기
        </Link>
      }
    />
  );
}
