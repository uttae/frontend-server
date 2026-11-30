"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, type ReactNode, useState } from "react";

import { CloseIcon } from "@/assets/icons";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AGREEMENT_PUBLIC_PATH } from "@/lib/agreements/paths";
import {
  buildGoogleAuthorizationUrl,
  clearGoogleAgreementFlowSession,
  messageForOAuthLoginErrorParam,
  saveOAuthPendingSession,
} from "@/lib/google-oauth";

function GoogleMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden xmlns="http://www.w3.org/2000/svg">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function GoogleLoginButton({ disabled, onClick }: { disabled?: boolean; onClick?: () => void }) {
  return (
    <div className="relative">
      <div className="absolute bottom-full left-1/2 mb-1 flex -translate-x-1/2 flex-col items-center motion-safe:animate-bubble-float">
        <span className="rounded-md bg-[var(--gray-900)] px-3 py-2 text-label-xs-emphasis whitespace-nowrap text-text-inverse">
          3초 회원가입!
        </span>
        <svg
          aria-hidden
          width="10.3926"
          height="9"
          viewBox="0 0 10.3926 9"
          className="text-[var(--gray-900)]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M10.3926 0L5.19629 9L0 0H10.3926Z" fill="currentColor" />
        </svg>
      </div>
      <Button variant="weak" disabled={disabled} onClick={onClick} className="min-h-15 w-full gap-3 rounded-[12px]">
        <GoogleMark className="size-6" />
        구글로 로그인
      </Button>
    </div>
  );
}

function LoginShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center bg-fill px-2.5 max-md:px-5 mobile:px-5">
      <div className="flex w-[503px] max-w-full flex-col gap-6 rounded-[24px] bg-fill-subtle pt-5 shadow-[0_1px_4px_rgba(0,0,0,0.05)] max-md:w-full mobile:w-full">
        <div className="flex justify-end px-6">
          <Link
            href="/"
            aria-label="우때 홈으로 돌아가기"
            className="-m-2.5 grid size-11 place-items-center text-icon-subtle focus-visible:outline-2 focus-visible:outline-primary"
          >
            <CloseIcon />
          </Link>
        </div>
        <div className="flex flex-col items-center gap-20 pb-16 text-center max-md:pb-12 mobile:pb-12">
          <div className="flex flex-col items-center gap-6">
            <div className="pl-1.5">
              <Image
                src="/landing/figma/symbol.svg"
                alt="우때 로고"
                width={30}
                height={30}
                className="h-[30px] w-auto"
              />
            </div>
            <div className="flex min-h-[73px] flex-col justify-center gap-1.5">
              <h1 className="text-heading-s text-text">
                우리 함께할 때, <span className="text-primary">우때</span>
              </h1>
              <p className="text-body-s-regular text-text">혼자여도, 함께여도, 여행 준비가 더 편해지는 순간</p>
            </div>
          </div>
          <div className="flex flex-col gap-4 self-stretch px-12 max-md:px-6 mobile:px-6">
            {children}
            <p className="text-caption-m-regular text-text-subtle">
              로그인은{" "}
              <Link
                href={AGREEMENT_PUBLIC_PATH.PRIVACY_POLICY}
                className="underline focus-visible:outline-2 focus-visible:outline-primary"
              >
                개인 정보 보호 정책
              </Link>{" "}
              및{" "}
              <Link
                href={AGREEMENT_PUBLIC_PATH.TERMS_OF_SERVICE}
                className="underline focus-visible:outline-2 focus-visible:outline-primary"
              >
                서비스 약관
              </Link>{" "}
              동의를 의미하며,
              <br />
              서비스 이용을 위해 이름, 프로필 이미지를 수집합니다.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function LoginPageContent() {
  const searchParams = useSearchParams();
  const oauthErrorCode = searchParams.get("error");
  const [dismissedErrorCode, setDismissedErrorCode] = useState<string | null>(null);
  const errorMessage = dismissedErrorCode === oauthErrorCode ? null : messageForOAuthLoginErrorParam(oauthErrorCode);

  const clearError = () => setDismissedErrorCode(oauthErrorCode);

  const handleContinueWithGoogle = () => {
    clearGoogleAgreementFlowSession();
    const state = crypto.randomUUID();
    saveOAuthPendingSession({ state });
    window.location.href = `${buildGoogleAuthorizationUrl()}&state=${state}`;
  };

  return (
    <LoginShell>
      <GoogleLoginButton onClick={handleContinueWithGoogle} />
      {errorMessage && (
        <Alert tone="brand" size="lg" className="self-stretch">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1">
            <span
              className="inline-flex size-5 items-center justify-center rounded-full bg-primary-subtle text-label-m-emphasis mobile:text-label-xs-emphasis text-primary"
              aria-hidden
            >
              !
            </span>
            <AlertTitle>로그인에 실패했습니다</AlertTitle>
            <AlertDescription className="col-start-2">{errorMessage}</AlertDescription>
            <AlertAction className="col-start-2">
              <button
                type="button"
                onClick={clearError}
                className="text-label-m-regular mobile:text-label-s-regular text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
              >
                닫기
              </button>
            </AlertAction>
          </div>
        </Alert>
      )}
    </LoginShell>
  );
}

function LoginFallback() {
  return (
    <LoginShell>
      <GoogleLoginButton disabled />
    </LoginShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginPageContent />
    </Suspense>
  );
}
