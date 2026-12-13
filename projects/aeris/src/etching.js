import { CanvasTexture } from 'three'

// Engraved traces and optical gratings use separate channels of one static mask.
export function makeEtching() {
  const canvas = document.createElement('canvas')
  canvas.width = 4096
  canvas.height = 1280
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.translate(2048, 640)
  ctx.scale(2, 2)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.globalCompositeOperation = 'lighter'

  function via(x, y, r) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillRect(x - r * .36, y - r * .36, r * .72, r * .72)
  }

  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(side, 1)
    // Bus lines follow the swept upper and lower lip, then fan in towards the eyes.
    for (const sign of [-1, 1]) {
      ctx.save()
      ctx.scale(1, sign)
      for (let i = 0; i < 16; ++i) {
        const y = 284 - (i * 6.5 + Math.floor(i / 4) * 9)
        const x = 916 - 14 * i
        const height = y - 46 - i * 3
        const finish = 34 + (i * 83) % 396
        ctx.strokeStyle = i % 4 === 0 ? '#ff0000' : '#a00000'
        ctx.fillStyle = '#f03000'
        ctx.lineWidth = i % 4 === 0 ? 2.1 : 1.15
        ctx.beginPath()
        ctx.moveTo(1024, y - 32)
        ctx.lineTo(x + 35, y - 32)
        ctx.lineTo(x + 3, y)
        ctx.lineTo(x - 110, y)
        ctx.lineTo(x - 110 - (y - height), height)
        ctx.lineTo(finish + 25, height)
        ctx.lineTo(finish, height - 25)
        ctx.stroke()
        via(finish, height - 25, 3 + (i % 3))
      }
      for (let i = 0; i < 11; ++i) {
        const y = 18 + i * 7 + Math.floor(i / 4) * 12
        const end = 252 + (i * 73) % 305
        ctx.strokeStyle = i % 3 === 0 ? '#ff3000' : '#a80000'
        ctx.lineWidth = i % 3 === 0 ? 2.3 : 1.25
        ctx.beginPath()
        ctx.moveTo(1024, y)
        ctx.lineTo(770 - i * 3, y)
        ctx.lineTo(723 - i * 3, y - 47)
        ctx.lineTo(628 - i * 5, y - 47)
        ctx.lineTo(581 - i * 5, y)
        ctx.lineTo(end, y)
        ctx.stroke()
        via(end, y, 3.5)
      }
      // Narrow contact pads at the ends of the coupler.
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = '#e80000'
        ctx.fillRect(938 + i % 4 * 14, 140 + Math.floor(i / 4) * 11, 9, 5)
        ctx.fillStyle = '#aa0000'
        ctx.fillRect(426 + i * 8, 280, 2.3, i % 4 ? 11 : 19)
      }
      ctx.restore()
    }

    // A fine diffractive grating and an interrupted collimator circle.
    ctx.strokeStyle = '#009000'
    ctx.lineWidth = 1.15
    for (let i = 0; i < 31; ++i) {
      const x = 140 + i * 10
      ctx.beginPath()
      ctx.moveTo(x - 50, 113)
      ctx.bezierCurveTo(x + 7, 27, x + 12, -43, x + 80, -128)
      ctx.stroke()
    }
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = '#009900'
      ctx.setLineDash(i % 2 ? [2.8, 6] : [])
      ctx.beginPath()
      ctx.arc(330, 0, 149 + 7 * i, -.81, 2.35)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(330, 0, 149 + 7 * i, 2.48, 5.12)
      ctx.stroke()
    }
    ctx.restore()
  }
  const map = new CanvasTexture(canvas)
  map.anisotropy = 4
  return map
}
