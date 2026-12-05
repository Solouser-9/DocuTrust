#!/usr/bin/env node
/**
 * DocuTrust brand asset generator.
 *
 * Rasterizes the canonical seal mark — a notary seal (circle top + pointed
 * bottom) holding an engraved check — and writes every generated brand asset.
 * The PNG encoder is hand-rolled on Node core only (zlib.deflateSync + manual
 * CRC32 chunks): RGBA8, color type 6, filter type 0, no dependencies.
 *
 * The mark geometry lives in a 0..100 design space and is IDENTICAL to
 *   - mobile/src/components/Logo.js   (plain React Native Views)
 *   - web/components/Logo.jsx         (inline SVG)
 * Colors are the exact mobile palette tokens (src/core/theme/palette.js).
 *
 * Outputs (paths resolve from the monorepo root):
 *   mobile/assets/icon.png            1024x1024  parchment background (app icon)
 *   mobile/assets/adaptive-icon.png   1024x1024  transparent, mark inside the 66% safe zone
 *   mobile/assets/splash-icon.png      512x512   transparent, mark only
 *   web/app/icon.png                   512x512   transparent (favicon)
 *   web/app/apple-icon.png             180x180   parchment background (apple touch icon)
 *
 * Usage: node scripts/gen-brand-assets.mjs
 */

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// ---- canonical tokens (exact mirrors of mobile/src/core/theme/palette.js) ----
const SEAL = "#D9A441"; // palette.amber — seal body
const CHECK = "#0E1B2C"; // palette.ink — engraved check
const PARCHMENT = "#F7F3EA"; // palette.parchment — icon canvas

// ---- mark geometry (0..100 design space, shared with Logo.js / Logo.jsx) ----
const CIRCLE = { cx: 50, cy: 40, r: 32 };
const APEX = { x: 50, y: 92 };
const TANGENT_L = { x: 24.78, y: 59.69 };
const TANGENT_R = { x: 75.22, y: 59.69 };
const CHECK_POINTS = [
  [34, 46],
  [46, 58],
  [68, 34],
];
const CHECK_WIDTH = 7;

// ---- geometry helpers ----
function inCircle(x, y) {
  const dx = x - CIRCLE.cx;
  const dy = y - CIRCLE.cy;
  return dx * dx + dy * dy <= CIRCLE.r * CIRCLE.r;
}

function cross(ax, ay, bx, by, px, py) {
  return (bx - ax) * (py - ay) - (by - ay) * (px - ax);
}

function inTriangle(x, y) {
  const d1 = cross(TANGENT_L.x, TANGENT_L.y, TANGENT_R.x, TANGENT_R.y, x, y);
  const d2 = cross(TANGENT_R.x, TANGENT_R.y, APEX.x, APEX.y, x, y);
  const d3 = cross(APEX.x, APEX.y, TANGENT_L.x, TANGENT_L.y, x, y);
  const hasNegative = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPositive = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNegative && hasPositive);
}

function segmentDistance(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const denom = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / denom));
  const dx = px - (ax + t * vx);
  const dy = py - (ay + t * vy);
  return Math.hypot(dx, dy);
}

function insideSeal(x, y) {
  return inCircle(x, y) || inTriangle(x, y);
}

function insideCheck(x, y) {
  const half = CHECK_WIDTH / 2;
  for (let i = 0; i < CHECK_POINTS.length - 1; i += 1) {
    const [ax, ay] = CHECK_POINTS[i];
    const [bx, by] = CHECK_POINTS[i + 1];
    if (segmentDistance(x, y, ax, ay, bx, by) <= half) return true;
  }
  return false;
}

function hexToRgb(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

// ---- rasterizer: 4x4 supersampled, straight alpha via premultiplied accumulation ----
function rasterize(size, { background = null, markRatio = 0.72 } = {}) {
  const pixels = new Uint8Array(size * size * 4);
  const seal = hexToRgb(SEAL);
  const check = hexToRgb(CHECK);
  const canvas = background ? hexToRgb(background) : null;
  const SS = 4;
  const box = size * markRatio;
  const offset = (size - box) / 2;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let accR = 0;
      let accG = 0;
      let accB = 0;
      let accA = 0;
      for (let sy = 0; sy < SS; sy += 1) {
        for (let sx = 0; sx < SS; sx += 1) {
          const sampleX = x + (sx + 0.5) / SS;
          const sampleY = y + (sy + 0.5) / SS;
          const mx = ((sampleX - offset) / box) * 100;
          const my = ((sampleY - offset) / box) * 100;
          let r = 0;
          let g = 0;
          let b = 0;
          let a = 0;
          if (insideSeal(mx, my)) {
            if (insideCheck(mx, my)) {
              [r, g, b] = check;
            } else {
              [r, g, b] = seal;
            }
            a = 255;
          } else if (canvas) {
            [r, g, b] = canvas;
            a = 255;
          }
          const alpha = a / 255;
          accR += r * alpha;
          accG += g * alpha;
          accB += b * alpha;
          accA += alpha;
        }
      }
      const samples = SS * SS;
      const i = (y * size + x) * 4;
      if (accA > 0) {
        pixels[i] = Math.round(accR / accA);
        pixels[i + 1] = Math.round(accG / accA);
        pixels[i + 2] = Math.round(accB / accA);
        pixels[i + 3] = Math.round((accA / samples) * 255);
      } else {
        pixels[i] = 0;
        pixels[i + 1] = 0;
        pixels[i + 2] = 0;
        pixels[i + 3] = 0;
      }
    }
  }
  return pixels;
}

// ---- minimal PNG encoder (RGBA8, filter 0, zlib DEFLATE, manual CRC32) ----
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? (0xedb88320 ^ (c >>> 1)) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePng(size, pixels) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0; // filter type 0 (None)
    Buffer.from(pixels.buffer, pixels.byteOffset + y * stride, stride).copy(
      raw,
      y * (stride + 1) + 1,
    );
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- jobs ----
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const jobs = [
  { path: "mobile/assets/icon.png", size: 1024, background: PARCHMENT, markRatio: 0.72 },
  { path: "mobile/assets/adaptive-icon.png", size: 1024, background: null, markRatio: 0.66 },
  { path: "mobile/assets/splash-icon.png", size: 512, background: null, markRatio: 0.56 },
  { path: "web/app/icon.png", size: 512, background: null, markRatio: 0.66 },
  { path: "web/app/apple-icon.png", size: 180, background: PARCHMENT, markRatio: 0.66 },
];

for (const job of jobs) {
  const target = join(root, job.path);
  mkdirSync(dirname(target), { recursive: true });
  const png = encodePng(job.size, rasterize(job.size, job));
  writeFileSync(target, png);
  console.log(`wrote ${job.path} (${job.size}x${job.size}, ${png.length} bytes)`);
}
console.log("brand assets regenerated from the canonical seal mark.");
