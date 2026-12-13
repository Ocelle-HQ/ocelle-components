import type { Pixels } from "./pixels.ts";

export const pixelTextCase = "pixel text observation paints the ordinary and pinned fonts";
export const sampleIds = ["pixel-text-ordinary", "pixel-text-pinned"] as const;
export const sampleText = "IllIllIllIllIllIllIllIll";
export const sampleMarkup = sampleIds.map((id) => `<div id="${id}">${sampleText}</div>`).join("");
export const sampleRules = `
  #pixel-text-ordinary, #pixel-text-pinned {
    display: block; margin: 0; padding: 8px; width: 384px; height: 50px;
    color: rgb(0, 0, 0); background: rgb(255, 255, 255);
    font: 400 28px/38px sans-serif; forced-color-adjust: none;
  }
  #pixel-text-pinned { font-family: "Schibsted Grotesk", sans-serif; }
`;

export type RasterMode = "rgb" | "bgr" | "grayscale";

export interface GlyphPixels {
  readonly width: number;
  readonly height: number;
  readonly black: number;
  readonly white: number;
  readonly grayscaleEdges: number;
  readonly coloredEdges: number;
  readonly rgbEdges: number;
  readonly bgrEdges: number;
}

export function glyphPixels({ width, height, data }: Pixels): GlyphPixels {
  let black = 0;
  let white = 0;
  let grayscaleEdges = 0;
  let coloredEdges = 0;
  let rgbEdges = 0;
  let bgrEdges = 0;
  const intensity = (offset: number): number => (data[offset] ?? 0) + (data[offset + 1] ?? 0) + (data[offset + 2] ?? 0);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = 4 * (y * width + x);
      const r = data[offset] ?? 0;
      const g = data[offset + 1] ?? 0;
      const b = data[offset + 2] ?? 0;
      const min = Math.min(r, g, b);
      const max = Math.max(r, g, b);
      if (max === 0) black += 1;
      else if (min === 255) white += 1;
      else if (max - min <= 8) grayscaleEdges += 1;
      else {
        coloredEdges += 1;
        if (x === 0 || x === width - 1) continue;
        const direction = (r - b) * (intensity(offset - 4) - intensity(offset + 4));
        if (direction > 0) rgbEdges += 1;
        else if (direction < 0) bgrEdges += 1;
      }
    }
  }
  return { width, height, black, white, grayscaleEdges, coloredEdges, rgbEdges, bgrEdges };
}

export function rasterMode(pixels: GlyphPixels): RasterMode | undefined {
  if (pixels.black === 0 || pixels.white === 0) return undefined;
  if (pixels.coloredEdges === 0) return pixels.grayscaleEdges > 0 ? "grayscale" : undefined;
  if (pixels.rgbEdges > 2 * pixels.bgrEdges) return "rgb";
  if (pixels.bgrEdges > 2 * pixels.rgbEdges) return "bgr";
  return undefined;
}
