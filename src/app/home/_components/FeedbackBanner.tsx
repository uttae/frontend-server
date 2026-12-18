import Image from "next/image";

import { ChevronRightIcon } from "@/assets/icons";
import { useMobileLayout } from "@/hooks/useMobileLayout";
import { cn } from "@/lib/utils";

const BANNER_SURFACE_CLASS =
  "relative isolate overflow-hidden rounded-md bg-linear-to-b/srgb from-primary from-19% to-[var(--blue-200)] to-164%";

const BUTTON_CLASS =
  "pointer-events-none relative z-10 flex items-center justify-center rounded-md bg-[#EDF9FF] text-primary";

const DESKTOP_ARTWORK = [
  {
    src: "/landing/figma/airplane.png",
    className: "top-[-20.64px] left-[9.1928%] size-[190.69px] rotate-[9.1deg]",
  },
  {
    src: "/landing/figma/passport.png",
    className: "bottom-[-65.26px] left-[-2.5246%] size-[190.63px] rotate-[-17.11deg]",
  },
  {
    src: "/landing/figma/map.png",
    className: "top-[-8.7px] right-[0.9428%] size-[184.19px] rotate-[-30.9deg]",
  },
  {
    src: "/landing/figma/globe.png",
    className: "right-[13.4366%] bottom-[-69.77px] size-[216.08px] rotate-[11.7deg]",
  },
] as const;

export function FeedbackBanner() {
  return useMobileLayout() ? <MobileFeedbackBanner /> : <DesktopFeedbackBanner />;
}

function DesktopFeedbackBanner() {
  return (
    <div
      aria-hidden="true"
      className={cn(BANNER_SURFACE_CLASS, "flex min-h-[237px] flex-col items-center gap-8 pt-8.75 pb-10")}
    >
      <Image
        src="/rooms/banners/feedback/route-desktop.svg"
        alt=""
        loading="eager"
        width={1195}
        height={1032}
        className="absolute top-[-327px] left-[calc(50%_-_677px)] h-[1032.1px] w-[1194.52px] max-w-none"
      />
      {DESKTOP_ARTWORK.map(({ src, className }) => (
        <Image
          key={src}
          src={src}
          alt=""
          loading="eager"
          width={216}
          height={216}
          sizes="216px"
          className={cn("absolute", className)}
        />
      ))}
      <p className="relative z-10 text-center text-[36px]/[1.3] font-bold tracking-[-0.02em] break-keep text-text-inverse">
        더 쉬운 여행 계획을 위해
        <br />
        여러분의 의견을 들려주세요
      </p>
      <span className={cn(BUTTON_CLASS, "w-[121px] px-2.5 py-2 text-label-m-emphasis")}>
        <span className="px-1.5 whitespace-nowrap">피드백 남기기</span>
        <ChevronRightIcon size={16} />
      </span>
    </div>
  );
}

function MobileFeedbackBanner() {
  return (
    <div
      aria-hidden="true"
      className={cn(BANNER_SURFACE_CLASS, "flex min-h-[113px] flex-col items-start gap-3 pt-4.25 pb-4 pl-5")}
    >
      <Image
        src="/rooms/banners/feedback/route-mobile.svg"
        alt=""
        loading="eager"
        width={362}
        height={128}
        className="absolute top-[-28px] left-[7.83px] h-[127.81px] w-[361.91px] max-w-none"
      />
      <Image
        src="/landing/figma/airplane.png"
        alt=""
        loading="eager"
        width={117}
        height={117}
        sizes="117px"
        className="absolute top-[-5.55px] right-[14.27px] size-[116.72px]"
      />
      <p className="relative z-10 text-label-m-emphasis text-text-inverse">
        더 쉬운 여행 계획을 위해
        <br />
        여러분의 의견을 들려주세요
      </p>
      <span className={cn(BUTTON_CLASS, "w-[104px] px-2 py-1.5 text-label-xs-emphasis")}>
        <span className="px-1.5 whitespace-nowrap">피드백 남기기</span>
        <ChevronRightIcon size={16} />
      </span>
    </div>
  );
}
