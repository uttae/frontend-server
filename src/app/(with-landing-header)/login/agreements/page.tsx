"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { completeGoogleReaccept, completeGoogleSignup } from "@/lib/api/auth";
import {
  GOOGLE_REACCEPTANCE_TOKEN_NOT_FOUND_ERROR_CODE,
  GOOGLE_SIGNUP_TOKEN_NOT_FOUND_ERROR_CODE,
} from "@/lib/api/errors";
import { pendingInviteAuthPath } from "@/lib/session-user-flow";
import { finishGoogleLogin } from "@/lib/google-login-client";
import {
  clearGoogleAgreementFlowSession,
  type GoogleAgreementFlowSession,
  readGoogleAgreementFlowSession,
} from "@/lib/google-oauth";
import { AgreementConsentSection } from "@/components/agreements/AgreementConsentSection";
import type { AgreementConsentState } from "@/components/agreements/AgreementConsentSection";
import { CloseIcon } from "@/assets/icons";
import { AuthFlowSpinner } from "@/components/auth/AuthFlowSpinner";
import { Alert, AlertAction, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

const SIGNUP_EXPIRED_MESSAGE = "가입 요청이 만료되었거나 다른 로그인 시도로 무효화되었습니다. 다시 로그인해 주세요.";
const REACCEPT_EXPIRED_MESSAGE =
  "재동의 요청이 만료되었거나 다른 로그인 시도로 무효화되었습니다. 다시 로그인해 주세요.";

function expiredMessageForFlow(kind: "signup" | "reaccept"): string {
  return kind === "signup" ? SIGNUP_EXPIRED_MESSAGE : REACCEPT_EXPIRED_MESSAGE;
}

const INITIAL_CONSENT_STATE: AgreementConsentState = {
  isLoading: true,
  isError: false,
  canProceed: false,
};

export default function LoginAgreementsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [flow, setFlow] = useState<GoogleAgreementFlowSession | null>(null);
  const [isFlowReady, setIsFlowReady] = useState(false);
  const [consentState, setConsentState] = useState(INITIAL_CONSENT_STATE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const storedFlow = readGoogleAgreementFlowSession();
    if (!storedFlow) {
      router.replace(pendingInviteAuthPath("/login"));
      return;
    }

    if (Date.now() >= storedFlow.expiresAt) {
      clearGoogleAgreementFlowSession();
      setFlow(storedFlow);
      setIsExpired(true);
      setErrorMessage(expiredMessageForFlow(storedFlow.kind));
      setIsFlowReady(true);
      return;
    }

    setFlow(storedFlow);
    setIsFlowReady(true);
  }, [router]);

  const returnToLogin = () => {
    clearGoogleAgreementFlowSession();
    router.replace(pendingInviteAuthPath("/login"));
  };

  const handleSubmit = async () => {
    if (!flow || !consentState.canProceed || isSubmitting || isExpired) return;

    setErrorMessage(null);

    if (Date.now() >= flow.expiresAt) {
      clearGoogleAgreementFlowSession();
      setIsExpired(true);
      setErrorMessage(expiredMessageForFlow(flow.kind));
      return;
    }

    setIsSubmitting(true);
    try {
      if (flow.kind === "reaccept") {
        const result = await completeGoogleReaccept(flow.reacceptanceToken);
        if (!result.ok) {
          if (result.errorCode === GOOGLE_REACCEPTANCE_TOKEN_NOT_FOUND_ERROR_CODE) {
            clearGoogleAgreementFlowSession();
            setIsExpired(true);
            setErrorMessage(REACCEPT_EXPIRED_MESSAGE);
          } else {
            setErrorMessage(result.message);
          }
          return;
        }
      } else {
        const result = await completeGoogleSignup(flow.signupToken);
        if (!result.ok) {
          if (result.errorCode === GOOGLE_SIGNUP_TOKEN_NOT_FOUND_ERROR_CODE) {
            clearGoogleAgreementFlowSession();
            setIsExpired(true);
            setErrorMessage(SIGNUP_EXPIRED_MESSAGE);
          } else {
            setErrorMessage(result.message);
          }
          return;
        }
      }

      const destination = await finishGoogleLogin(queryClient);
      router.replace(destination ?? pendingInviteAuthPath("/login?error=OAuthCallback"));
    } catch {
      setErrorMessage(
        flow.kind === "reaccept"
          ? "약관 재동의 처리에 실패했습니다. 잠시 후 다시 시도해 주세요."
          : "가입 처리에 실패했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isFlowReady || !flow) return <AuthFlowSpinner />;

  const isSignup = flow.kind === "signup";
  const submitDisabled =
    consentState.isLoading || consentState.isError || !consentState.canProceed || isSubmitting || isExpired;

  const consentLabel = isSignup ? "동의하고 가입하기" : "동의하고 계속하기";

  return (
    <div className="flex flex-1 items-center justify-center bg-fill px-2.5 max-md:px-5 mobile:px-5">
      <div className="flex w-[503px] max-w-full flex-col gap-6 rounded-[24px] bg-fill-subtle pt-5 shadow-[0_1px_4px_rgba(0,0,0,0.05)] max-md:w-full mobile:w-full">
        <div className="flex justify-end px-6">
          <button
            type="button"
            onClick={returnToLogin}
            aria-label="로그인으로 돌아가기"
            className="-m-2.5 grid size-11 cursor-pointer place-items-center text-icon-subtle focus-visible:outline-2 focus-visible:outline-primary"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="flex flex-col gap-8 px-12 pb-16 max-md:px-8 max-md:pb-8 mobile:px-8 mobile:pb-8">
          <div className="flex flex-col items-start gap-8">
            <Image src="/login/combination.svg" alt="우때 로고" width={102} height={30} />
            <div className="flex min-h-[73px] flex-col justify-center gap-1.5">
              <h1 className="text-heading-s text-text">{isSignup ? "서비스 약관 동의" : "변경된 약관 재동의"}</h1>
              <p className="text-body-s-regular text-text">
                {isSignup
                  ? "가입을 완료하려면 필수 약관에 동의해주세요."
                  : "계속 이용하려면 변경된 필수 약관에 다시 동의해 주세요."}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {errorMessage && (
              <Alert tone="brand" size="lg" className="self-stretch">
                <AlertTitle>{errorMessage}</AlertTitle>
                {isExpired && (
                  <AlertAction>
                    <button
                      type="button"
                      onClick={returnToLogin}
                      className="text-label-l-emphasis mobile:text-label-m-emphasis text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      Google 로그인 다시 시작하기
                    </button>
                  </AlertAction>
                )}
              </Alert>
            )}

            <AgreementConsentSection onStateChange={setConsentState} />

            <Button
              tone="brand"
              size="lg"
              onClick={() => void handleSubmit()}
              disabled={submitDisabled}
              loading={isSubmitting}
              loadingLabel="처리 중"
              className="w-full"
            >
              {consentLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
