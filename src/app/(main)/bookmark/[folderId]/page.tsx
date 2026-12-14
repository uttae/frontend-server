"use client";

import { useParams, notFound } from "next/navigation";
import { useMemo } from "react";
import { SetSectionMaxWidth } from "@/contexts/SectionWidthContext";
import { useBookmarkCategories } from "@/hooks/useRooms";
import { useSessionStore } from "@/stores/session-store";
import { useBookmarkFolders } from "../context";
import { BookmarkFolderDetailHeader } from "../_components/BookmarkFolderDetailHeader";
import { BOOKMARK_LIST_SCROLL_CLASS, BookmarkFolderDetailView } from "../_components/BookmarkFolderDetailView";
import { BookmarkListSkeleton } from "../_components/BookmarkListSkeleton";

function FolderDetailSkeleton() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <SetSectionMaxWidth value="s1" />
      <BookmarkFolderDetailHeader />
      <div className={BOOKMARK_LIST_SCROLL_CLASS}>
        <BookmarkListSkeleton />
      </div>
    </div>
  );
}

export default function BookmarkFolderDetailPage() {
  const params = useParams();
  const folderId = typeof params.folderId === "string" ? params.folderId : "";
  const roomId = useSessionStore((state) => state.currentRoomId);
  const { data, isPending, isError, error, refetch } = useBookmarkCategories(roomId);
  const { folders } = useBookmarkFolders();

  const folder = useMemo(() => folders.find((f) => f.id === folderId), [folders, folderId]);

  if (!roomId || isPending || (!data && !isError)) {
    return <FolderDetailSkeleton />;
  }

  if (isError && !data) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <SetSectionMaxWidth value="s1" />
        <div className="space-y-3 py-10 text-center">
          <p className="text-body-m-regular mobile:text-body-s-regular text-primary">
            {error instanceof Error ? error.message : "북마크 폴더를 불러오지 못했습니다."}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer text-label-l-regular mobile:text-label-m-regular font-medium text-neutral-900 underline"
          >
            다시 시도
          </button>
        </div>
      </div>
    );
  }

  if (!folderId || !folder) {
    notFound();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col pb-5">
      <SetSectionMaxWidth value="s1" />
      <BookmarkFolderDetailView folder={folder} />
    </div>
  );
}
