import * as THREE from 'three'
import { paint } from './patterns.js'
import crest from './tankard.svg'

export async function hangBanners(scene) {
  const image = new Image()
  image.src = crest
  await image.decode()
  const map = paint(384, 896, (c, w, h) => {
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(w, 0)
    c.lineTo(w, h - 167)
    c.lineTo(w / 2, h)
    c.lineTo(0, h - 167)
    c.closePath()
    c.clip()
    const silk = c.createLinearGradient(0, 0, w, 0)
    for (let i = 0; i <= 32; i++) {
      const n = 116 + Math.sin(i * 0.77) * 25 + Math.cos(i * 1.37) * 13
      silk.addColorStop(i / 32, 'rgb(' + n + ',19,22)')
    }
    c.fillStyle = silk
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#e0ab5e'
    for (const k of [14, 30]) {
      c.lineWidth = k === 14 ? 10 : 3
      c.beginPath()
      c.moveTo(k, 0)
      c.lineTo(k, 729 - k / 2)
      c.lineTo(w / 2, h - k * 1.4)
      c.lineTo(w - k, 729 - k / 2)
      c.lineTo(w - k, 0)
      c.stroke()
    }
    c.drawImage(image, 65, 238, 264, 264)
    c.fillStyle = '#e8b56b'
    for (const [x, y, r] of [
      [192, 157, 21],
      [121, 177, 9],
      [263, 177, 9],
      [192, 706, 18],
      [192, 576, 10],
    ]) {
      c.beginPath()
      c.moveTo(x, y - r * 2)
      c.lineTo(x + r, y)
      c.lineTo(x, y + r * 2)
      c.lineTo(x - r, y)
      c.fill()
    }
    for (const sign of [-1, 1])
      for (let i = 0; i < 8; i++) {
        c.beginPath()
        c.ellipse(
          192 + sign * (32 + 14 * i),
          557 - i * i * 1.1,
          18,
          7,
          sign * (i % 2 ? 0.37 : -1.1),
          0,
          Math.PI * 2,
        )
        c.fill()
      }
  })
  const fabric = new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide })
  const rod = new THREE.MeshStandardMaterial({ color: 0xcd9d58, roughness: 0.35, metalness: 0.68 })
  const cloth = new THREE.PlaneGeometry(0.68, 1.59, 40, 6)
  const pos = cloth.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.024 * Math.cos(pos.getX(i) * 36))
  cloth.computeVertexNormals()
  for (const x of [-1.41, 1.82]) {
    const banner = new THREE.Mesh(cloth, fabric)
    banner.position.set(x, 2.41, -3.16)
    banner.castShadow = banner.receiveShadow = true
    scene.add(banner)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.85, 12), rod)
    pole.position.set(x, 3.2, -3.15)
    pole.rotation.z = Math.PI / 2
    scene.add(pole)
    for (const dx of [-0.43, 0.43]) {
      const end = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 8), rod)
      end.position.set(x + dx, 3.2, -3.15)
      scene.add(end)
    }
  }
}
