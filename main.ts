// news-image-20261128: Procedural World News Poster for Saturday, 28 November 2026
// Node 22 stdlib only (node:fs, node:path, node:zlib).
// Deterministic, no external network, no clock/env reads besides MAKEFUN_OUTPUT_DIR.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync, deflateSync } from 'node:zlib';

const WIDTH = 1024;
const HEIGHT = 1024;

// Compressed 8x16 Terminus font bitmaps (Bold: 1520 bytes, Regular: 1520 bytes)
const FONT_B64 =
  'eNp1Vr+L3FYQFmIRSxCLuMKoOI4lqLgihSojgjiEEOY4TDD3BxhxmCUQFQcBs8VDhK1TGJEqRYorUvivEBhetSyuFkPMksqlucpcsSiZ9968eSNxNyy7b/SNZr759VjPm0psBH61ulqtxnjTNIP+NFqNIrH/+FE8e7YXUaRf2DdhHKfPf8H3sqbJ3n7ebj+/te7H/sI41RKHRoeDljh1IbMha0YU26kX9dC94A3eI3mZ3yAIFb+0ro0upNwdvn2RUqBdtjYVaAkPgEzdD07Pg4Dsg8XZ85UcgiDA0H3fH0GzeF6DLiXZD5ZASv6kYLg+t2C0HlNnGaOODjQ7qFrAs2cF0Jiycf5D11/Qd3uQXd+y+IP6MrrirvkfCYcMe+L7sJVatg8u/wdlMUz0nr1/cPlSOIyX4wDGudHPzDhst2trv/10f/9pa+17KxhvI78Oe+YPDl++HXakC4kiXH7yOOKn5SAChquAFu97wfr/n+Ubu3y4f32Gbckypu+Hr3JjdYU1jeX34cNqlTN/al7U+Nn88hQF61PXsDuwM3b+8hDF4HG+8p6SQW3bI89F0KoZpPrqEtj+Ywl6mv9AW5O9KSF0HfGzND0awoSjfRAI7l/ScGe8/5DXItACdTH2agKoH9lkXlTL9lqczv1Ti8UEP9IIED8s6eH+XzcfCtcTgPVIbX5nhMtJPaTpMdMVPcH0JmsYP8nro/rE759TCFWreKej+5rm5RZOoVJvXUN//Wf35BBERjxze3tJkoxxeNDqT2Lv++7dO3Fy0uF9/+aPn+dRtPzh+iXySZI4vaqq6kfrfuxvHi21RHOjw0FLtHQh4X5PRhTF1It66F7w2sfyMr+z2VzxWxYF7kdZvri6vilLnJd5fG4IXBDuz4BN0Tr91PfJ3g++O/m+bH3fx9BFUQjQLH4KkURZkj1YGgoR+StzhuvzBRhlY+osY9QxX00Oqjbj2bMCaEzZOP8Q35tjvcXmr7u7u7///K1l8Vv1hTicNH9BOGRYEN91VWqp1i7/tbJoJ3rB3v/J5UvhMF6GAxhh/ouZlqpCvawuX9X1q8sK7Qsrrb3v33fdRgn5v7m+ekH+8xIld/mVYsRPy1XuM9zFy4F+zvo/WL6Ry4f712fYFruPmlrXvZfET2FJYvltNlV1zvypeVHds/llS5TM5g+7Azszw/5ncxSDR+fVk6sOHu3WjST3L9QMUn11CUp3P6kSFDT/vrYme1NC6DriC72tEd97tPf9nPsvabhT3n/IK+QjoEJXl7fUj3QyL+r+7rS4+537pxbnE1zQCBA/XOnXNZtfhesJEHRfmvwWhJeTepSmx6Sr/nedYHgSJ4xfyeuj+sTvnxBCLVW8cHRfU31TaP1M9Z/9/b3pfsfT/+nTOjU=';

const fontBytes = inflateSync(Buffer.from(FONT_B64, 'base64'));
const boldFont = fontBytes.subarray(0, 1520);
const regFont = fontBytes.subarray(1520, 3040);

// Framebuffer: 1024x1024 RGB24
const fb = Buffer.alloc(WIDTH * HEIGHT * 3);

function setPixel(x: number, y: number, r: number, g: number, b: number, a: number = 255) {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) return;
  const idx = (y * WIDTH + x) * 3;
  if (a >= 255) {
    fb[idx] = r;
    fb[idx + 1] = g;
    fb[idx + 2] = b;
  } else if (a > 0) {
    const alpha = a / 255;
    const inv = 1 - alpha;
    fb[idx] = Math.round(r * alpha + fb[idx]! * inv);
    fb[idx + 1] = Math.round(g * alpha + fb[idx + 1]! * inv);
    fb[idx + 2] = Math.round(b * alpha + fb[idx + 2]! * inv);
  }
}

function fillRect(x: number, y: number, w: number, h: number, r: number, g: number, b: number, a: number = 255) {
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(WIDTH, Math.round(x + w));
  const y1 = Math.min(HEIGHT, Math.round(y + h));
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      setPixel(px, py, r, g, b, a);
    }
  }
}

