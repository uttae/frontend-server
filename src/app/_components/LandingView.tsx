import { LandingDesignSections } from "@/app/_components/LandingDesignSections";
import { LandingFinalCta } from "@/app/_components/LandingFinalCta";
import { LandingHero } from "@/app/_components/LandingHero";
import styles from "./landing.module.css";

export function LandingView() {
  return (
    <div className={styles.landing}>
      <LandingHero />
      <LandingDesignSections />
      <LandingFinalCta />
    </div>
  );
}
