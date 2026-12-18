"use client";

import { useCallback, useEffect, useEffectEvent, useId, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { MapSearchIcon } from "@/components/map/MapSearchIcon";
import { SearchIcon } from "@/assets/icons";
import { SearchBar, SearchBarBack, SearchBarClear, SearchBarIcon, SearchBarInput } from "@/components/ui/search-bar";
import { AutocompleteSearchSession, MAP_AUTOCOMPLETE_DEBOUNCE_MS } from "@/lib/places/autocomplete-session";
import {
  PlaceSessionError,
  type PlacePrediction,
  type PlaceSession,
  type PredictionText,
} from "@/lib/api/place-sessions";
import type { SearchConfirmation } from "@/lib/places/search-session";
import { useDesktopMapSearchStore } from "@/stores/desktop-map-search-store";
import { useMapCenterStore } from "@/stores/map-center-store";
import { cn } from "@/lib/utils";

export type MapPlaceSearchInputProps = Readonly<{
  onConfirm: (confirmation: SearchConfirmation) => Promise<boolean>;
  onInvalidate: () => void;
  onClear: () => void;
  scopeKey: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  mobile?: boolean;
  collapsible?: boolean;
  initialQuery?: string;
  active?: boolean;
  autoConfirm?: boolean;
  onQueryChange?: (query: string) => void;
  onBack?: () => void;
  backLabel?: string;
}>;
type Suggestions = {
  query: string;
  items: PlacePrediction[];
  session: PlaceSession | null;
  status: "done" | "error";
  error?: string;
};

const INPUT_STYLES = {
  mobile: {
    container: "flex min-h-0 w-full flex-col",
    form: "shrink-0 px-5 pb-2 pt-4",
  },
  desktop: {
    container: "w-[353px] max-w-full",
    form: undefined,
  },
} as const;

export function MapPlaceSearchInput({
  onConfirm,
  onInvalidate,
  onClear,
  scopeKey,
  inputRef,
  mobile = false,
  collapsible = false,
  initialQuery = "",
  active: enabled = true,
  autoConfirm = false,
  onQueryChange,
  onBack,
  backLabel = "지도로 돌아가기",
}: MapPlaceSearchInputProps) {
  const mapCenter = useMapCenterStore((s) => s.mapCenter);
  const [expanded, setExpanded] = useState(!collapsible || Boolean(initialQuery));
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [value, setValue] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<Suggestions | null>(null);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(Boolean(initialQuery));
  const autoQuery = useRef(autoConfirm ? initialQuery : null);
  const [pending, setPending] = useState(false);
  const generation = useRef(0);
  const token = useRef<AutocompleteSearchSession | null>(null);
  const confirmGeneration = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listId = useId();
  const ownRef = useRef<HTMLInputElement>(null);
  const fieldRef = inputRef ?? ownRef;
  const containerRef = useRef<HTMLDivElement>(null);
  const currentScope = useRef(scopeKey);
  const setFocusInput = useDesktopMapSearchStore((s) => s.setFocusInput);
  const calloutRequest = useDesktopMapSearchStore((s) => s.calloutRequest);
  const clearCallout = useDesktopMapSearchStore((s) => s.clearCallout);
  const collapse = useCallback(() => {
    setExpanded(false);
    clearCallout();
  }, [clearCallout]);

  useEffect(() => {
    if (!collapsible) return;
    setFocusInput(() => {
      flushSync(() => setExpanded(true));
      fieldRef.current?.focus();
    });
    return () => setFocusInput(null);
  }, [collapsible, fieldRef, setFocusInput]);

  useEffect(() => {
    if (!collapsible || mobile || !expanded || value.trim()) return;
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) collapse();
    };
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [collapsible, mobile, expanded, value, collapse]);

  function cancel() {
    generation.current += 1;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }
  const invalidateScope = useEffectEvent(() => {
    cancel();
    token.current?.abandon();
    token.current = null;
    confirmGeneration.current = null;
    setValue("");
    setExpanded(!collapsible);
    setSuggestions(null);
    setActive(-1);
    setOpen(false);
    setPending(false);
  });
  useEffect(() => {
    if (currentScope.current !== scopeKey) {
      currentScope.current = scopeKey;
      invalidateScope();
    }
    return () => {
      cancel();
      token.current?.abandon();
      token.current = null;
    };
  }, [scopeKey]);

  function schedule(query: string) {
    cancel();
    setSuggestions(null);
    setActive(-1);
    if (!query.trim() || !mapCenter || !enabled) return;
    const requestGeneration = generation.current;
    timer.current = setTimeout(() => {
      token.current ??= new AutocompleteSearchSession();
      const flow = token.current;
      void flow
        .suggest(query.trim(), mapCenter, () => requestGeneration === generation.current)
        .then(
          (result) => {
            if (result && requestGeneration === generation.current)
              setSuggestions({ query, ...result, status: "done" });
          },
          (error: unknown) => {
            if (requestGeneration === generation.current) {
              flow.abandon();
              token.current = null;
              setSuggestions({
                query,
                items: [],
                session: null,
                status: "error",
                error: error instanceof PlaceSessionError ? error.message : undefined,
              });
            }
          },
        );
    }, MAP_AUTOCOMPLETE_DEBOUNCE_MS);
  }
  const retryReady = useEffectEvent(() => {
    if (value.trim() && open) schedule(value);
  });
  useEffect(() => {
    if (mapCenter && enabled) retryReady();
  }, [mapCenter, enabled]);
  useEffect(() => {
    if (!enabled) {
      cancel();
      token.current?.abandon();
      token.current = null;
      setSuggestions(null);
    }
  }, [enabled]);

  function update(query: string) {
    autoQuery.current = null;
    if (query.trim()) onInvalidate();
    else onClear();
    setValue(query);
    onQueryChange?.(query);
    setOpen(Boolean(query.trim()));
    confirmGeneration.current = null;
    setPending(false);
    if (!query.trim()) {
      token.current?.abandon();
      token.current = null;
    }
    schedule(query);
  }
  async function confirm(index: number) {
    if (!value.trim() || confirmGeneration.current !== null) return;
    const ready = suggestions?.query === value && suggestions.status === "done" ? suggestions : null;
    const prediction = index > 0 ? ready?.items[index - 1] : undefined;
    if (index > 0 && !prediction) return;
    const requestSession = prediction ? (ready?.session ?? null) : null;
    if (requestSession && requestSession.expiresAt <= Date.now()) {
      token.current?.abandon();
      token.current = null;
      schedule(value);
      return;
    }
    cancel();
    const requestGeneration = generation.current;
    confirmGeneration.current = requestGeneration;
    token.current?.abandon();
    token.current = null;
    setPending(true);
    setOpen(false);
    fieldRef.current?.blur();
    try {
      const success = await onConfirm({
        query: value.trim(),
        kind: index > 0 ? "specific" : "whole",
        prediction,
        session: requestSession,
        generation: requestGeneration,
      });
      if (success && !mobile && generation.current === requestGeneration) {
        const confirmedValue =
          index > 0 ? (prediction?.structuredFormat?.mainText?.text ?? prediction?.text?.text ?? value) : value;
        setValue(confirmedValue);
        setSuggestions(null);
        setActive(-1);
        autoQuery.current = null;
        onQueryChange?.(confirmedValue);
      }
    } finally {
      if (generation.current === requestGeneration) {
        setPending(false);
        confirmGeneration.current = null;
      }
    }
  }
  const confirmInitial = useEffectEvent(() => {
    if (autoQuery.current && autoQuery.current === value && suggestions?.query === value) {
      autoQuery.current = null;
      void confirm(-1);
    }
  });
  useEffect(() => {
    confirmInitial();
  }, [suggestions]);
  const rows = suggestions?.query === value ? suggestions.items : [];
  const showDropdown = open && Boolean(value.trim());
  const showCallout = collapsible && !mobile && calloutRequest > 0;
  const appearance = INPUT_STYLES[mobile ? "mobile" : "desktop"];
  if (collapsible && !expanded)
    return (
      <button
        ref={triggerRef}
        type="button"
        aria-label="장소 검색 열기"
        onClick={() => {
          flushSync(() => setExpanded(true));
          fieldRef.current?.focus();
        }}
        className="flex size-[46px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary shadow-[0_2px_10px_#0000001a] hover:bg-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <MapSearchIcon name="search-white" size={20} />
      </button>
    );
  return (
    <div ref={containerRef} className={cn("relative", appearance.container)}>
      <form
        className={appearance.form}
        onSubmit={(event) => {
          event.preventDefault();
          void confirm(active);
        }}
      >
        <SearchBar shape={mobile ? "pill" : "rounded"}>
          {onBack ? (
            <SearchBarBack aria-label={backLabel} onClick={onBack} />
          ) : (
            <SearchBarIcon>
              <SearchIcon size={20} />
            </SearchBarIcon>
          )}
          <SearchBarInput
            ref={fieldRef}
            type="search"
            role="combobox"
            aria-label="장소 검색어"
            aria-expanded={showDropdown}
            aria-controls={listId}
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            aria-autocomplete="list"
            aria-busy={pending}
            value={value}
            onChange={(event) => update(event.target.value)}
            onFocus={() => {
              setOpen(Boolean(value.trim()));
              if (!token.current && confirmGeneration.current === null && value.trim()) schedule(value);
            }}
            onBlur={(event) => {
              if (
                confirmGeneration.current !== null ||
                containerRef.current?.contains(event.relatedTarget as Node | null)
              )
                return;
              cancel();
              token.current?.abandon();
              token.current = null;
              setSuggestions(null);
              onInvalidate();
              setOpen(false);
              if (collapsible && !mobile && !value.trim()) collapse();
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setOpen(true);
                setActive((previous) => Math.min(rows.length, previous + 1));
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((previous) => Math.max(0, previous - 1));
              }
              if (event.key === "Enter") {
                event.preventDefault();
                void confirm(active);
              }
              if (event.key === "Escape") {
                cancel();
                token.current?.abandon();
                token.current = null;
                setSuggestions(null);
                onInvalidate();
                setOpen(false);
                if (collapsible && !value.trim()) {
                  flushSync(() => collapse());
                  triggerRef.current?.focus();
                }
              }
            }}
            placeholder="장소 검색"
            autoComplete="off"
            className="peer"
          />
          {value ? (
            <SearchBarClear
              aria-label="검색어 지우기"
              onClick={() => {
                update("");
                if (mobile) fieldRef.current?.focus();
                else fieldRef.current?.blur();
              }}
              className={cn(!mobile && "peer-focus:hidden")}
            />
          ) : null}
        </SearchBar>
      </form>
      {showCallout ? <SearchCallout key={calloutRequest} onFinish={clearCallout} /> : null}
      {showDropdown ? (
        <SearchSuggestions
          listId={listId}
          active={active}
          value={value}
          rows={rows}
          suggestions={suggestions}
          mobile={mobile}
          onConfirm={confirm}
          onActiveChange={setActive}
        />
      ) : null}
    </div>
  );
}
function SearchCallout({ onFinish }: Readonly<{ onFinish: () => void }>) {
  return (
    <p
      role="status"
      onAnimationEnd={onFinish}
      className="pointer-events-none absolute left-0 top-[calc(100%+12px)] whitespace-nowrap rounded-lg bg-primary px-3.5 py-2.25 text-caption-l-emphasis text-text-inverse shadow-[0_6px_16px_rgb(1_131_255/0.28)] before:absolute before:left-[22px] before:top-[-5px] before:size-2.5 before:rotate-45 before:rounded-[2px] before:bg-inherit before:content-[''] motion-safe:animate-search-callout motion-reduce:animate-search-callout-fade"
    >
      여기서 장소를 찾아 북마크에 저장하세요
    </p>
  );
}

