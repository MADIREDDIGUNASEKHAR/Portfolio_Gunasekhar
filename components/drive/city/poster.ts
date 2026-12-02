import * as THREE from "three";
import { summarize } from "../content";
import type { Stop } from "../stops";

const W = 1600;
const H = 900;

/** Word-wraps `text` into at most `maxLines` lines that fit `width`. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else line = next;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && ctx.measureText(lines[maxLines - 1]).width > width * 0.95) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/\s+\S*$/, "") + "…";
  }
  return lines;
}

/** Billboard poster for a stop: its colour, number, headline, one-liner and tags. */
export function posterTexture(stop: Stop, index: number) {
  const s = summarize(stop);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const sans = getComputedStyle(document.body).fontFamily;
  const serif = getComputedStyle(document.documentElement).getPropertyValue("--font-instrument-serif").trim() || "Georgia";

  // Background: the stop colour, lightened toward the top
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, new THREE.Color(stop.color).lerp(new THREE.Color("#ffffff"), 0.18).getStyle());
  bg.addColorStop(1, stop.color);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Big faded index in the corner
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.font = `700 520px ${sans}`;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "right";
  ctx.fillText(String(index + 1).padStart(2, "0"), W - 40, H - 40);
  ctx.textAlign = "left";

  const x = 96;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = `600 40px ${sans}`;
  ctx.fillText(`${String(index + 1).padStart(2, "0")}  ·  ${s.eyebrow.toUpperCase()}`, x, 150);

  ctx.fillStyle = "#ffffff";
  ctx.font = `400 128px ${serif}`;
  const titleLines = wrap(ctx, s.title, W - x * 2, 2);
  titleLines.forEach((l, i) => ctx.fillText(l, x, 290 + i * 128));

  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = `400 46px ${sans}`;
  const textTop = 290 + titleLines.length * 128 + 10;
  wrap(ctx, s.text, W - x * 2, 2).forEach((l, i) => ctx.fillText(l, x, textTop + i * 62));

  // Tag pills along the bottom
  ctx.font = `500 36px ${sans}`;
  let cx = x;
  const cy = H - 120;
  for (const chip of s.chips) {
    const w = ctx.measureText(chip).width + 56;
    if (cx + w > W - x) break;
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    ctx.beginPath();
    ctx.roundRect(cx, cy - 46, w, 68, 34);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(chip, cx + 28, cy + 2);
    cx += w + 16;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
