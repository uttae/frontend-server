import { LandingDesignSections } from "@/app/_components/LandingDesignSections";
import { LandingFinalCta } from "@/app/_components/LandingFinalCta";
import { LandingHero } from "@/app/_components/LandingHero";

export function LandingView() {
  return (
    <>
      <LandingHero />
      <LandingDesignSections />
      <LandingFinalCta />
    </>
  );
}
