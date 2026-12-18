// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import HomePage from "./page";

const state = vi.hoisted(() => ({ isMobileDevice: true }));

vi.mock("@/contexts/MobileViewContext", () => ({
  useMobileView: () => ({ isMobileDevice: state.isMobileDevice }),
}));
vi.mock("@/hooks/useRooms", () => ({
  useRoomsList: () => ({ data: { rooms: [] }, isLoading: false, isError: false, refetch: vi.fn() }),
}));
vi.mock("@/app/home/_components/RoomCard", () => ({ RoomCard: () => null }));
vi.mock("@/app/home/_components/DeleteConfirmModal", () => ({ DeleteConfirmModal: () => null }));
vi.mock("@/app/home/_components/LeaveConfirmModal", () => ({ LeaveConfirmModal: () => null }));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  state.isMobileDevice = true;
  window.matchMedia = vi.fn((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  Reflect.deleteProperty(window, "matchMedia");
});

it("places the only create-trip link inside the mobile empty state", async () => {
  await act(async () => root.render(<HomePage />));

  const links = host.querySelectorAll<HTMLAnchorElement>('a[href="/home/new"]');
  expect(links).toHaveLength(1);
  expect(host.querySelector("main")?.contains(links[0])).toBe(true);
  expect(host.textContent).toContain("아직 생성된 여행방이 없어요");
});

it("includes the room-list site footer in the mobile empty page", async () => {
  await act(async () => root.render(<HomePage />));

  const footer = host.querySelector("footer");
  expect(footer).not.toBeNull();
  expect(footer?.querySelector('nav[aria-label="정책 문서"]')).not.toBeNull();
  expect(footer?.textContent).toContain("서비스명");
});

it.each([true, false])("links the room-list banner to the feedback form (mobile=%s)", async (isMobileDevice) => {
  state.isMobileDevice = isMobileDevice;
  await act(async () => root.render(<HomePage />));

  const banner = host.querySelector<HTMLAnchorElement>('section[aria-label="배너"] a');
  const heading = host.querySelector("h1");
  expect(banner?.href).toBe("https://forms.gle/oeRxQWxF5JZ4zFsQ6");
  expect(banner?.target).toBe("_blank");
  expect(heading).not.toBeNull();
  expect(banner?.getAttribute("aria-label")).toContain("피드백 남기기");
  expect(banner?.compareDocumentPosition(heading!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});
