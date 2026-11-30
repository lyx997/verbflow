// 生成 PWA 图标（无第三方依赖）：圆角方形 + “V”形流线
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const BG = [59, 91, 219]
const FG = [255, 255, 255]
const PTS = [[0.27, 0.33], [0.5, 0.71], [0.73, 0.33]]
const STROKE = 0.115

function crc32(buf) {
  let c, crc = 0xffffffff
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    crc = (crc >>> 8) ^ c
  }
  return (crc ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}
function render(size, { maskable = false } = {}) {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  const r = maskable ? 0 : 0.22
  const scale = maskable ? 0.72 : 1
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0
    for (let x = 0; x < size; x++) {
      let a = 0, fg = 0
      const S = 3 // 超采样抗锯齿
      for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
        const u = (x + (sx + 0.5) / S) / size, v = (y + (sy + 0.5) / S) / size
        // 圆角矩形
        const qx = Math.max(Math.abs(u - 0.5) - (0.5 - r), 0), qy = Math.max(Math.abs(v - 0.5) - (0.5 - r), 0)
        const inside = Math.hypot(qx, qy) <= r || r === 0
        if (!inside) continue
        a++
        const cu = 0.5 + (u - 0.5) / scale, cv = 0.5 + (v - 0.5) / scale
        const d = Math.min(segDist(cu, cv, ...PTS[0], ...PTS[1]), segDist(cu, cv, ...PTS[1], ...PTS[2]))
        if (d <= STROKE / 2) fg++
      }
      const n = S * S
      const o = y * (size * 4 + 1) + 1 + x * 4
      const f = a ? fg / a : 0
      for (let c = 0; c < 3; c++) raw[o + c] = Math.round(BG[c] * (1 - f) + FG[c] * f)
      raw[o + 3] = Math.round((a / n) * 255)
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
writeFileSync('public/icon-192.png', render(192))
writeFileSync('public/icon-512.png', render(512))
writeFileSync('public/icon-maskable-512.png', render(512, { maskable: true }))
writeFileSync('public/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="rgb(${BG})"/><polyline points="27,33 50,71 73,33" fill="none" stroke="#fff" stroke-width="11.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`)
console.log('icons generated')
