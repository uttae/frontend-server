"use client";

import { usePathname } from "next/navigation";

import { useMobileView } from "@/contexts/MobileViewContext";
import { isChatPathname, isMobileMapPathname, isPlanPathname, CHAT_PATH, mobileScheduleHref } from "@/lib/mobile-view";
import { GuardedLink } from "@/components/layout/GuardedLink";
import { SidebarChatUnreadBadge } from "@/components/layout/SidebarChatUnreadBadge";
import { cn } from "@/lib/utils";

const tabIcons = {
  schedule: "/icons/mobile/calendar.svg",
  bookmark: "/icons/mobile/bookmark.svg",
  tools: "/icons/mobile/travel-tools.svg",
  chat: "/icons/mobile/chat.svg",
} as const;

export function MobileMainTabs() {
  const pathname = usePathname();
  const { isMobileDevice } = useMobileView();
  if (!isMobileDevice) return null;

  const tabs = [
    {
      label: "일정",
      href: mobileScheduleHref(pathname),
      icon: tabIcons.schedule,
      active: isPlanPathname(pathname) || isMobileMapPathname(pathname),
    },
    {
      label: "북마크",
      href: "/bookmark",
      icon: tabIcons.bookmark,
      active: pathname === "/bookmark" || pathname.startsWith("/bookmark/"),
    },
    {
      label: "여행 도구",
      href: "/cost",
      icon: tabIcons.tools,
      active: pathname === "/cost" || pathname.startsWith("/cost/") || pathname.startsWith("/packing/"),
    },
    { label: "채팅", href: CHAT_PATH, icon: tabIcons.chat, active: isChatPathname(pathname) },
  ];
  return (
    <nav
      aria-label="모바일 주요 메뉴"
      data-mobile-main-tabs
      className="relative z-30 shrink-0 border-t border-border-subtle bg-fill-subtle pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 px-3">
        {tabs.map(({ label, href, icon, active }) => (
          <GuardedLink
            key={label}
            href={href}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 pt-1 text-caption-s-emphasis focus-visible:outline-2 focus-visible:outline-primary",
              active ? "text-primary-strong" : "text-text-subtle",
            )}
          >
            <span
              aria-hidden
              className={cn("block size-6 shrink-0", active ? "bg-primary" : "bg-icon-subtle")}
              style={{ mask: `url('${icon}') center / contain no-repeat` }}
            />
            <span>{label}</span>
            {label === "채팅" ? <SidebarChatUnreadBadge /> : null}
          </GuardedLink>
        ))}
      </div>
    </nav>
  );
}
