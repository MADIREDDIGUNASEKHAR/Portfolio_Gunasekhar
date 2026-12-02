import * as THREE from "three";
import { summarize } from "../content";
import { type Stop, stops } from "../stops";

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

/** Billboard poster for a stop, styled like the classic site's cards: dark panel, title, accent line, tags. */
export function posterTexture(stop: Stop, index: number) {
  const s = summarize(stop);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const sans = getComputedStyle(document.body).fontFamily;
  const serif = getComputedStyle(document.documentElement).getPropertyValue("--font-instrument-serif").trim() || "Georgia";

  const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim() || "monospace";
  const num = String(index + 1).padStart(2, "0");

  // Dark panel with a faint grid, like the classic site's cards
  ctx.fillStyle = "#111311";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(236,238,232,0.05)";
  ctx.lineWidth = 2;
  for (let gx = 0; gx <= W; gx += 64) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy <= H; gy += 64) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }
  // Stop-colour bar down the left edge
  ctx.fillStyle = stop.color;
  ctx.fillRect(0, 0, 14, H);

  const x = 110;
  ctx.textBaseline = "alphabetic";

  // Index (top left) and eyebrow chip (top right)
  ctx.font = `500 40px ${mono}`;
  ctx.fillStyle = stop.color;
  ctx.fillText(num, x, 150);
  ctx.fillStyle = "#6a7067";
  ctx.fillText(` / ${String(stops.length).padStart(2, "0")}`, x + ctx.measureText(num).width, 150);
  ctx.font = `400 34px ${mono}`;
  const eyebrow = s.eyebrow;
  const ew = ctx.measureText(eyebrow).width + 60;
  ctx.strokeStyle = "rgba(236,238,232,0.25)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(W - x - ew, 98, ew, 70, 35);
  ctx.stroke();
  ctx.fillStyle = "#9ba098";
  ctx.fillText(eyebrow, W - x - ew + 30, 145);

  // Title, then the italic serif accent line in the stop colour
  ctx.fillStyle = "#eceee8";
  ctx.font = `500 104px ${sans}`;
  const titleLines = wrap(ctx, s.title, W - x * 2, 2);
  titleLines.forEach((l, i) => ctx.fillText(l, x, 300 + i * 112));
  let y = 300 + (titleLines.length - 1) * 112 + 96;
  ctx.fillStyle = stop.color;
  ctx.font = `italic 400 62px ${serif}`;
  wrap(ctx, s.text, W - x * 2, 2).forEach((l, i) => ctx.fillText(l, x, y + i * 72));

  // Outlined tags along the bottom
  ctx.font = `400 34px ${mono}`;
  let cx = x;
  y = H - 110;
  for (const chip of s.chips) {
    const w = ctx.measureText(chip).width + 52;
    if (cx + w > W - x) break;
    ctx.strokeStyle = "rgba(236,238,232,0.22)";
    ctx.beginPath();
    ctx.roundRect(cx, y - 46, w, 66, 33);
    ctx.stroke();
    ctx.fillStyle = "#c9ccc4";
    ctx.fillText(chip, cx + 26, y);
    cx += w + 14;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