function strokeRect(x: number, y: number, w: number, h: number, stroke: number, r: number, g: number, b: number, a: number = 255) {
  fillRect(x, y, w, stroke, r, g, b, a);
  fillRect(x, y + h - stroke, w, stroke, r, g, b, a);
  fillRect(x, y, stroke, h, r, g, b, a);
  fillRect(x + w - stroke, y, stroke, h, r, g, b, a);
}

function fillRoundRect(x: number, y: number, w: number, h: number, radius: number, r: number, g: number, b: number, a: number = 255) {
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  const x1 = Math.round(x + w);
  const y1 = Math.round(y + h);
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      let inside = true;
      if (px < x0 + radius && py < y0 + radius) {
        inside = (px - (x0 + radius)) ** 2 + (py - (y0 + radius)) ** 2 <= radius ** 2;
      } else if (px >= x1 - radius && py < y0 + radius) {
        inside = (px - (x1 - radius - 1)) ** 2 + (py - (y0 + radius)) ** 2 <= radius ** 2;
      } else if (px < x0 + radius && py >= y1 - radius) {
        inside = (px - (x0 + radius)) ** 2 + (py - (y1 - radius - 1)) ** 2 <= radius ** 2;
      } else if (px >= x1 - radius && py >= y1 - radius) {
        inside = (px - (x1 - radius - 1)) ** 2 + (py - (y1 - radius - 1)) ** 2 <= radius ** 2;
      }
      if (inside) setPixel(px, py, r, g, b, a);
    }
  }
}

function strokeRoundRect(x: number, y: number, w: number, h: number, radius: number, stroke: number, r: number, g: number, b: number, a: number = 255) {
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  const x1 = Math.round(x + w);
  const y1 = Math.round(y + h);
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      let outer = true;
      let inner = false;
      if (px < x0 + radius && py < y0 + radius) {
        const d = (px - (x0 + radius)) ** 2 + (py - (y0 + radius)) ** 2;
        outer = d <= radius ** 2;
        inner = d < (radius - stroke) ** 2;
      } else if (px >= x1 - radius && py < y0 + radius) {
        const d = (px - (x1 - radius - 1)) ** 2 + (py - (y0 + radius)) ** 2;
        outer = d <= radius ** 2;
        inner = d < (radius - stroke) ** 2;
      } else if (px < x0 + radius && py >= y1 - radius) {
        const d = (px - (x0 + radius)) ** 2 + (py - (y1 - radius - 1)) ** 2;
        outer = d <= radius ** 2;
        inner = d < (radius - stroke) ** 2;
      } else if (px >= x1 - radius && py >= y1 - radius) {
        const d = (px - (x1 - radius - 1)) ** 2 + (py - (y1 - radius - 1)) ** 2;
        outer = d <= radius ** 2;
        inner = d < (radius - stroke) ** 2;
      } else {
        inner = px >= x0 + stroke && px < x1 - stroke && py >= y0 + stroke && py < y1 - stroke;
      }
      if (outer && !inner) setPixel(px, py, r, g, b, a);
    }
  }
}

function fillCircle(cx: number, cy: number, radius: number, r: number, g: number, b: number, a: number = 255) {
  const r2 = radius * radius;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy <= r2) {
        setPixel(cx + dx, cy + dy, r, g, b, a);
      }
    }
  }
}

function strokeCircle(cx: number, cy: number, radius: number, stroke: number, r: number, g: number, b: number, a: number = 255) {
  const rOuter = radius * radius;
  const rInner = Math.max(0, radius - stroke) ** 2;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const d = dx * dx + dy * dy;
      if (d <= rOuter && d >= rInner) {
        setPixel(cx + dx, cy + dy, r, g, b, a);
      }
    }
  }
}

