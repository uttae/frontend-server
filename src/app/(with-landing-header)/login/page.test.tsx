import type { ImgHTMLAttributes } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: (props: ImgHTMLAttributes<HTMLImageElement>) => {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...props} />;
  },
}));

vi.mock("@/lib/google-oauth", () => ({
  buildGoogleAuthorizationUrl: vi.fn(),
  clearGoogleAgreementFlowSession: vi.fn(),
  messageForOAuthLoginErrorParam: vi.fn(),
  saveOAuthPendingSession: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => {
    throw new Promise<never>(() => {});
  },
}));

import LoginPage from "@/app/(with-landing-header)/login/page";

describe("LoginFallback", () => {
  it("renders meaningful non-interactive login HTML", () => {
    const html = renderToStaticMarkup(<LoginPage />);

    expect(html).toContain("우리 함께할 때");
    expect(html).toContain("3초 회원가입!");
    expect(html).toContain("구글로 로그인");
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('href="/terms"');
    expect(html).toMatch(/<button[^>]*disabled/);
  });
});
