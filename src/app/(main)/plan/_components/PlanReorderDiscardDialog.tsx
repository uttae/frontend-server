"use client";

import { ConfirmDialog } from "@/components/settings/ConfirmDialog";

export type PlanReorderDiscard = { kind: "switch-day"; scheduleId: number } | { kind: "leave"; proceed: () => void };

const COPY: Record<PlanReorderDiscard["kind"], { description?: string; confirmLabel: string }> = {
  "switch-day": { description: "다른 일차로 넘어갈까요?", confirmLabel: "넘어가기" },
  leave: { confirmLabel: "나가기" },
};

export function PlanReorderDiscardDialog({
  discard,
  onConfirm,
  onCancel,
}: Readonly<{
  discard: PlanReorderDiscard;
  onConfirm: () => void;
  onCancel: () => void;
}>) {
  const { description, confirmLabel } = COPY[discard.kind];
  return (
    <ConfirmDialog
      destructive
      title="변경된 내용이 저장되지 않습니다."
      description={description}
      cancelLabel="계속 편집"
      confirmLabel={confirmLabel}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