function drawLine(x0: number, y0: number, x1: number, y1: number, r: number, g: number, b: number, a: number = 255) {
  let dx = Math.abs(x1 - x0);
  let sx = x0 < x1 ? 1 : -1;
  let dy = -Math.abs(y1 - y0);
  let sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = Math.round(x0);
  let y = Math.round(y0);
  const endX = Math.round(x1);
  const endY = Math.round(y1);

  while (true) {
    setPixel(x, y, r, g, b, a);
    if (x === endX && y === endY) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function getCharMetrics(font: Uint8Array, code: number): { minC: number; maxC: number; width: number } {
  // Support special characters: middle dot (183 / 8226), en-dash (8211), em-dash (8212)
  if (code === 183 || code === 8226) return { minC: 2, maxC: 5, width: 4 }; // middle dot
  if (code === 8211) code = 45; // en-dash -> '-'
  if (code === 8212) code = 45; // em-dash -> '-'

  const idx = code >= 32 && code <= 126 ? code - 32 : 0;
  const offset = idx * 16;
  let minC = 8;
  let maxC = -1;
  for (let r = 0; r < 16; r++) {
    const row = font[offset + r]!;
    for (let c = 0; c < 8; c++) {
      if ((row & (1 << (7 - c))) !== 0) {
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }
  if (maxC === -1) {
    return { minC: 0, maxC: 0, width: code === 32 ? 4 : 6 };
  }
  return { minC, maxC, width: maxC - minC + 1 };
}

function drawChar(
  font: Uint8Array,
  code: number,
  x: number,
  y: number,
  scale: number,
  r: number,
  g: number,
  b: number,
  a: number = 255
): number {
  if (code === 183 || code === 8226) {
    // Custom centered dot glyph
    const dotX = x + Math.round(1 * scale);
    const dotY = y + Math.round(7 * scale);
    const s = Math.max(1, Math.round(2 * scale));
    fillRect(dotX, dotY, s, s, r, g, b, a);
    return Math.round(4 * scale);
  }
  if (code === 8211) code = 45;
  if (code === 8212) code = 45;

  const { minC, maxC, width } = getCharMetrics(font, code);
  if (code === 32) return Math.round(width * scale);

  const idx = code >= 32 && code <= 126 ? code - 32 : 0;
  const offset = idx * 16;

  for (let row = 0; row < 16; row++) {
    const bRow = font[offset + row]!;
    for (let col = minC; col <= maxC; col++) {
      if ((bRow & (1 << (7 - col))) !== 0) {
        const px = x + (col - minC) * scale;
        const py = y + row * scale;
        for (let dy = 0; dy < Math.ceil(scale); dy++) {
          for (let dx = 0; dx < Math.ceil(scale); dx++) {
            setPixel(Math.floor(px + dx), Math.floor(py + dy), r, g, b, a);
          }
        }
      }
    }
  }
  return Math.round(width * scale);
}

function measureText(font: Uint8Array, text: string, scale: number = 1, letterSpacing: number = 1): number {
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    const { width } = getCharMetrics(font, code);
    w += Math.round(width * scale) + letterSpacing;
  }
  return w > 0 ? w - letterSpacing : 0;
}

function drawText(
  font: Uint8Array,
  text: string,
  x: number,
  y: number,
  scale: number = 1,
  r: number = 255,
  g: number = 255,
  b: number = 255,
  a: number = 255,
  letterSpacing: number = 1
): number {
  let cx = x;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    const adv = drawChar(font, code, cx, y, scale, r, g, b, a);
    cx += adv + letterSpacing;
  }
  return cx - x;
}

function wrapText(font: Uint8Array, text: string, maxW: number, scale: number = 1, letterSpacing: number = 1): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let curLine: string[] = [];
  let curW = 0;
  const spaceW = Math.round(4 * scale) + letterSpacing;

  for (const word of words) {
    let wordW = measureText(font, word, scale, letterSpacing);
    const needed = curLine.length > 0 ? curW + spaceW + wordW : wordW;
    if (needed <= maxW) {
      curLine.push(word);
      curW = needed;
    } else {
      if (curLine.length > 0) lines.push(curLine.join(' '));
      curLine = [word];
      curW = wordW;
    }
  }
  if (curLine.length > 0) lines.push(curLine.join(' '));
  return lines;
}

// ---- PROCEDURAL PNG ENCODER (node:zlib, stdlib) ----
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = (crcTable[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8)) >>> 0;
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = data.length;
  const chunk = Buffer.alloc(12 + len);
  chunk.writeUInt32BE(len, 0);
  typeBuf.copy(chunk, 4);
  data.copy(chunk, 8);
  const toCrc = Buffer.concat([typeBuf, data]);
  chunk.writeUInt32BE(crc32(toCrc), 8 + len);
  return chunk;
}

function encodePNG(width: number, height: number, rgb: Buffer): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;
  ihdrData[9] = 2; // RGB color type
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;
  const ihdr = makeChunk('IHDR', ihdrData);

  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rawOffset = y * (width * 3 + 1);
    raw[rawOffset] = 0; // Filter: None
    rgb.copy(raw, rawOffset + 1, y * width * 3, (y + 1) * width * 3);
  }

  const idatData = deflateSync(raw, { level: 9 });
  const idat = makeChunk('IDAT', idatData);
  const iend = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdr, idat, iend]);
}

// ==========================================
// POSTER DRAWING ROUTINES
// ==========================================

function drawBackground() {
  // Deep midnight slate background
  fillRect(0, 0, WIDTH, HEIGHT, 15, 23, 42);

  // Subtle dark grid pattern for high-tech intelligence/editorial feel
  for (let y = 0; y < HEIGHT; y += 32) {
    for (let x = 0; x < WIDTH; x += 32) {
      setPixel(x, y, 30, 41, 59, 120);
    }
  }
}

