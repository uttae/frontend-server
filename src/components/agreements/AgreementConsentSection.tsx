"use client";

import { ChevronRightIcon } from "@/assets/icons";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { useCurrentAgreements } from "@/hooks/useCurrentAgreements";
import { createAgreementConsentSchema } from "@/lib/agreements/consent";
import { agreementPathForType } from "@/lib/agreements/paths";

export type AgreementConsentState = {
  isLoading: boolean;
  isError: boolean;
  canProceed: boolean;
};

const FIELD_CLASS_NAME = "flex flex-col gap-5 rounded-md bg-fill-subtle p-5 ring-1 ring-icon-subtle ring-inset";

type Props = {
  onStateChange: (state: AgreementConsentState) => void;
};

export function AgreementConsentSection({ onStateChange }: Props) {
  const { data, isPending, isError, error, refetch } = useCurrentAgreements();
  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const [acceptedIds, setAcceptedIds] = useState<Set<string>>(() => new Set());
  const itemIds = useMemo(() => items.map((item) => `${item.type}:${item.version}`), [items]);
  const allAccepted = createAgreementConsentSchema(itemIds).safeParse([...acceptedIds]).success;
  const canProceed = !isPending && !isError && allAccepted;

  useEffect(() => {
    onStateChange({
      isLoading: isPending,
      isError,
      canProceed,
    });
  }, [isPending, isError, canProceed, onStateChange]);

  const toggleAll = (accepted: boolean) => {
    setAcceptedIds(accepted ? new Set(itemIds) : new Set());
  };

  const toggleItem = (id: string, accepted: boolean) => {
    setAcceptedIds((current) => {
      const next = new Set(current);
      if (accepted) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  if (isPending) {
    return (
      <div role="status" aria-label="약관 불러오는 중" className={FIELD_CLASS_NAME}>
        <Skeleton className="h-7 w-40" />
        <div className="h-px bg-border-subtle" />
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-6" />
          <Skeleton className="h-6" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Alert tone="brand" size="lg" className="self-stretch">
        <AlertTitle>약관을 불러오지 못했습니다</AlertTitle>
        <AlertDescription>{error instanceof Error ? error.message : "잠시 후 다시 시도해 주세요."}</AlertDescription>
        <AlertAction>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-label-l-regular mobile:text-label-m-regular text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
          >
            다시 시도
          </button>
        </AlertAction>
      </Alert>
    );
  }

  if (items.length === 0) {
    return (
      <Alert size="lg" role="status" className="self-stretch">
        <AlertDescription>현재 동의할 약관 정보를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className={FIELD_CLASS_NAME}>
      <label className="flex cursor-pointer items-center gap-2">
        <Checkbox size="sm" checked={allAccepted} onCheckedChange={toggleAll} />
        <span className="text-body-l-emphasis text-text">필수 약관 전체 동의</span>
      </label>
      <div className="h-px bg-border-subtle" />
      <ul className="flex flex-col gap-2.5">
        {items.map((item) => {
          const id = `${item.type}:${item.version}`;
          return (
            <li key={id} className="flex items-center gap-2">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                <Checkbox
                  size="sm"
                  checked={acceptedIds.has(id)}
                  onCheckedChange={(checked) => toggleItem(id, checked)}
                />
                <span className="flex min-w-0 gap-0.5 text-body-m-regular">
                  <span className="truncate text-text">{item.title}</span>
                  <span aria-hidden className="text-status-negative">
                    *
                  </span>
                  <span className="sr-only">(필수)</span>
                </span>
              </label>
              <Link
                href={agreementPathForType(item.type)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex shrink-0 items-center text-body-s-regular text-text-subtle hover:text-text focus-visible:outline-2 focus-visible:outline-primary"
              >
                자세히 보기
                <ChevronRightIcon size={20} className="text-icon-subtle" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
