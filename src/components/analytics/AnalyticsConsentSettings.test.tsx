import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  useRouter: () => ({ push: vi.fn() }),
}));

import {
  AnalyticsConsentSettingsView,
  getAnalyticsConsentResultMessage,
} from "@/components/analytics/AnalyticsConsentSettings";

describe("getAnalyticsConsentResultMessage", () => {
  it.each([
    [{ persisted: true, state: "granted" }, "분석 쿠키를 허용했습니다."],
    [{ persisted: true, state: "denied" }, "분석 쿠키를 거부했습니다."],
    [
      { persisted: false, state: "granted" },
      "선택은 현재 탭에 적용했지만 브라우저에 저장하지 못했습니다. 새로고침 후 다시 선택해 주세요.",
    ],
    [
      { persisted: false, state: "denied" },
      "선택은 현재 탭에 적용했지만 브라우저에 저장하지 못했습니다. 새로고침 후 다시 선택해 주세요.",
    ],
  ] as const)("maps %o to its settings message", (result, message) => {
    expect(getAnalyticsConsentResultMessage(result)).toBe(message);
  });
});

describe("AnalyticsConsentSettingsView", () => {
  it.each(["pending", "granted", "denied"] as const)("renders %s state accessibly", (consent) => {
    const html = renderToStaticMarkup(
      <AnalyticsConsentSettingsView
        consent={consent}
        draft={consent}
        onSave={vi.fn()}
        onCancel={vi.fn()}
        message=""
        onGrant={vi.fn()}
        onDeny={vi.fn()}
      />,
    );

    expect(html).not.toContain("저장을 누르면");
    expect(html).not.toContain("허용 안 함");
    expect(html).not.toMatch(/>허용<|>거부</);
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('aria-live="polite"');
    expect(html.includes("아직 저장된 선택이 없습니다.")).toBe(consent === "pending");
    expect(html).toContain('role="switch"');
    expect(html).toContain(`aria-checked="${consent === "granted"}"`);
  });

  it("announces a persistence failure without hiding the selected state", () => {
    const message = "선택은 현재 탭에 적용했지만 브라우저에 저장하지 못했습니다.";
    const html = renderToStaticMarkup(
      <AnalyticsConsentSettingsView
        consent="denied"
        draft="denied"
        onSave={vi.fn()}
        onCancel={vi.fn()}
        message={message}
        onGrant={vi.fn()}
        onDeny={vi.fn()}
      />,
    );

    expect(html).toContain(message);
    expect(html).toContain('aria-checked="false"');
  });
});

it("preserves the policy destination and all consent notice meanings in a disclosure", () => {
  const html = renderToStaticMarkup(
    <AnalyticsConsentSettingsView
      consent="pending"
      draft="pending"
      message=""
      onSave={vi.fn()}
      onCancel={vi.fn()}
      onGrant={vi.fn()}
      onDeny={vi.fn()}
    />,
  );
  expect(html).toContain("<details");
  expect(html).not.toContain("쿠키 사용 안내");
  expect(html.match(/자세히 보기/g)).toHaveLength(1);
  expect(html).toContain("허용하면 서비스 이용 흐름과 기능 사용 통계를 수집합니다.");
  expect(html).toContain("거부하거나 철회하면 Google Analytics 추적을 중단하고 브라우저의 분석 쿠키를 삭제합니다.");
  expect(html).toContain('href="/privacy"');
});