function drawBanner() {
  // Top golden accent bar
  fillRect(0, 0, WIDTH, 5, 245, 158, 11);

  // Masthead container
  fillRect(16, 12, WIDTH - 32, 84, 15, 23, 42);
  strokeRoundRect(16, 12, WIDTH - 32, 84, 8, 2, 51, 65, 85);

  // Left intelligence wire badge
  fillRoundRect(28, 22, 130, 22, 4, 30, 41, 59);
  drawText(boldFont, 'GLOBAL INTELLIGENCE', 33, 25, 0.75, 251, 191, 36);

  // Center Main Title: "WORLD NEWS" (prominent, bold, tracked)
  const title = 'WORLD NEWS';
  const titleW = measureText(boldFont, title, 2.5, 4);
  const titleX = Math.round((WIDTH - titleW) / 2);
  drawText(boldFont, title, titleX, 22, 2.5, 248, 250, 252, 255, 4);

  // Right date code badge
  fillRoundRect(WIDTH - 158, 22, 130, 22, 4, 30, 41, 59);
  drawText(boldFont, 'ISSUE · 2026-11-28', WIDTH - 153, 25, 0.75, 148, 163, 184);

  // Subtitle banner: BINDING REQUIREMENT "WORLD NEWS / SATURDAY, 28 NOVEMBER 2026"
  const subtitle = 'SATURDAY, 28 NOVEMBER 2026';
  const subW = measureText(boldFont, subtitle, 1.25, 2);
  const subX = Math.round((WIDTH - subW) / 2);
  drawText(boldFont, subtitle, subX, 66, 1.25, 56, 189, 248, 255, 2);

  // Dividing rule below banner
  drawLine(28, 95, WIDTH - 28, 95, 71, 85, 105);
}

function drawCardContainer(x: number, y: number, w: number, h: number) {
  // Card base with rounded corners and drop shadow
  fillRoundRect(x + 2, y + 2, w, h, 8, 2, 6, 23, 160);
  fillRoundRect(x, y, w, h, 8, 24, 32, 47);
  strokeRoundRect(x, y, w, h, 8, 1, 51, 65, 85);
}

// Pictogram Drawing Functions
function drawPictogramKunar(px: number, py: number, pw: number, ph: number) {
  // Frame background
  fillRoundRect(px, py, pw, ph, 6, 15, 23, 42);
  strokeRoundRect(px, py, pw, ph, 6, 1, 51, 65, 85);

  // Schoolhouse building on left
  fillRect(px + 12, py + 55, 42, 42, 148, 163, 184); // school walls
  // Roof triangle
  for (let row = 0; row < 18; row++) {
    drawLine(px + 10 + row, py + 55 - row, px + 56 - row, py + 55 - row, 203, 213, 225);
  }
  // Belfry & flag
  fillRect(px + 30, py + 26, 6, 11, 241, 245, 249);
  drawLine(px + 33, py + 16, px + 33, py + 26, 203, 213, 225);
  fillRect(px + 34, py + 16, 9, 6, 239, 68, 68); // Red school flag
  // School door and windows
  fillRect(px + 28, py + 77, 10, 20, 51, 65, 85);
  fillRect(px + 16, py + 62, 8, 8, 254, 240, 138); // glowing window
  fillRect(px + 40, py + 62, 8, 8, 254, 240, 138); // glowing window

  // Explosives depot beside school (right side)
  fillRect(px + 62, py + 72, 34, 25, 71, 85, 105);
  strokeRect(px + 62, py + 72, 34, 25, 1, 239, 68, 68);

  // Massive explosion & blast plume
  fillCircle(px + 82, py + 48, 22, 249, 115, 22, 230); // Orange fireball
  fillCircle(px + 82, py + 46, 15, 250, 204, 21, 240); // Yellow core
  fillCircle(px + 82, py + 42, 9, 254, 240, 138, 255); // White hot center
  // Blast smoke plumes
  fillCircle(px + 70, py + 30, 12, 100, 116, 139, 200);
  fillCircle(px + 94, py + 28, 14, 71, 85, 105, 210);
  fillCircle(px + 82, py + 20, 13, 51, 65, 85, 220);
  // Radiating shockwave arcs
  strokeCircle(px + 82, py + 50, 30, 1, 251, 146, 60, 180);
  strokeCircle(px + 82, py + 50, 38, 1, 253, 186, 116, 120);

  // Label at bottom
  fillRoundRect(px + 8, py + ph - 22, pw - 16, 16, 3, 30, 41, 59);
  const cap = 'NEGLIGENCE BLAST';
  const cw = measureText(boldFont, cap, 0.7, 1);
  drawText(boldFont, cap, px + Math.round((pw - cw) / 2), py + ph - 20, 0.7, 250, 204, 21);
}