function SearchSuggestions({
  listId,
  active,
  value,
  rows,
  suggestions,
  mobile,
  onConfirm,
  onActiveChange,
}: Readonly<{
  listId: string;
  active: number;
  value: string;
  rows: PlacePrediction[];
  suggestions: Suggestions | null;
  mobile: boolean;
  onConfirm: (index: number) => Promise<void>;
  onActiveChange: (index: number) => void;
}>) {
  const iconSize = 20;
  return (
    <ul
      id={listId}
      role="listbox"
      aria-label="검색 추천"
      className={cn(
        "bg-fill-subtle",
        mobile
          ? "min-h-0 overflow-y-auto overscroll-contain"
          : "absolute inset-x-0 top-full mt-1 max-h-[calc(100dvh-96px)] overflow-y-auto rounded-lg border border-border",
      )}
    >
      <SuggestionRow
        id={`${listId}-0`}
        active={active === 0}
        iconSize={iconSize}
        title={`'${value.trim()}' 모든 결과보기`}
        onClick={() => void onConfirm(0)}
        onMouseMove={() => onActiveChange(0)}
      />
      {rows.map((prediction, index) => (
        <SuggestionRow
          key={prediction.placeId}
          id={`${listId}-${index + 1}`}
          active={active === index + 1}
          iconSize={iconSize}
          title={
            prediction.structuredFormat?.mainText?.text != null ? prediction.structuredFormat.mainText : prediction.text
          }
          subtitle={prediction.structuredFormat?.secondaryText?.text ?? undefined}
          onClick={() => void onConfirm(index + 1)}
          onMouseMove={() => onActiveChange(index + 1)}
          place
        />
      ))}
      {suggestions?.status === "error" ? (
        <li className="px-3.5 py-3 text-caption-m-regular text-text-subtle">
          <output>{suggestions.error ?? "검색 추천을 불러오지 못했어요. 다시 입력해주세요."}</output>
        </li>
      ) : null}
    </ul>
  );
}

