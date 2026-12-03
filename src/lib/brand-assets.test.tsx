import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { BrandLogo } from "@/components/BrandLogo";
import { brandAssets, faviconAssets } from "@/lib/public-assets";

const asset = (url: string) => readFileSync(resolve(process.cwd(), `public${url}`));

const BRAND_BLUE = [1, 131, 255] as const;
const APP_ICON_SYMBOL = [253, 253, 253] as const;

const APP_ICON_SYMBOL_BOX = { left: 26 / 130, top: 23 / 130, size: 84 / 130 };
const APP_ICON_EDGE_TOLERANCE_PX = 1.5;
const TAB_ICON_CONTENT_RATIO = { min: 0.82, max: 0.9 };

const CENTERING_TOLERANCE = 0.07;

const tabFaviconPngs = [
  [faviconAssets.icon16, 16],
  [faviconAssets.icon32, 32],
] as const;

const appIconPngs = [
  [faviconAssets.appleTouchIcon, 180],
  ["/favicon/android-chrome-192x192.png", 192],
  ["/favicon/android-chrome-512x512.png", 512],
] as const;

function decodeIcoFrame(frame: Buffer) {
  const headerSize = frame.readUInt32LE(0);
  const width = frame.readInt32LE(4);
  const height = frame.readInt32LE(8) / 2;

  expect(frame.readUInt16LE(14)).toBe(32);
  expect(frame.readUInt32LE(16)).toBe(0);

  const data = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    const row = headerSize + (height - 1 - y) * width * 4;
    for (let x = 0; x < width; x++) {
      const from = row + x * 4;
      const to = (y * width + x) * 4;
      data[to] = frame[from + 2];
      data[to + 1] = frame[from + 1];
      data[to + 2] = frame[from];
      data[to + 3] = frame[from + 3];
    }
  }

  return { data, width, height };
}

const isOpaque = (data: Buffer, offset: number) => data[offset + 3] > 16;
const isAppIconSymbol = (data: Buffer, offset: number) => data[offset] > 127;

function contentBounds(data: Buffer, size: number, isContent = isOpaque) {
  let minX = size;
  let minY = size;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (isContent(data, (y * size + x) * 4)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  return {
    left: minX / size,
    top: minY / size,
    width: (maxX - minX + 1) / size,
    height: (maxY - minY + 1) / size,
    horizontalDrift: Math.abs(minX - (size - 1 - maxX)) / size,
    verticalDrift: Math.abs(minY - (size - 1 - maxY)) / size,
  };
}

function expectBrandGlyph(data: Buffer, size: number) {
  let transparent = 0;
  let opaque = 0;
  let pureBlue = 0;
  let foreignColor = 0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const offset = (y * size + x) * 4;
      const alpha = data[offset + 3];

      if (alpha === 0) transparent++;
      if (alpha === 255) {
        opaque++;
        const [red, green, blue] = [data[offset], data[offset + 1], data[offset + 2]];

        if (red === BRAND_BLUE[0] && green === BRAND_BLUE[1] && blue === BRAND_BLUE[2]) {
          pureBlue++;
        } else {
          const ratio = (red - BRAND_BLUE[0]) / (255 - BRAND_BLUE[0]);
          const blendedGreen = BRAND_BLUE[1] + ratio * (255 - BRAND_BLUE[1]);
          if (blue < 253 || ratio < -0.02 || Math.abs(green - blendedGreen) > 3) {
            foreignColor++;
          }
        }
      }
    }
  }

  expect(foreignColor).toBe(0);
  expect(pureBlue / opaque).toBeGreaterThan(0.9);
  expect(opaque).toBeGreaterThan(size * size * 0.05);
  expect(transparent).toBeGreaterThan(size * size * 0.4);

  const bounds = contentBounds(data, size);
  for (const ratio of [bounds.width, bounds.height]) {
    expect(ratio).toBeGreaterThanOrEqual(TAB_ICON_CONTENT_RATIO.min);
    expect(ratio).toBeLessThanOrEqual(TAB_ICON_CONTENT_RATIO.max);
  }
  expect(bounds.horizontalDrift).toBeLessThanOrEqual(CENTERING_TOLERANCE);
  expect(bounds.verticalDrift).toBeLessThanOrEqual(CENTERING_TOLERANCE);
}

async function expectGlyphPng(bytes: Buffer, size: number) {
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

  expect([info.width, info.height, info.channels]).toEqual([size, size, 4]);
  expectBrandGlyph(data, size);
}

