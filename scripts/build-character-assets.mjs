/* global Buffer */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { deflateSync } from 'node:zlib';

const SRC_IMAGE = resolve('apps/web/public/assets/concepts/characters_concept.jpg');
const SPRITES_DIR = resolve('apps/web/public/assets/sprites');
const PORTRAITS_DIR = resolve('apps/web/public/assets/portraits');

const SRC_W = 1376;

// Minimal CRC32 + PNG encoder for pure Node.js zero-dependency RGBA -> PNG
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function loadSourceRgba() {
  return execFileSync('convert', [SRC_IMAGE, '-depth', '8', 'rgba:-'], {
    maxBuffer: 20 * 1024 * 1024,
  });
}

function colorDist(r1, g1, b1, r2, g2, b2) {
  return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
}

/**
 * Extracts a rectangular region with flood-fill background removal from its borders,
 * preserving dark interior armor/robes while removing outer dark-navy backdrop cleanly.
 */
function extractSpriteRegion(srcBuf, region) {
  const { x0, y0, x1, y1 } = region;
  const rw = x1 - x0;
  const rh = y1 - y0;
  const out = Buffer.alloc(rw * rh * 4);

  // Sample background color from region corners
  const bgSamples = [
    [x0, y0],
    [x1 - 1, y0],
    [x0, y1 - 1],
    [x1 - 1, y1 - 1],
  ];
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  for (const [sx, sy] of bgSamples) {
    const si = (sy * SRC_W + sx) * 4;
    bgR += srcBuf[si];
    bgG += srcBuf[si + 1];
    bgB += srcBuf[si + 2];
  }
  bgR = Math.round(bgR / bgSamples.length);
  bgG = Math.round(bgG / bgSamples.length);
  bgB = Math.round(bgB / bgSamples.length);

  for (let y = 0; y < rh; y += 1) {
    for (let x = 0; x < rw; x += 1) {
      const si = ((y0 + y) * SRC_W + (x0 + x)) * 4;
      const di = (y * rw + x) * 4;
      out[di] = srcBuf[si];
      out[di + 1] = srcBuf[si + 1];
      out[di + 2] = srcBuf[si + 2];
      out[di + 3] = 255;
    }
  }

  // BFS flood-fill from outer border of the crop box
  const visited = new Uint8Array(rw * rh);
  const isBg = new Uint8Array(rw * rh);
  const queue = new Int32Array(rw * rh);
  let head = 0;
  let tail = 0;

  const pushIfBg = (x, y) => {
    if (x < 0 || y < 0 || x >= rw || y >= rh) return;
    const idx = y * rw + x;
    if (visited[idx] !== 0) return;
    const di = idx * 4;
    const d = colorDist(out[di], out[di + 1], out[di + 2], bgR, bgG, bgB);
    if (d <= 44) {
      visited[idx] = 1;
      isBg[idx] = 1;
      queue[tail] = idx;
      tail += 1;
    }
  };

  for (let x = 0; x < rw; x += 1) {
    pushIfBg(x, 0);
    pushIfBg(x, rh - 1);
  }
  for (let y = 0; y < rh; y += 1) {
    pushIfBg(0, y);
    pushIfBg(rw - 1, y);
  }

  while (head < tail) {
    const cur = queue[head];
    head += 1;
    const cx = cur % rw;
    const cy = Math.floor(cur / rw);
    pushIfBg(cx - 1, cy);
    pushIfBg(cx + 1, cy);
    pushIfBg(cx, cy - 1);
    pushIfBg(cx, cy + 1);
  }

  // Remove background & softly de-fringe immediate neighbors matching backdrop hue
  for (let y = 0; y < rh; y += 1) {
    for (let x = 0; x < rw; x += 1) {
      const idx = y * rw + x;
      const di = idx * 4;
      if (isBg[idx] === 1) {
        out[di + 3] = 0;
        continue;
      }
      // Check if adjacent to transparent bg
      const adjBg =
        (x > 0 && isBg[idx - 1] === 1) ||
        (x < rw - 1 && isBg[idx + 1] === 1) ||
        (y > 0 && isBg[idx - rw] === 1) ||
        (y < rh - 1 && isBg[idx + rw] === 1);
      if (adjBg) {
        const d = colorDist(out[di], out[di + 1], out[di + 2], bgR, bgG, bgB);
        if (d < 68) {
          out[di + 3] = Math.min(255, Math.max(0, Math.round(((d - 38) / 30) * 255)));
        }
      }
    }
  }

  // Trim tight bounding box of non-transparent pixels
  let minX = rw;
  let minY = rh;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < rh; y += 1) {
    for (let x = 0; x < rw; x += 1) {
      if (out[(y * rw + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const tw = Math.max(1, maxX - minX + 1);
  const th = Math.max(1, maxY - minY + 1);
  const trimmed = Buffer.alloc(tw * th * 4);
  for (let y = 0; y < th; y += 1) {
    const srcOff = ((minY + y) * rw + minX) * 4;
    out.copy(trimmed, y * tw * 4, srcOff, srcOff + tw * 4);
  }
  return { w: tw, h: th, data: trimmed };
}

/**
 * Nearest-neighbor crisp resize fitting inside targetW x targetH (aligned bottom-center).
 */
function fitNearest(sprite, targetW, targetH, padBottom = 2) {
  const scale = Math.min((targetW - 8) / sprite.w, (targetH - 8) / sprite.h);
  const dw = Math.max(1, Math.round(sprite.w * scale));
  const dh = Math.max(1, Math.round(sprite.h * scale));
  const ox = Math.floor((targetW - dw) / 2);
  const oy = Math.max(0, targetH - dh - padBottom);

  const canvas = Buffer.alloc(targetW * targetH * 4);
  for (let y = 0; y < dh; y += 1) {
    const sy = Math.min(sprite.h - 1, Math.floor((y / dh) * sprite.h));
    for (let x = 0; x < dw; x += 1) {
      const sx = Math.min(sprite.w - 1, Math.floor((x / dw) * sprite.w));
      const si = (sy * sprite.w + sx) * 4;
      const di = ((oy + y) * targetW + (ox + x)) * 4;
      canvas[di] = sprite.data[si];
      canvas[di + 1] = sprite.data[si + 1];
      canvas[di + 2] = sprite.data[si + 2];
      canvas[di + 3] = sprite.data[si + 3];
    }
  }
  return { w: targetW, h: targetH, data: canvas };
}

function cloneFrame(frame) {
  return { w: frame.w, h: frame.h, data: Buffer.from(frame.data) };
}

function shiftFrame(frame, dx, dy, glowBoost = 0, tint = null) {
  const { w, h, data } = frame;
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    const sy = y - dy;
    if (sy < 0 || sy >= h) continue;
    for (let x = 0; x < w; x += 1) {
      const sx = x - dx;
      if (sx < 0 || sx >= w) continue;
      const si = (sy * w + sx) * 4;
      const a = data[si + 3];
      if (a === 0) continue;
      let r = data[si];
      let g = data[si + 1];
      let b = data[si + 2];

      if (glowBoost !== 0 && (b > 160 || (r > 200 && g > 170))) {
        r = Math.min(255, Math.round(r + glowBoost));
        g = Math.min(255, Math.round(g + glowBoost * 1.1));
        b = Math.min(255, Math.round(b + glowBoost * 1.2));
      }
      if (tint) {
        r = Math.min(255, Math.round(r * (1 - tint.mix) + tint.r * tint.mix));
        g = Math.min(255, Math.round(g * (1 - tint.mix) + tint.g * tint.mix));
        b = Math.min(255, Math.round(b * (1 - tint.mix) + tint.b * tint.mix));
      }

      const di = (y * w + x) * 4;
      out[di] = r;
      out[di + 1] = g;
      out[di + 2] = b;
      out[di + 3] = a;
    }
  }
  return { w, h, data: out };
}

/**
 * Adds a breathing/floating deformation for crisp multi-frame idle animation.
 */
function makeBreathingFrame(base, upperShiftY, glowBoost) {
  const { w, h, data } = base;
  const splitY = Math.floor(h * 0.65);
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    const sy = y < splitY ? Math.min(h - 1, Math.max(0, y - upperShiftY)) : y;
    for (let x = 0; x < w; x += 1) {
      const si = (sy * w + x) * 4;
      const a = data[si + 3];
      if (a === 0) continue;
      let r = data[si];
      let g = data[si + 1];
      let b = data[si + 2];
      if (glowBoost > 0 && (b > 170 || (r > 210 && g > 170))) {
        r = Math.min(255, r + glowBoost);
        g = Math.min(255, g + glowBoost);
        b = Math.min(255, b + glowBoost);
      }
      const di = (y * w + x) * 4;
      out[di] = r;
      out[di + 1] = g;
      out[di + 2] = b;
      out[di + 3] = a;
    }
  }
  return { w, h, data: out };
}

function makeCastFrame(base, dx, auraColor) {
  const shifted = shiftFrame(base, dx, -1, 24);
  const { w, h, data } = shifted;
  const out = Buffer.from(data);
  // Add luminous edge aura along right/weapon edge
  for (let y = 2; y < h - 2; y += 1) {
    for (let x = 2; x < w - 2; x += 1) {
      const idx = (y * w + x) * 4;
      if (out[idx + 3] === 0) {
        const hasLeft = data[(y * w + (x - 1)) * 4 + 3] > 120;
        const hasNeighbor =
          data[((y - 1) * w + x) * 4 + 3] > 120 || data[((y + 1) * w + x) * 4 + 3] > 120;
        if (hasLeft && (x > w * 0.5 || hasNeighbor)) {
          out[idx] = auraColor.r;
          out[idx + 1] = auraColor.g;
          out[idx + 2] = auraColor.b;
          out[idx + 3] = 175;
        }
      }
    }
  }
  return { w, h, data: out };
}

function makeBoltFrame(size, phase) {
  const data = Buffer.alloc(size * size * 4);
  const cx = size / 2 + (phase === 1 ? 2 : 0);
  const cy = size / 2;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (x - cx) / 1.45;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 13) {
        const t = 1 - dist / 13;
        const di = (y * size + x) * 4;
        data[di] = Math.round(56 + t * 199);
        data[di + 1] = Math.round(189 + t * 66);
        data[di + 2] = 255;
        data[di + 3] = Math.round(Math.min(255, t * 300));
      }
    }
  }
  return { w: size, h: size, data };
}