function drawPictogramTaiwan(px: number, py: number, pw: number, ph: number) {
  fillRoundRect(px, py, pw, ph, 6, 15, 23, 42);
  strokeRoundRect(px, py, pw, ph, 6, 1, 51, 65, 85);

  // Left: Ballot Box
  fillRect(px + 14, py + 50, 44, 46, 51, 65, 85);
  fillRect(px + 11, py + 44, 50, 8, 71, 85, 105);
  // Slot
  fillRect(px + 24, py + 47, 24, 2, 15, 23, 42);
  // Ballot paper sliding in
  fillRect(px + 28, py + 28, 16, 20, 248, 250, 252);
  // Green checkmark on ballot paper
  drawLine(px + 32, py + 38, px + 35, py + 42, 34, 197, 94);
  drawLine(px + 35, py + 42, px + 41, py + 32, 34, 197, 94);
  // "YES" text on box
  drawText(boldFont, '7.4M', px + 22, py + 64, 0.75, 34, 197, 94);
  drawText(boldFont, 'YES', px + 24, py + 78, 0.75, 255, 255, 255);

  // Right: Atom Symbol (Nuclear return)
  const acx = px + 92;
  const acy = py + 52;
  // Center nucleus
  fillCircle(acx, acy, 8, 245, 158, 11);
  fillCircle(acx, acy, 4, 254, 240, 138);

  // 3 Electron orbital rings at angles
  for (let a = 0; a < 360; a += 4) {
    const rad = (a * Math.PI) / 180;
    // Ring 1 (horizontal ellipse)
    const rx1 = 28 * Math.cos(rad);
    const ry1 = 12 * Math.sin(rad);
    setPixel(acx + rx1, acy + ry1, 56, 189, 248, 180);

    // Ring 2 (rotated 60 deg)
    const cos60 = 0.5;
    const sin60 = 0.866;
    const rx2 = rx1 * cos60 - ry1 * sin60;
    const ry2 = rx1 * sin60 + ry1 * cos60;
    setPixel(acx + rx2, acy + ry2, 56, 189, 248, 180);

    // Ring 3 (rotated -60 deg)
    const rx3 = rx1 * cos60 + ry1 * sin60;
    const ry3 = -rx1 * sin60 + ry1 * cos60;
    setPixel(acx + rx3, acy + ry3, 56, 189, 248, 180);
  }
  // Electrons on orbits
  fillCircle(acx + 28, acy, 3, 248, 250, 252);
  fillCircle(acx - 14, acy + 24, 3, 248, 250, 252);
  fillCircle(acx - 14, acy - 24, 3, 248, 250, 252);

  // Label at bottom
  fillRoundRect(px + 8, py + ph - 22, pw - 16, 16, 3, 30, 41, 59);
  const cap = 'NUCLEAR REFERENDUM';
  const cw = measureText(boldFont, cap, 0.65, 1);
  drawText(boldFont, cap, px + Math.round((pw - cw) / 2), py + ph - 20, 0.65, 56, 189, 248);
}

function drawPictogramVictoria(px: number, py: number, pw: number, ph: number) {
  fillRoundRect(px, py, pw, ph, 6, 15, 23, 42);
  strokeRoundRect(px, py, pw, ph, 6, 1, 51, 65, 85);

  // Victorian Parliament House Facade
  const bx = px + 14;
  const by = py + 38;
  // Grand steps base
  fillRect(bx, by + 48, 76, 10, 71, 85, 105);
  fillRect(bx + 4, by + 44, 68, 5, 100, 116, 139);

  // 6 Classical Columns
  for (let c = 0; c < 6; c++) {
    fillRect(bx + 6 + c * 12, by + 16, 6, 28, 226, 232, 240);
  }
  // Colonnade top beam
  fillRect(bx + 3, by + 12, 70, 5, 203, 213, 225);
  // Triangular Pediment
  for (let r = 0; r < 14; r++) {
    drawLine(bx + 4 + r * 2.5, by + 12 - r, bx + 72 - r * 2.5, by + 12 - r, 203, 213, 225);
  }
  // Central dome & flagpole
  fillCircle(bx + 38, by - 4, 12, 148, 163, 184);
  drawLine(bx + 38, by - 16, bx + 38, by - 4, 248, 250, 252);
  fillRect(bx + 39, by - 16, 10, 6, 37, 99, 235); // Blue flag

  // Right side: Blue Coalition Landslide Arrow
  const ax = px + 98;
  const ay = py + 36;
  fillRect(ax - 4, ay + 20, 12, 38, 37, 99, 235);
  // Arrow head pointing up
  for (let r = 0; r < 18; r++) {
    drawLine(ax + 2 - r, ay + 20 - r, ax + 2 + r, ay + 20 - r, 37, 99, 235);
  }
  drawText(boldFont, 'WIN', ax - 8, ay + 36, 0.75, 255, 255, 255);

  // Label at bottom
  fillRoundRect(px + 8, py + ph - 22, pw - 16, 16, 3, 30, 41, 59);
  const cap = 'PREMIER-ELECT WILSON';
  const cw = measureText(boldFont, cap, 0.65, 1);
  drawText(boldFont, cap, px + Math.round((pw - cw) / 2), py + ph - 20, 0.65, 96, 165, 250);
}

