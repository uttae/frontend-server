import type { ReactNode } from "react";

import { LandingHeader } from "@/app/_components/LandingHeader";
import styles from "@/app/_components/landing.module.css";
import { BrandLogo } from "@/components/BrandLogo";
import { SiteFooter } from "@/components/layout/SiteFooter";

export default function WithLandingHeaderLayout({ children }: { children: ReactNode }) {
  return (
    <div className="font-sans antialiased">
      <div className="flex min-h-svh flex-col">
        <LandingHeader />
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
      <div className={styles.landing}>
        <SiteFooter className={styles.footer} logo={<BrandLogo size="sm" alt="" />} />
      </div>
    </div>
  );
}
