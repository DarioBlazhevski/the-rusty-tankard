import * as THREE from 'three'

// Small procedural surface patterns. A fixed seed keeps the weave and glass consistent.
export function paint(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function weather(ctx, w, h, strength) {
  const image = ctx.getImageData(0, 0, w, h)
  let seed = 471
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647
    const factor = 1 + strength * (seed / 2147483647 - 0.5)
    for (let j = 0; j < 3; j++) image.data[i + j] *= factor
  }
  ctx.putImageData(image, 0, 0)
}

export function rugPattern(c, w, h) {
  const red = '#952f22',
    navy = '#203341',
    cream = '#e8bc79',
    jade = '#52716b'
  function diamond(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(x, y - r)
    c.lineTo(x + r, y)
    c.lineTo(x, y + r)
    c.lineTo(x - r, y)
    c.fill()
  }
  function star(x, y, r) {
    diamond(x, y, r, cream)
    diamond(x, y, r * 0.89, navy)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      diamond(x + Math.cos(a) * r * 0.52, y + Math.sin(a) * r * 0.52, r * 0.19, i % 2 ? red : cream)
    }
    diamond(x, y, r * 0.42, jade)
    diamond(x, y, r * 0.32, cream)
    diamond(x, y, r * 0.22, red)
  }
  c.fillStyle = red
  c.fillRect(0, 0, w, h)
  for (let y = 56; y < h; y += 64)
    for (let x = 32; x < w; x += 64) {
      diamond(x, y, 27, '#722020')
      diamond(x, y, 18, red)
      diamond(x, y, 6, '#ce7843')
    }
  for (let y = 192; y < h - 160; y += 160) for (let x = 192; x < w - 160; x += 160) star(x, y, 62)
  star(w / 2, h / 2, 320)
  for (const [inset, width, color] of [
    [4, 8, navy],
    [17, 5, cream],
    [30, 8, navy],
    [80, 76, navy],
    [44, 3, cream],
    [116, 3, cream],
    [129, 6, cream],
    [138, 4, navy],
  ]) {
    c.strokeStyle = color
    c.lineWidth = width
    c.strokeRect(inset, inset, w - inset * 2, h - inset * 2)
  }
  for (let i = 80; i < w; i += 80) for (let y of [80, h - 80]) star(i, y, 34)
  for (let i = 160; i < h - 80; i += 80) for (let x of [80, w - 80]) star(x, i, 34)
  c.fillStyle = '#15090544'
  for (let i = 0; i < h; i += 3) c.fillRect(0, i, w, 1)
  weather(c, w, h, 1.1)
}

export function leadedGlass(c, w, h) {
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#28446a')
  sky.addColorStop(0.58, '#aee5ff')
  sky.addColorStop(1, '#477087')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#19222c'
  c.lineWidth = 5
  for (let j = 0; j < 22; j++)
    for (let i = -1; i < 6; i++) {
      let x = 96 * i + 48 * (j % 2),
        y = 68 * j
      c.beginPath()
      c.moveTo(x, y - 68)
      c.lineTo(x + 48, y)
      c.lineTo(x, y + 68)
      c.lineTo(x - 48, y)
      c.closePath()
      c.fillStyle = ['#c8efff45', '#678baa11', '#1b2d4a55', '#689ed466'][(j * 7 + i * i + 5) % 4]
      c.fill()
      c.stroke()
    }
  for (let d of [10, 28, 39]) {
    c.strokeStyle = d === 28 ? '#d3a456' : '#1c2c3e'
    c.lineWidth = d === 28 ? 11 : 7
    c.strokeRect(d, d, w - 2 * d, h - 2 * d)
  }
  weather(c, w, h, 0.33)
}