function makeSparkFrame(size, crossRadius) {
  const data = Buffer.alloc(size * size * 4);
  const cx = Math.floor(size / 2);
  const cy = Math.floor(size / 2);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const adx = Math.abs(x - cx);
      const ady = Math.abs(y - cy);
      const onStar = (adx <= 1 && ady <= crossRadius) || (ady <= 1 && adx <= crossRadius);
      const dist = Math.sqrt(adx * adx + ady * ady);
      if (onStar || dist <= 3) {
        const di = (y * size + x) * 4;
        data[di] = 186;
        data[di + 1] = 230;
        data[di + 2] = 253;
        data[di + 3] = dist <= 3 ? 255 : 210;
      }
    }
  }
  return { w: size, h: size, data };
}

function makePortrait(sprite, accentRgb, size = 160) {
  const out = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  // Dark arcane radial vignette background
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) / (size * 0.7);
      const glow = Math.max(0, 1 - d);
      const di = (y * size + x) * 4;
      out[di] = Math.round(11 + glow * accentRgb.r * 0.25);
      out[di + 1] = Math.round(17 + glow * accentRgb.g * 0.25);
      out[di + 2] = Math.round(32 + glow * accentRgb.b * 0.28);
      out[di + 3] = 255;
    }
  }

  // Fit sprite centered with slight crop boost
  const fitted = fitNearest(sprite, size - 8, size - 8, 2);
  for (let y = 0; y < fitted.h; y += 1) {
    for (let x = 0; x < fitted.w; x += 1) {
      const si = (y * fitted.w + x) * 4;
      const sa = fitted.data[si + 3];
      if (sa === 0) continue;
      const di = ((y + 4) * size + (x + 4)) * 4;
      const alpha = sa / 255;
      out[di] = Math.round(out[di] * (1 - alpha) + fitted.data[si] * alpha);
      out[di + 1] = Math.round(out[di + 1] * (1 - alpha) + fitted.data[si + 1] * alpha);
      out[di + 2] = Math.round(out[di + 2] * (1 - alpha) + fitted.data[si + 2] * alpha);
    }
  }
  return encodePng(size, size, out);
}

