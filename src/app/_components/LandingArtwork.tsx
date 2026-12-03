import Image from "next/image";
import type { CSSProperties } from "react";

export function LandingArtwork({
  name,
  mobileName,
  width,
  height,
  className,
  style,
  sizes,
  alt = "",
  priority = false,
}: {
  name: string;
  mobileName?: string;
  width: number;
  height: number;
  className?: string;
  style?: CSSProperties;
  sizes?: string;
  alt?: string;
  priority?: boolean;
}) {
  const image = (
    <Image
      src={`/landing/figma/${name}`}
      width={Math.round(width)}
      height={Math.round(height)}
      alt={alt}
      className={className}
      style={style}
      priority={priority}
      sizes={sizes ?? `(max-width: 719px) 100vw, ${width}px`}
    />
  );
  return mobileName ? (
    <picture>
      <source media="(max-width: 719px)" srcSet={`/landing/figma/${mobileName}`} />
      {image}
    </picture>
  ) : (
    image
  );
}
