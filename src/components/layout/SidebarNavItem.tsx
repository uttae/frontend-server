import { GuardedLink } from "./GuardedLink";
import { SidebarPingBadge } from "./SidebarPingBadge";
import { sidebarNavButtonClassName } from "./sidebarNavButton";
import { SidebarIcon } from "./SidebarIcon";

type SidebarNavItemProps = {
  href: string;
  icon: string;
  label: string;
  tutorialTarget: string;
  isActive: boolean;
  onClick?: () => void;
  showPingBadge?: boolean;
  showDividerBelow?: boolean;
};

export function SidebarNavItem({
  href,
  icon,
  label,
  tutorialTarget,
  isActive,
  onClick,
  showPingBadge = false,
  showDividerBelow = false,
}: SidebarNavItemProps) {
  return (
    <div className="relative w-full">
      <GuardedLink
        href={href}
        className={sidebarNavButtonClassName(isActive)}
        aria-label={label}
        aria-current={isActive ? "page" : undefined}
        onClick={onClick}
        data-tutorial-target={tutorialTarget}
      >
        <SidebarIcon src={icon} isActive={isActive} />
        <span>{label}</span>
      </GuardedLink>

      {showPingBadge ? <SidebarPingBadge /> : null}

      {showDividerBelow ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 border-t border-border-subtle" />
      ) : null}
    </div>
  );
}