// Exact non-overlapping crop regions on 1376x768 characters_concept.jpg
// Note: Lexi's quill reaches x=306 at y<210 while Veritus's sword starts at x=280 at y>275,
// so we use polygon/y-aware masking for Lexi & Veritus to keep both 100% intact!
const CHARACTER_SPECS = [
  {
    id: 'hero-lexi',
    portraitId: 'lexi',
    targetW: 136,
    targetH: 136,
    region: { x0: 40, y0: 50, x1: 312, y1: 365 },
    maskFn: (x, y) => !(x >= 278 && y >= 245), // exclude Veritus's lower-left sword tip
    aura: { r: 56, g: 189, b: 248 },
  },
  {
    id: 'hero-veritus',
    portraitId: 'veritus',
    targetW: 136,
    targetH: 136,
    region: { x0: 276, y0: 45, x1: 562, y1: 365 },
    maskFn: (x, y) => !(x <= 314 && y <= 235), // exclude Lexi's upper-right quill tip
    aura: { r: 96, g: 165, b: 250 },
  },
  {
    id: 'hero-echo',
    portraitId: 'echo',
    targetW: 136,
    targetH: 136,
    region: { x0: 632, y0: 68, x1: 838, y1: 365 },
    aura: { r: 45, g: 212, b: 191 },
  },
  {
    id: 'companion-pips',
    portraitId: 'pips',
    targetW: 76,
    targetH: 76,
    region: { x0: 892, y0: 102, x1: 1042, y1: 290 },
    aura: { r: 103, g: 232, b: 249 },
  },
  {
    id: 'npc-examiner',
    portraitId: 'examiner',
    targetW: 136,
    targetH: 136,
    region: { x0: 1080, y0: 42, x1: 1320, y1: 365 },
    aura: { r: 251, g: 191, b: 36 },
  },
  {
    id: 'guardian-imp',
    portraitId: 'imp',
    targetW: 136,
    targetH: 136,
    region: { x0: 55, y0: 500, x1: 325, y1: 742 },
    aura: { r: 244, g: 63, b: 94 },
  },
  {
    id: 'guardian-golem',
    portraitId: 'golem',
    targetW: 164,
    targetH: 164,
    region: { x0: 356, y0: 392, x1: 692, y1: 744 },
    aura: { r: 56, g: 189, b: 248 },
  },
  {
    id: 'guardian-phantom',
    portraitId: 'phantom',
    targetW: 156,
    targetH: 156,
    region: { x0: 728, y0: 408, x1: 972, y1: 742 },
    aura: { r: 192, g: 132, b: 252 },
  },
  {
    id: 'guardian-titan',
    portraitId: 'titan',
    targetW: 164,
    targetH: 164,
    region: { x0: 1020, y0: 392, x1: 1348, y1: 742 },
    aura: { r: 250, g: 204, b: 21 },
  },
];