function drawPictogramMyanmar(px: number, py: number, pw: number, ph: number) {
  fillRoundRect(px, py, pw, ph, 6, 15, 23, 42);
  strokeRoundRect(px, py, pw, ph, 6, 1, 51, 65, 85);

  // Left: Intertwined wedding rings (displaced couple wedding prep)
  strokeCircle(px + 28, py + 34, 12, 3, 251, 191, 36);
  strokeCircle(px + 44, py + 34, 12, 3, 251, 191, 36);
  // Gem glint
  fillRect(px + 27, py + 20, 3, 3, 255, 255, 255);

  // Village stilt houses in Moe Bye
  fillRect(px + 14, py + 72, 32, 18, 120, 85, 50); // Wooden house
  // Stilt posts
  drawLine(px + 18, py + 90, px + 18, py + 98, 90, 60, 30);
  drawLine(px + 30, py + 90, px + 30, py + 98, 90, 60, 30);
  drawLine(px + 42, py + 90, px + 42, py + 98, 90, 60, 30);
  // Palm tree
  drawLine(px + 52, py + 65, px + 54, py + 98, 100, 70, 30);
  fillCircle(px + 54, py + 62, 8, 34, 197, 94);

  // Right: Military Jet Silhouette diving
  const jx = px + 94;
  const jy = py + 34;
  // Slender swept jet fuselage
  drawLine(jx - 24, jy - 14, jx + 18, jy + 12, 239, 68, 68);
  drawLine(jx - 23, jy - 13, jx + 19, jy + 13, 239, 68, 68);
  drawLine(jx - 22, jy - 12, jx + 20, jy + 14, 239, 68, 68);
  // Swept delta wings
  for (let w = 0; w < 14; w++) {
    drawLine(jx - 4 + w, jy - 2 + w, jx + 12, jy - 14, 239, 68, 68);
    drawLine(jx - 4 + w, jy - 2 + w, jx - 16, jy + 16, 239, 68, 68);
  }
  // Twin stabilizers at tail
  drawLine(jx - 22, jy - 12, jx - 16, jy - 20, 239, 68, 68);
  drawLine(jx - 20, jy - 10, jx - 26, jy - 4, 239, 68, 68);

  // Airstrike impact blast on prep site
  fillCircle(px + 86, py + 82, 17, 239, 68, 68, 220);
  fillCircle(px + 86, py + 82, 11, 245, 158, 11, 240);
  fillCircle(px + 86, py + 82, 5, 254, 240, 138, 255);
  strokeCircle(px + 86, py + 82, 25, 1, 248, 113, 113, 160);

  // Label at bottom
  fillRoundRect(px + 8, py + ph - 22, pw - 16, 16, 3, 30, 41, 59);
  const cap = 'ABOUT 20 KILLED';
  const cw = measureText(boldFont, cap, 0.7, 1);
  drawText(boldFont, cap, px + Math.round((pw - cw) / 2), py + ph - 20, 0.7, 248, 113, 113);
}

function drawPictogramUkraine(px: number, py: number, pw: number, ph: number) {
  fillRoundRect(px, py, pw, ph, 6, 15, 23, 42);
  strokeRoundRect(px, py, pw, ph, 6, 1, 51, 65, 85);

  // City skyline (Kyiv silhouette)
  fillRect(px + 12, py + 66, 18, 32, 51, 65, 85);
  fillRect(px + 33, py + 52, 22, 46, 71, 85, 105);
  // Church dome
  fillCircle(px + 64, py + 68, 10, 234, 179, 8); // Gold dome
  fillRect(px + 58, py + 72, 12, 26, 71, 85, 105);
  drawLine(px + 64, py + 54, px + 64, py + 58, 234, 179, 8); // Cross
  // Radio tower
  drawLine(px + 82, py + 45, px + 76, py + 98, 100, 116, 139);
  drawLine(px + 82, py + 45, px + 88, py + 98, 100, 116, 139);
  drawLine(px + 78, py + 70, px + 86, py + 70, 100, 116, 139);
  fillRect(px + 81, py + 43, 3, 3, 239, 68, 68); // Red beacon
  fillRect(px + 94, py + 60, 24, 38, 51, 65, 85);

  // Delta-wing drones flying in both directions
  // Drone 1: heading right (Russian drone)
  const d1x = px + 30;
  const d1y = py + 26;
  drawLine(d1x, d1y, d1x - 14, d1y - 8, 239, 68, 68);
  drawLine(d1x, d1y, d1x - 14, d1y + 8, 239, 68, 68);
  drawLine(d1x - 14, d1y - 8, d1x - 14, d1y + 8, 239, 68, 68);
  fillCircle(d1x - 5, d1y, 2, 255, 255, 255);

  // Drone 2: heading left (Ukrainian drone)
  const d2x = px + 96;
  const d2y = py + 22;
  drawLine(d2x, d2y, d2x + 14, d2y - 8, 56, 189, 248);
  drawLine(d2x, d2y, d2x + 14, d2y + 8, 56, 189, 248);
  drawLine(d2x + 14, d2y - 8, d2x + 14, d2y + 8, 56, 189, 248);
  fillCircle(d2x + 5, d2y, 2, 255, 255, 255);

  // Anti-aircraft tracer streaks
  drawLine(px + 20, py + 80, px + 50, py + 35, 250, 204, 21);
  drawLine(px + 90, py + 85, px + 65, py + 40, 250, 204, 21);

  // Label at bottom
  fillRoundRect(px + 8, py + ph - 22, pw - 16, 16, 3, 30, 41, 59);
  const cap = 'DRONES FLY BOTH WAYS';
  const cw = measureText(boldFont, cap, 0.65, 1);
  drawText(boldFont, cap, px + Math.round((pw - cw) / 2), py + ph - 20, 0.65, 250, 204, 21);
}

