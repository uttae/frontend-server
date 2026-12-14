export const MOBILE_MAP_PATH = "/map";
export const CHAT_PATH = "/chat";

export function isPlanPathname(pathname: string): boolean {
  return pathname === "/plan" || pathname.startsWith("/plan/");
}

export function isMobileMapPathname(pathname: string): boolean {
  return pathname === MOBILE_MAP_PATH;
}

export function isChatPathname(pathname: string): boolean {
  return pathname === CHAT_PATH;
}

export function mobileScheduleHref(pathname: string): string {
  return isPlanPathname(pathname) ? pathname : "/plan";
}

export const MAP_ROUTE_VIEW = "route";

export function buildMapRouteHref(day: number, itemId?: number | null): string {
  const params = new URLSearchParams({ view: MAP_ROUTE_VIEW, day: String(day) });
  if (typeof itemId === "number") params.set("item", String(itemId));
  return `${MOBILE_MAP_PATH}?${params.toString()}`;
}

type SearchParamsReader = { get: (name: string) => string | null };

function positiveInt(raw: string | null): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function readMapRouteParams(searchParams: SearchParamsReader): {
  active: boolean;
  day: number;
  itemId: number | null;
} {
  return {
    active: searchParams.get("view") === MAP_ROUTE_VIEW,
    day: positiveInt(searchParams.get("day")) ?? 1,
    itemId: positiveInt(searchParams.get("item")),
  };
}

export const MAP_EDIT_VIEW = "edit";

export function buildMapEditHref(scheduleId: number): string {
  const params = new URLSearchParams({ view: MAP_EDIT_VIEW, scheduleId: String(scheduleId) });
  return `${MOBILE_MAP_PATH}?${params.toString()}`;
}

export function readMapEditParams(searchParams: SearchParamsReader): { active: boolean; scheduleId: number | null } {
  return {
    active: searchParams.get("view") === MAP_EDIT_VIEW,
    scheduleId: positiveInt(searchParams.get("scheduleId")),
  };
}

export function legacyPlanViewPath(view: string | null): string | null {
  if (view === "map") return MOBILE_MAP_PATH;
  if (view === "chat") return CHAT_PATH;
  return null;
}
