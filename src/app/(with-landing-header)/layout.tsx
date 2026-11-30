import type { ReactNode } from "react";

import { LandingLogo } from "@/app/_components/LandingArtwork";
import { LandingHeader } from "@/app/_components/LandingHeader";
import styles from "@/app/_components/landing.module.css";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { cn } from "@/lib/utils";

export default function WithLandingHeaderLayout({ children }: { children: ReactNode }) {
  return (
    <div className={cn(styles.landing, "font-sans antialiased")}>
      <div className="flex min-h-svh flex-col">
        <LandingHeader />
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
      <SiteFooter className={styles.footer} logo={<LandingLogo />} />
    </div>
  );
}