async function expectAppIconPng(bytes: Buffer, size: number) {
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  expect([info.width, info.height]).toEqual([size, size]);

  const color = (x: number, y: number) => [...data.subarray((y * size + x) * 4, (y * size + x) * 4 + 3)];
  for (const [x, y] of [
    [0, 0],
    [size - 1, 0],
    [0, size - 1],
    [size - 1, size - 1],
  ]) {
    expect(color(x, y)).toEqual([...BRAND_BLUE]);
  }

  let translucent = 0;
  let foreignColor = 0;
  let symbol = 0;
  let pureSymbol = 0;
  for (let offset = 0; offset < data.length; offset += 4) {
    const [red, green, blue, alpha] = data.subarray(offset, offset + 4);
    if (alpha !== 255) translucent++;

    const mix = (red - BRAND_BLUE[0]) / (APP_ICON_SYMBOL[0] - BRAND_BLUE[0]);
    const blendedGreen = BRAND_BLUE[1] + mix * (APP_ICON_SYMBOL[1] - BRAND_BLUE[1]);
    const blendedBlue = BRAND_BLUE[2] + mix * (APP_ICON_SYMBOL[2] - BRAND_BLUE[2]);
    if (mix < -0.02 || mix > 1.02 || Math.abs(green - blendedGreen) > 3 || Math.abs(blue - blendedBlue) > 3) {
      foreignColor++;
    }

    if (isAppIconSymbol(data, offset)) {
      symbol++;
      if (red === APP_ICON_SYMBOL[0] && green === APP_ICON_SYMBOL[1] && blue === APP_ICON_SYMBOL[2]) pureSymbol++;
    }
  }

  expect(translucent).toBe(0);
  expect(foreignColor).toBe(0);
  expect(pureSymbol / symbol).toBeGreaterThan(0.9);

  const bounds = contentBounds(data, size, isAppIconSymbol);
  const tolerance = APP_ICON_EDGE_TOLERANCE_PX / size;
  expect(Math.abs(bounds.left - APP_ICON_SYMBOL_BOX.left)).toBeLessThanOrEqual(tolerance);
  expect(Math.abs(bounds.top - APP_ICON_SYMBOL_BOX.top)).toBeLessThanOrEqual(tolerance);
  expect(Math.abs(bounds.width - APP_ICON_SYMBOL_BOX.size)).toBeLessThanOrEqual(tolerance);
  expect(Math.abs(bounds.height - APP_ICON_SYMBOL_BOX.size)).toBeLessThanOrEqual(tolerance);
}

const svgClasses = (html: string) => html.match(/^<svg [^>]*class="([^"]*)"/)?.[1].split(" ") ?? [];

describe("BrandLogo", () => {
  it.each([
    ["sm", "h-[22px]"],
    ["md", "h-[30px]"],
    ["lg", "h-10"],
  ] as const)("draws size %s at its Brand height with the logo's accessible name", (size, heightClass) => {
    const html = renderToStaticMarkup(<BrandLogo size={size} />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="우때 로고"');
    expect(svgClasses(html)).toEqual(expect.arrayContaining([heightClass, "w-auto"]));
  });

  it("hides a decorative logo from assistive technology", () => {
    const html = renderToStaticMarkup(<BrandLogo variant="symbol" alt="" />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("role=");
    expect(html).not.toContain("aria-label=");
  });

  it("colors only the symbol with the tone and keeps the wordmark in text/default", () => {
    const html = renderToStaticMarkup(<BrandLogo tone="secondary" />);
    expect(svgClasses(html)).toContain("text-secondary");
    expect(html.match(/fill="currentColor"/g)).toHaveLength(3);
    expect(html.match(/fill="#16181D"/g)).toHaveLength(3);
  });
});

describe("official blue glyph assets", () => {
  it.each(appIconPngs)("exports %s as the opaque Figma App Icon with a white symbol on blue", async (url, size) => {
    expect((await sharp(asset(url)).metadata()).format).toBe("png");
    await expectAppIconPng(asset(url), size);
  });

  it.each(tabFaviconPngs)("exports %s at the larger browser-tab scale", async (url, size) => {
    expect((await sharp(asset(url)).metadata()).format).toBe("png");
    await expectGlyphPng(asset(url), size);
  });

  it("keeps a consistent glyph scale within each icon group", async () => {
    for (const [icons, isContent] of [
      [tabFaviconPngs, isOpaque],
      [appIconPngs, isAppIconSymbol],
    ] as const) {
      const ratios = await Promise.all(
        icons.map(async ([url, size]) => {
          const data = await sharp(asset(url)).ensureAlpha().raw().toBuffer();
          return contentBounds(data, size, isContent).width;
        }),
      );

      for (const ratio of ratios) {
        expect(ratio).toBeCloseTo(ratios[0], 1);
      }
    }
  });

  it("ships decodable transparent ICO frames at 16, 32 and 48 pixels", () => {
    const ico = asset(faviconAssets.ico);
    expect([...ico.subarray(0, 6)]).toEqual([0, 0, 1, 0, 3, 0]);

    for (const [index, size] of [16, 32, 48].entries()) {
      const entry = 6 + index * 16;
      expect([...ico.subarray(entry, entry + 4)]).toEqual([size, size, 0, 0]);
      expect(ico.readUInt16LE(entry + 4)).toBe(1);
      expect(ico.readUInt16LE(entry + 6)).toBe(32);

      const length = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      expect(offset + length).toBeLessThanOrEqual(ico.length);

      const frame = decodeIcoFrame(ico.subarray(offset, offset + length));
      expect([frame.width, frame.height]).toEqual([size, size]);
      expectBrandGlyph(frame.data, size);
    }
  });

  it("keeps manifest dimensions, colors and public asset links consistent", async () => {
    const manifest = JSON.parse(asset(faviconAssets.manifest).toString());
    expect(manifest.background_color).toBe("#ffffff");
    expect(manifest.icons).toHaveLength(2);
    for (const icon of manifest.icons) {
      const image = await sharp(asset(icon.src)).metadata();
      expect(icon.sizes).toBe(`${image.width}x${image.height}`);
      expect(icon.type).toBe(`image/${image.format}`);
      expect(icon.purpose ?? "any").toBe("any");
    }
    for (const url of [brandAssets.shareImage, ...Object.values(faviconAssets)]) {
      expect(asset(url).length).toBeGreaterThan(0);
    }
  });
});