function drawPictogramRiyadh(px: number, py: number, pw: number, ph: number) {
  fillRoundRect(px, py, pw, ph, 6, 15, 23, 42);
  strokeRoundRect(px, py, pw, ph, 6, 1, 51, 65, 85);

  // Riyadh Kingdom Centre silhouette
  const kx = px + 32;
  const ky = py + 38;
  fillRect(kx - 10, ky + 25, 20, 60, 71, 85, 105);
  // Parabolic opening at top
  for (let r = 0; r < 25; r++) {
    drawLine(kx - 10, ky + 25 - r, kx + 10, ky + 25 - r, 71, 85, 105);
  }
  fillCircle(kx, ky + 12, 6, 15, 23, 42); // Sky opening cut
  fillRect(px + 12, py + 75, 16, 23, 51, 65, 85);

  // Defense Shield Arc over Riyadh
  for (let a = 180; a <= 360; a += 5) {
    const rad = (a * Math.PI) / 180;
    const sx = px + 44 + 40 * Math.cos(rad);
    const sy = py + 95 + 50 * Math.sin(rad);
    setPixel(sx, sy, 129, 140, 248, 200);
    setPixel(sx, sy - 1, 165, 180, 252, 160);
  }

  // Interceptor missile trail meeting cruise missile
  const mx = px + 92;
  const my = py + 38;
  // Interceptor trail from ground
  drawLine(px + 55, py + 90, mx, my, 56, 189, 248);
  // Incoming cruise missile trail
  drawLine(px + 120, py + 20, mx, my, 239, 68, 68);

  // Interception mid-air explosion (missile stopped)
  fillCircle(mx, my, 14, 249, 115, 22, 220);
  fillCircle(mx, my, 8, 250, 204, 21, 240);
  fillCircle(mx, my, 4, 255, 255, 255, 255);
  strokeCircle(mx, my, 20, 1, 253, 186, 116, 150);

  // Label at bottom
  fillRoundRect(px + 8, py + ph - 22, pw - 16, 16, 3, 30, 41, 59);
  const cap = 'MISSILE INTERCEPTED';
  const cw = measureText(boldFont, cap, 0.65, 1);
  drawText(boldFont, cap, px + Math.round((pw - cw) / 2), py + ph - 20, 0.65, 167, 139, 250);
}

// Draw a single Story Card
interface StoryCard {
  num: number;
  region: string;
  badgeBg: [number, number, number];
  headline: string;
  bullets: [string, string];
  attributionText: string;
  drawPic: (px: number, py: number, pw: number, ph: number) => void;
}

const stories: StoryCard[] = [
  {
    num: 1,
    region: 'AFGHANISTAN · ASADABAD, KUNAR',
    badgeBg: [220, 38, 38], // Crimson red
    headline: 'SCHOOL BLAST KILLS 10, WOUNDS 110',
    bullets: [
      'Explosives depot beside a school in Asadabad, Kunar, blows up',
      'Officials blame negligence at a mining-explosives store; most victims children'
    ],
    attributionText: 'ATTRIBUTION: Afghan officials blame negligence at depot; toll 10 dead, 110 wounded (AP/Reuters)',
    drawPic: drawPictogramKunar
  },
  {
    num: 2,
    region: 'TAIWAN · REFERENDUM & LOCAL VOTES',
    badgeBg: [5, 150, 105], // Emerald green
    headline: 'TAIWAN BACKS NUCLEAR RETURN',
    bullets: [
      'Referendum passes: 7.4m yes votes scrap the nuclear-free policy',
      'KMT holds Taipei and New Taipei in local elections; DPP keeps Kaohsiung'
    ],
    attributionText: 'ATTRIBUTION: CNA count shows 7.4M yes scrap policy; CEC formal release due 4 Dec (AP/Reuters)',
    drawPic: drawPictogramTaiwan
  },
  {
    num: 3,
    region: 'AUSTRALIA · VICTORIA STATE ELECTION',
    badgeBg: [79, 70, 229], // Indigo
    headline: '12 YEARS OF LABOR END IN VICTORIA',
    bullets: [
      'Liberal–National Coalition wins in a landslide',
      "Jess Wilson, 36, to be the state's first elected female premier"
    ],
    attributionText: 'ATTRIBUTION: Wilson is premier-elect awaiting swearing-in; seat counting ongoing (Reuters/ABC)',
    drawPic: drawPictogramVictoria
  },
  {
    num: 4,
    region: 'MYANMAR · SHAN–KARENNI BORDER',
    badgeBg: [217, 119, 6], // Amber orange
    headline: 'WEDDING HIT BY AIRSTRIKE: ABOUT 20 KILLED',
    bullets: [
      'Strike hits wedding preparations in Moe Bye, Shan–Karenni border',
      'Rescuers say 21 dead, five of them children; witnesses spoke to AFP'
    ],
    attributionText: 'ATTRIBUTION: "About 20" killed per witnesses; rescuers say 21 dead (AFP/BBC). Displaced couple.',
    drawPic: drawPictogramMyanmar
  },
  {
    num: 5,
    region: 'UKRAINE · AIR WAR & BORDER CASUALTIES',
    badgeBg: [2, 132, 199], // Sky blue
    headline: 'AT LEAST 10 KILLED AS DRONES FLY BOTH WAYS',
    bullets: [
      'Russian drones kill at least 10 across Ukraine, incl. a woman in Kyiv',
      'Russia says it downed 1,246 Ukrainian drones overnight — a near-record claim'
    ],
    attributionText: "ATTRIBUTION: 1,246 is Russia's claim (near-record); Russian strikes killed at least 10 across Ukraine",
    drawPic: drawPictogramUkraine
  },
  {
    num: 6,
    region: 'SAUDI ARABIA · RIYADH AIR DEFENSE',
    badgeBg: [124, 58, 237], // Purple
    headline: 'MISSILE AIMED AT RIYADH INTERCEPTED',
    bullets: [
      'Saudi-led coalition says a Houthi cruise missile was stopped overnight',
      'Houthis claim attacks on Riyadh airport and energy sites'
    ],
    attributionText: 'ATTRIBUTION: Saudi coalition says cruise missile stopped; Houthis claim airport/energy sites targeted',
    drawPic: drawPictogramRiyadh
  }
];

