import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentType, SVGProps } from "react";

import CombinationSvg from "@/assets/brand/combination.svg";
import SymbolSvg from "@/assets/brand/symbol.svg";
import WordmarkSvg from "@/assets/brand/wordmark.svg";
import { cn } from "@/lib/utils";

const LOGO_SVGS: Record<"symbol" | "wordmark" | "combination", ComponentType<SVGProps<SVGSVGElement>>> = {
  symbol: SymbolSvg,
  wordmark: WordmarkSvg,
  combination: CombinationSvg,
};

const brandLogoVariants = cva("w-auto shrink-0", {
  variants: {
    size: {
      sm: "h-[22px]",
      md: "h-[30px]",
      lg: "h-10",
    },
    tone: {
      primary: "text-primary",
      "primary-subtle": "text-[var(--blue-50)]",
      "primary-strong": "text-primary-strong",
      secondary: "text-secondary",
      "secondary-subtle": "text-secondary-subtle",
      "secondary-strong": "text-secondary-strong",
    },
  },
  defaultVariants: { size: "md", tone: "primary" },
});

type BrandLogoProps = Omit<SVGProps<SVGSVGElement>, "ref"> &
  VariantProps<typeof brandLogoVariants> & {
    variant?: keyof typeof LOGO_SVGS;
    alt?: string;
  };

export function BrandLogo({
  variant = "combination",
  size,
  tone,
  alt = "우때 로고",
  className,
  ...props
}: Readonly<BrandLogoProps>) {
  const Svg = LOGO_SVGS[variant];
  return (
    <Svg
      data-slot="brand-logo"
      focusable="false"
      {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
      {...props}
      className={cn(brandLogoVariants({ size, tone }), className)}
    />
  );
}