mkdirSync(SPRITES_DIR, { recursive: true });
mkdirSync(PORTRAITS_DIR, { recursive: true });

const srcBuf = loadSourceRgba();
const atlasFrames = [];

for (const spec of CHARACTER_SPECS) {
  // Copy masked source region
  const masked = Buffer.from(srcBuf);
  if (spec.maskFn) {
    const bgR = srcBuf[0];
    const bgG = srcBuf[1];
    const bgB = srcBuf[2];
    for (let y = spec.region.y0; y < spec.region.y1; y += 1) {
      for (let x = spec.region.x0; x < spec.region.x1; x += 1) {
        if (!spec.maskFn(x, y)) {
          const i = (y * SRC_W + x) * 4;
          masked[i] = bgR;
          masked[i + 1] = bgG;
          masked[i + 2] = bgB;
        }
      }
    }
  }

  const rawSprite = extractSpriteRegion(masked, spec.region);
  writeFileSync(
    resolve(PORTRAITS_DIR, `${spec.portraitId}.png`),
    makePortrait(rawSprite, spec.aura, 160)
  );

  const base = fitNearest(rawSprite, spec.targetW, spec.targetH, 2);

  // Idle 4-frame cycle
  atlasFrames.push({ name: `${spec.id}-idle-0`, ...cloneFrame(base) });
  atlasFrames.push({ name: `${spec.id}-idle-1`, ...makeBreathingFrame(base, 1, 16) });
  atlasFrames.push({ name: `${spec.id}-idle-2`, ...makeBreathingFrame(base, 2, 28) });
  atlasFrames.push({ name: `${spec.id}-idle-3`, ...makeBreathingFrame(base, 1, 14) });

  if (spec.id.startsWith('hero-')) {
    atlasFrames.push({ name: `${spec.id}-cast-0`, ...shiftFrame(base, -4, 0, 10) });
    atlasFrames.push({ name: `${spec.id}-cast-1`, ...makeCastFrame(base, 7, spec.aura) });
    atlasFrames.push({ name: `${spec.id}-cast-2`, ...makeCastFrame(base, 3, spec.aura) });
    atlasFrames.push({
      name: `${spec.id}-hurt-0`,
      ...shiftFrame(base, -5, 0, 0, { r: 244, g: 63, b: 94, mix: 0.55 }),
    });
    atlasFrames.push({
      name: `${spec.id}-hurt-1`,
      ...shiftFrame(base, -2, 0, 0, { r: 244, g: 63, b: 94, mix: 0.25 }),
    });
  } else if (spec.id.startsWith('guardian-')) {
    atlasFrames.push({ name: `${spec.id}-attack-0`, ...shiftFrame(base, 4, 0, 14) });
    atlasFrames.push({ name: `${spec.id}-attack-1`, ...makeCastFrame(base, -7, spec.aura) });
    atlasFrames.push({ name: `${spec.id}-attack-2`, ...makeCastFrame(base, -3, spec.aura) });
    atlasFrames.push({
      name: `${spec.id}-hit-0`,
      ...shiftFrame(base, 5, 0, 0, { r: 186, g: 230, b: 253, mix: 0.65 }),
    });
    atlasFrames.push({
      name: `${spec.id}-hit-1`,
      ...shiftFrame(base, 2, 0, 0, { r: 56, g: 189, b: 248, mix: 0.3 }),
    });
  }
}