function drawCard(card: StoryCard, x: number, y: number, w: number, h: number) {
  drawCardContainer(x, y, w, h);

  // Region Badge Pill (top left)
  const [br, bg, bb] = card.badgeBg;
  fillRoundRect(x + 14, y + 10, measureText(boldFont, card.region, 0.7, 1) + 14, 18, 4, br, bg, bb);
  drawText(boldFont, card.region, x + 21, y + 13, 0.7, 255, 255, 255);

  // Story Index Tag (top right)
  const numStr = `#0${card.num}`;
  fillRoundRect(x + w - 46, y + 10, 32, 18, 4, 30, 41, 59);
  drawText(boldFont, numStr, x + w - 41, y + 13, 0.7, 148, 163, 184);

  // Headline (Scale 1.3, crisp white bold)
  drawText(boldFont, card.headline, x + 14, y + 36, 1.3, 248, 250, 252, 255, 1);

  // Thin separator rule below headline
  drawLine(x + 14, y + 66, x + w - 14, y + 66, 51, 65, 85);

  // Pictogram (Left Box: 132x140)
  const picX = x + 14;
  const picY = y + 74;
  const picW = 132;
  const picH = 142;
  card.drawPic(picX, picY, picW, picH);

  // Bullets Area (Right side: width 316px)
  const bulletsX = x + 158;
  const maxBulletW = w - 172;

  // Bullet 1
  let curY = y + 78;
  // Glowing rounded bullet marker
  fillRoundRect(bulletsX, curY + 4, 6, 6, 2, 245, 158, 11);
  const b1Clean = card.bullets[0];
  const b1Lines = wrapText(regFont, b1Clean, maxBulletW - 14, 1.0, 1);
  for (const line of b1Lines) {
    drawText(regFont, line, bulletsX + 14, curY, 1.0, 226, 232, 240);
    curY += 18;
  }

  // Bullet 2
  curY = Math.max(curY + 6, y + 130);
  fillRoundRect(bulletsX, curY + 4, 6, 6, 2, 245, 158, 11);
  const b2Clean = card.bullets[1];
  const b2Lines = wrapText(regFont, b2Clean, maxBulletW - 14, 1.0, 1);
  for (const line of b2Lines) {
    drawText(regFont, line, bulletsX + 14, curY, 1.0, 226, 232, 240);
    curY += 18;
  }

  // Attribution banner at bottom of card
  const attY = y + 230;
  fillRoundRect(x + 14, attY, w - 28, 48, 4, 15, 23, 42);
  strokeRoundRect(x + 14, attY, w - 28, 48, 4, 1, 30, 41, 59);

  const attClean = card.attributionText.replace(/–/g, '-').replace(/—/g, '-');
  const attLines = wrapText(regFont, attClean, w - 44, 0.82, 1);
  let ay = attY + 7;
  for (const aline of attLines) {
    drawText(regFont, aline, x + 22, ay, 0.82, 148, 163, 184);
    ay += 16;
  }
}

function drawFooter() {
  const fy = 1004;
  fillRect(0, fy, WIDTH, 20, 15, 23, 42);
  drawLine(0, fy, WIDTH, fy, 51, 65, 85);

  const footerText = 'make.fun news-image-20261128 · SATURDAY, 28 NOVEMBER 2026 · VERIFIED GLOBAL WIRE';
  const fw = measureText(boldFont, footerText, 0.8, 1);
  const fx = Math.round((WIDTH - fw) / 2);
  drawText(boldFont, footerText, fx, fy + 4, 0.8, 100, 116, 139);
}

// ==========================================
// MAIN EXECUTION
// ==========================================

function main() {
  drawBackground();
  drawBanner();

  // 2 Columns x 3 Rows grid
  const colW = 488;
  const rowH = 290;
  const col0X = 16;
  const col1X = 520;
  const rowYs = [106, 404, 702];

  for (let i = 0; i < 6; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = col === 0 ? col0X : col1X;
    const y = rowYs[row]!;
    drawCard(stories[i]!, x, y, colW, rowH);
  }

  drawFooter();

  // Encode PNG
  const pngBuffer = encodePNG(WIDTH, HEIGHT, fb);

  // Write single output
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, 'entry.png');
  writeFileSync(outPath, pngBuffer);
  console.log(`Successfully generated ${outPath} (${pngBuffer.length} bytes, ${WIDTH}x${HEIGHT})`);
}

main();
