"use client";

import { toast } from "sonner";
import { useRef, useState } from "react";

import { messageForBookmarkCategorySaveError } from "@/lib/api/errors";
import { PlusIcon } from "@/assets/icons";
import { ConfirmDialog } from "@/components/settings/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AnalyticsEvents, trackAnalyticsEvent } from "@/lib/analytics/track";
import { pickUniqueUntitledBookmarkCategoryName } from "@/lib/bookmark-untitled-category-name";
import { nextBookmarkFolderColor } from "@/lib/bookmarks/bookmark-folder-form";
import {
  useAllRoomBookmarks,
  useBookmarkCategories,
  useCreateBookmarkCategory,
  useDeleteBookmarkCategory,
  useUpdateBookmarkCategory,
} from "@/hooks/useRooms";
import { useSessionStore } from "@/stores/session-store";
import type { BookmarkFolder, BookmarkFolderIconName } from "@/types/bookmark";
import { useBookmarkFolders } from "../context";
import { AddBookmarkModal } from "./AddBookmarkModal";
import { BookmarkEmptyState } from "./BookmarkEmptyState";
import { BookmarkFolderCard } from "./BookmarkFolderCard";
import { BookmarkPageHeader } from "./BookmarkPageHeader";

const FOLDER_GRID_CLASS = "grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-3 mobile:gap-5";