function SuggestionRow({
  id,
  title,
  subtitle,
  active,
  onClick,
  onMouseMove,
  place = false,
  iconSize,
}: Readonly<{
  id: string;
  title: string | PredictionText | null;
  subtitle?: string;
  active: boolean;
  onClick: () => void;
  onMouseMove: () => void;
  place?: boolean;
  iconSize: number;
}>) {
  return (
    <li
      role="option"
      id={id}
      aria-selected={active}
      className={cn("h-14 border-b-[0.5px] border-border-subtle last:border-b-0", active && "bg-fill")}
    >
      <button
        type="button"
        tabIndex={-1}
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClick}
        onMouseMove={onMouseMove}
        className="flex h-full w-full cursor-pointer items-center gap-2.5 pl-3.5 pr-4 text-left transition-colors active:bg-fill-strong focus-visible:outline-none"
      >
        <MapSearchIcon name={place ? "location" : "search"} size={iconSize} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-body-s-emphasis text-text">
            {typeof title === "string" ? title : <HighlightedText value={title} />}
          </span>
          {subtitle ? <span className="truncate text-caption-m-regular text-text-subtle">{subtitle}</span> : null}
        </span>
      </button>
    </li>
  );
}

function HighlightedText({ value }: Readonly<{ value: PredictionText | null }>) {
  if (!value?.text) return null;
  const segments: { id: string; text: string; highlighted: boolean }[] = [];
  for (const [offset, point] of Array.from(value.text).entries()) {
    const highlighted =
      value.matches?.some((match) => offset >= match.startOffset && offset < match.endOffset) ?? false;
    const previous = segments.at(-1);
    if (previous?.highlighted === highlighted) {
      previous.text += point;
    } else {
      segments.push({ id: `${value.text}:${offset}`, text: point, highlighted });
    }
  }
  return segments.map((segment) =>
    segment.highlighted ? (
      <mark key={segment.id} className="bg-transparent font-semibold text-inherit">
        {segment.text}
      </mark>
    ) : (
      segment.text
    ),
  );
}
