#!/usr/bin/env node
// Generates resources/tray-iconTemplate@2x.png
// 44x44 pulse/EKG waveform on transparent background (macOS template image)
// macOS auto-inverts template images for light/dark menu bars

const zlib = require('zlib')
const fs = require('fs')
const path = require('path')

const SIZE = 44
const pixels = Buffer.alloc(SIZE * SIZE * 4, 0)

function setPixel(x, y, a = 255) {
  x = Math.round(x); y = Math.round(y)
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return
  const i = (y * SIZE + x) * 4
  const srcA = a / 255
  const dstA = pixels[i + 3] / 255
  const outA = srcA + dstA * (1 - srcA)
  if (outA === 0) return
  pixels[i] = 0; pixels[i + 1] = 0; pixels[i + 2] = 0
  pixels[i + 3] = Math.round(outA * 255)
}

function drawLine(x0, y0, x1, y1, thickness = 2) {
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
          setPixel(px, py, Math.round(aa * 255))
        }
      }
    }
  }
}

// EKG waveform — baseline at y=23, fits 44x44
const B = 23  // baseline
const points = [
  [2,  B],      // flat start
  [11, B],
  [14, B - 5],  // small bump up
  [17, B],      // back to baseline
  [19, B],
  [21, 7],      // spike up
  [23, B + 9],  // dip below
  [25, B],      // return to baseline
  [27, B],
  [42, B],      // flat end
]

for (let i = 0; i < points.length - 1; i++) {
  drawLine(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], 1.8)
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

const outPath = path.join(__dirname, '..', 'resources', 'tray-iconTemplate@2x.png')
fs.writeFileSync(outPath, png)
console.log(`Tray icon written to ${outPath} (${png.length} bytes)`)