export function BookmarkFoldersView() {
  const roomId = useSessionStore((s) => s.currentRoomId);
  const { folders } = useBookmarkFolders();
  useAllRoomBookmarks(roomId);
  const { isPending, isLoadingError, error, refetch } = useBookmarkCategories(roomId);
  const { mutate: createCategory, isPending: isCreating } = useCreateBookmarkCategory();
  const { mutate: deleteCategory, isPending: isDeleting, variables: deleteVariables } = useDeleteBookmarkCategory();
  const [folderToDelete, setFolderToDelete] = useState<{
    categoryId: number;
    title: string;
  } | null>(null);
  const { mutate: updateCategory, isPending: isUpdating, variables: updateVariables } = useUpdateBookmarkCategory();

  const [modalOpen, setModalOpen] = useState(false);
  const [modalKey, setModalKey] = useState(0);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingFolder, setEditingFolder] = useState<BookmarkFolder | null>(null);
  const [folderFormError, setFolderFormError] = useState<string | null>(null);
  const menuTriggerRef = useRef<HTMLElement | null>(null);

  const openCreate = () => {
    setFolderFormError(null);
    setModalKey((k) => k + 1);
    setModalMode("create");
    setEditingFolder(null);
    setModalOpen(true);
  };

  const openEdit = (folder: BookmarkFolder) => {
    setFolderFormError(null);
    setModalKey((k) => k + 1);
    setModalMode("edit");
    setEditingFolder(folder);
    setModalOpen(true);
  };

  const handleSave = ({ title, color, icon }: { title: string; color: string; icon: BookmarkFolderIconName }) => {
    if (!roomId) return;
    setFolderFormError(null);
    if (modalMode === "edit" && editingFolder) {
      const categoryId = Number.parseInt(editingFolder.id, 10);
      if (!Number.isFinite(categoryId)) return;
      const peerTitles = folders.filter((f) => f.id !== editingFolder.id).map((f) => f.title);
      const resolvedName = title.trim() ? title.trim() : pickUniqueUntitledBookmarkCategoryName(peerTitles);
      updateCategory(
        { roomId, categoryId, name: resolvedName, colorCode: color, icon },
        {
          onSuccess: () => {
            setModalOpen(false);
            setEditingFolder(null);
          },
          onError: (e) => {
            setFolderFormError(messageForBookmarkCategorySaveError(e, "북마크를 수정하지 못했습니다."));
          },
        },
      );
      return;
    }
    const resolvedName = title.trim()
      ? title.trim()
      : pickUniqueUntitledBookmarkCategoryName(folders.map((f) => f.title));
    createCategory(
      { roomId, name: resolvedName, colorCode: color, icon },
      {
        onSuccess: () => {
          trackAnalyticsEvent(AnalyticsEvents.createBookmarkFolder, {
            room_id: roomId,
          });
          setModalOpen(false);
        },
        onError: (e) => {
          setFolderFormError(messageForBookmarkCategorySaveError(e, "북마크를 추가하지 못했습니다."));
        },
      },
    );
  };

  const handleDelete = (folder: BookmarkFolder) => {
    if (!roomId) return;
    const categoryId = Number.parseInt(folder.id, 10);
    if (!Number.isFinite(categoryId)) return;

    setFolderToDelete({ categoryId, title: folder.title });
  };

  const handleConfirmDelete = () => {
    if (!roomId || !folderToDelete) return;
    deleteCategory(
      { roomId, categoryId: folderToDelete.categoryId },
      {
        onSuccess: () => {
          setFolderToDelete(null);
          toast.success("북마크 목록을 삭제했어요.");
        },
      },
    );
  };

  const isRowDeleting = (folderId: string) =>
    isDeleting && deleteVariables != null && String(deleteVariables.categoryId) === folderId;

  const isRowUpdating = (folderId: string) =>
    isUpdating && updateVariables != null && String(updateVariables.categoryId) === folderId;

  const rowMenuBusy = (folderId: string) => isRowDeleting(folderId) || isRowUpdating(folderId);

  const createAction = (
    <Button tone="brand" size="sm" disabled={isPending || isCreating || isUpdating} onClick={openCreate}>
      <PlusIcon data-icon="inline-start" />새 북마크
    </Button>
  );

  if (!roomId) {
    return <BookmarkPageHeader />;
  }

  if (isPending) {
    return (
      <div className="flex flex-col">
        <BookmarkPageHeader action={createAction} />
        <BookmarkFolderGridSkeleton />
      </div>
    );
  }

  if (isLoadingError) {
    return (
      <div className="flex flex-col">
        <BookmarkPageHeader />
        <div className="space-y-3 py-10 text-center">
          <p className="text-body-m-regular mobile:text-body-s-regular text-primary">
            {error instanceof Error ? error.message : "목록을 불러오지 못했습니다."}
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

  return (
    <div className="flex flex-1 flex-col pb-5">
      <BookmarkPageHeader action={createAction} />

      {folders.length === 0 ? (
        <BookmarkEmptyState />
      ) : (
        <ul data-bookmark-folder-grid className={FOLDER_GRID_CLASS}>
          {folders.map((folder, index) => (
            <li key={folder.id} className="min-w-0">
              <BookmarkFolderCard
                folder={folder}
                index={index}
                menuDisabled={rowMenuBusy(folder.id)}
                onEdit={() => openEdit(folder)}
                onDelete={() => handleDelete(folder)}
                onMenuOpen={(trigger) => {
                  menuTriggerRef.current = trigger;
                }}
              />
            </li>
          ))}
        </ul>
      )}

      {modalOpen && (
        <AddBookmarkModal
          key={modalKey}
          mode={modalMode}
          initialFolder={editingFolder}
          busy={modalMode === "edit" ? isUpdating : isCreating}
          untitledNameHint={pickUniqueUntitledBookmarkCategoryName(
            modalMode === "edit" && editingFolder
              ? folders.filter((f) => f.id !== editingFolder.id).map((f) => f.title)
              : folders.map((f) => f.title),
          )}
          defaultColor={nextBookmarkFolderColor(folders.map((f) => f.color))}
          onClose={() => {
            setModalOpen(false);
            setEditingFolder(null);
            setFolderFormError(null);
          }}
          onSave={handleSave}
          formError={folderFormError}
          finalFocus={modalMode === "edit" ? menuTriggerRef : undefined}
        />
      )}
      {folderToDelete ? (
        <ConfirmDialog
          destructive
          title={`「${folderToDelete.title}」 북마크 목록을 삭제할까요?`}
          description="소속 북마크 항목도 함께 삭제됩니다."
          confirmLabel="삭제"
          isPending={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setFolderToDelete(null)}
        />
      ) : null}
    </div>
  );
}

function BookmarkFolderGridSkeleton() {
  return (
    <div data-bookmark-folder-grid className={FOLDER_GRID_CLASS} aria-busy="true">
      <output className="sr-only">북마크 불러오는 중</output>
      {[0, 1].map((card) => (
        <div key={card} className="grid grid-cols-1 grid-rows-[auto_59px_auto]">
          <div className="col-start-1 row-span-2 row-start-1 aspect-[353/177] rounded-t-[30px] bg-fill-subtle px-1.5 pt-1.25">
            <Skeleton className="h-full rounded-t-4xl" />
          </div>
          <div className="relative col-start-1 row-span-2 row-start-2 min-h-[125px] rounded-t-[20px] rounded-b-[24px] bg-fill-subtle pt-4.75 pl-5">
            <Skeleton className="size-9 rounded-[16px]" />
          </div>
        </div>
      ))}
    </div>
  );
}
