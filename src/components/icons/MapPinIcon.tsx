import type { ComponentType } from "react";

import type { IconProps } from "@/assets/icons";

import { MAP_PIN_BODY_PATH, MAP_PIN_ICON_VIEW_BOX } from "./MapPinIconWithoutCircle";

const PIN_HEAD_CENTER_X = 50;
const PIN_HEAD_CENTER_Y = 35;
const PIN_GLYPH_SIZE = 30;

export function MapPinIcon({
  size = 24,
  color = "currentColor",
  stroke,
  strokeWidth,
  glyph: Glyph,
}: {
  size?: number;
  color?: string;
  stroke?: string;
  strokeWidth?: number;
  glyph?: ComponentType<IconProps>;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={MAP_PIN_ICON_VIEW_BOX}
      fill="none"
      overflow="visible"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={MAP_PIN_BODY_PATH} fill={color} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      {Glyph ? (
        <Glyph
          size={PIN_GLYPH_SIZE}
          x={PIN_HEAD_CENTER_X - PIN_GLYPH_SIZE / 2}
          y={PIN_HEAD_CENTER_Y - PIN_GLYPH_SIZE / 2}
          className="[&_path]:stroke-icon-inverse"
        />
      ) : (
        <circle cx={PIN_HEAD_CENTER_X} cy={PIN_HEAD_CENTER_Y} r="15" stroke="white" strokeWidth="4" fill="none" />
      )}
    </svg>
  );
}
