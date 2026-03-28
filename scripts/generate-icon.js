#!/usr/bin/env node
// Generates resources/pulse-icon.png
// 256x256 — amber rounded square background with white pulse/EKG waveform

const zlib = require('zlib')
const fs = require('fs')
const path = require('path')

const SIZE = 256
const pixels = Buffer.alloc(SIZE * SIZE * 4, 0)

function setPixel(x, y, r, g, b, a = 255) {
  x = Math.round(x); y = Math.round(y)
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return
  const i = (y * SIZE + x) * 4
  const srcA = a / 255
  const dstA = pixels[i + 3] / 255
  const outA = srcA + dstA * (1 - srcA)
  if (outA === 0) return
  pixels[i]     = Math.round((r * srcA + pixels[i]     * dstA * (1 - srcA)) / outA)
  pixels[i + 1] = Math.round((g * srcA + pixels[i + 1] * dstA * (1 - srcA)) / outA)
  pixels[i + 2] = Math.round((b * srcA + pixels[i + 2] * dstA * (1 - srcA)) / outA)
  pixels[i + 3] = Math.round(outA * 255)
}

// Rounded rectangle background
function fillRoundedRect(x0, y0, x1, y1, radius, r, g, b) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      // Distance to nearest corner center
      const cx = Math.max(x0 + radius, Math.min(x1 - radius, x))
      const cy = Math.max(y0 + radius, Math.min(y1 - radius, y))
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2)
      if (dist <= radius) {
        const aa = Math.max(0, Math.min(1, radius - dist + 0.5))
        setPixel(x, y, r, g, b, Math.round(aa * 255))
      }
    }
  }
}

function drawLine(x0, y0, x1, y1, thickness, r, g, b) {
  const dx = x1 - x0, dy = y1 - y0
  const steps = Math.ceil(Math.sqrt(dx * dx + dy * dy) * 3)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const cx = x0 + dx * t
    const cy = y0 + dy * t
    for (let py = Math.floor(cy - thickness); py <= Math.ceil(cy + thickness); py++) {
      for (let px = Math.floor(cx - thickness); px <= Math.ceil(cx + thickness); px++) {
        const dist = Math.sqrt((px - cx) ** 2 + (py - cy) ** 2)
        if (dist <= thickness) {
          const aa = Math.max(0, Math.min(1, thickness - dist + 0.5))
          setPixel(px, py, r, g, b, Math.round(aa * 255))
        }
      }
    }
  }
}

// Amber background — #f59e0b
const PAD = 12
fillRoundedRect(PAD, PAD, SIZE - PAD, SIZE - PAD, 48, 245, 158, 11)

// White EKG waveform — scaled to 256x256 canvas
const B = SIZE / 2 + 10  // baseline slightly below center
const L = 28             // left margin
const R = SIZE - 28      // right margin
const W = R - L

// Waveform keypoints (relative 0–1 along width, and y offsets from baseline)
const pts = [
  [0,    0],
  [0.22, 0],
  [0.30, -0.18],  // small bump
  [0.38, 0],
  [0.43, 0],
  [0.47, -0.72],  // main spike up
  [0.53, 0.30],   // dip below baseline
  [0.58, 0],
  [0.63, 0],
  [1.0,  0],
].map(([tx, ty]) => [L + tx * W, B + ty * (SIZE * 0.45)])

for (let i = 0; i < pts.length - 1; i++) {
  drawLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 10, 255, 255, 255)
}

// --- Build PNG ---
function crc32(buf) {
  if (!crc32.table) {
    crc32.table = Array.from({ length: 256 }, (_, i) => {
      let c = i
      for (let j = 0; j < 8; j++) c = (c & 1) ? 0xEDB88320 ^ (c >>> 1) : c >>> 1
      return c
    })
  }
  let crc = 0xFFFFFFFF
  for (const byte of buf) crc = crc32.table[(crc ^ byte) & 0xFF] ^ (crc >>> 8)
  return (crc ^ 0xFFFFFFFF) >>> 0
}

function pngChunk(type, data) {
  const t = Buffer.from(type)
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const crcBuf = Buffer.alloc(4); crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])))
  return Buffer.concat([len, t, data, crcBuf])
}

const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4)
ihdr[8] = 8; ihdr[9] = 6

const raw = Buffer.alloc(SIZE * (1 + SIZE * 4))
for (let y = 0; y < SIZE; y++) {
  raw[y * (1 + SIZE * 4)] = 0
  pixels.copy(raw, y * (1 + SIZE * 4) + 1, y * SIZE * 4, (y + 1) * SIZE * 4)
}

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  pngChunk('IEND', Buffer.alloc(0))
])

const outPath = path.join(__dirname, '..', 'resources', 'pulse-icon.png')
fs.writeFileSync(outPath, png)
console.log(`App icon written to ${outPath} (${png.length} bytes)`)