// Add FX frames
atlasFrames.push({ name: 'fx-arcane-bolt-0', ...makeBoltFrame(36, 0) });
atlasFrames.push({ name: 'fx-arcane-bolt-1', ...makeBoltFrame(36, 1) });
atlasFrames.push({ name: 'fx-arcane-bolt-2', ...makeBoltFrame(36, 2) });
atlasFrames.push({ name: 'fx-spark-0', ...makeSparkFrame(20, 7) });
atlasFrames.push({ name: 'fx-spark-1', ...makeSparkFrame(20, 4) });

// Shelf-pack frames into power-of-2-friendly atlas sheet (maxWidth = 1024)
const MAX_ATLAS_W = 1024;
const PADDING = 2;
let curX = PADDING;
let curY = PADDING;
let rowH = 0;
const placements = [];

for (const frame of atlasFrames) {
  if (curX + frame.w + PADDING > MAX_ATLAS_W) {
    curX = PADDING;
    curY += rowH + PADDING;
    rowH = 0;
  }
  placements.push({ frame, x: curX, y: curY });
  curX += frame.w + PADDING;
  if (frame.h > rowH) rowH = frame.h;
}

const atlasW = MAX_ATLAS_W;
const atlasH = curY + rowH + PADDING;
const atlasRgba = Buffer.alloc(atlasW * atlasH * 4);
const jsonFrames = {};

for (const { frame, x, y } of placements) {
  for (let fy = 0; fy < frame.h; fy += 1) {
    const srcOff = fy * frame.w * 4;
    const dstOff = ((y + fy) * atlasW + x) * 4;
    frame.data.copy(atlasRgba, dstOff, srcOff, srcOff + frame.w * 4);
  }
  jsonFrames[frame.name] = {
    frame: { x, y, w: frame.w, h: frame.h },
    rotated: false,
    trimmed: false,
    spriteSourceSize: { x: 0, y: 0, w: frame.w, h: frame.h },
    sourceSize: { w: frame.w, h: frame.h },
  };
}

writeFileSync(resolve(SPRITES_DIR, 'characters_atlas.png'), encodePng(atlasW, atlasH, atlasRgba));
writeFileSync(
  resolve(SPRITES_DIR, 'characters_atlas.json'),
  JSON.stringify(
    {
      frames: jsonFrames,
      meta: {
        app: 'ielts-quest-atlas-builder',
        version: '1.0',
        image: 'characters_atlas.png',
        format: 'RGBA8888',
        size: { w: atlasW, h: atlasH },
        scale: '1',
      },
    },
    null,
    2
  )
);

console.log(
  `Built characters_atlas.png (${String(atlasW)}x${String(atlasH)}, ${String(atlasFrames.length)} frames) and ${String(CHARACTER_SPECS.length)} portraits.`
);
