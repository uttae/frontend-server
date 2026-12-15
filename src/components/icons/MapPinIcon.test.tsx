// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";

import { SavedIcon } from "@/assets/icons";

import { MapPinIcon } from "./MapPinIcon";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

async function render(node: ReactNode) {
  const host = document.createElement("div");
  const root = createRoot(host);
  await act(async () => root.render(node));
  return { host, unmount: () => act(async () => root.unmount()) };
}

it("글리프를 받으면 머리의 흰 원 대신 글리프를 머리 중심에 그린다", async () => {
  const { host, unmount } = await render(<MapPinIcon size={50} glyph={SavedIcon} />);
  try {
    expect(host.querySelector("circle")).toBeNull();
    const glyph = host.querySelector("svg svg")!;
    expect(glyph.getAttribute("width")).toBe("30");
    expect(glyph.getAttribute("x")).toBe("35");
    expect(glyph.getAttribute("y")).toBe("20");
  } finally {
    await unmount();
  }
});

it("글리프가 없으면 기존 흰 원을 그대로 그린다", async () => {
  const { host, unmount } = await render(<MapPinIcon size={50} />);
  try {
    expect(host.querySelector("svg svg")).toBeNull();
    const circle = host.querySelector("circle")!;
    expect([circle.getAttribute("cx"), circle.getAttribute("cy"), circle.getAttribute("r")]).toEqual([
      "50",
      "35",
      "15",
    ]);
  } finally {
    await unmount();
  }
});
