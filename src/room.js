import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { paint, rugPattern, leadedGlass } from './patterns.js'

export async function surfaces(manager) {
  const loader = new THREE.TextureLoader(manager)
  async function material(name, tint) {
    const [map, normalMap, arm] = await Promise.all(
      ['Diffuse', 'nor_gl', 'arm'].map(async (type) => {
        const t = await loader.loadAsync('./maps/' + name + '_' + type + '.jpg')
        t.wrapS = t.wrapT = THREE.RepeatWrapping
        t.anisotropy = 4
        return t
      }),
    )
    map.colorSpace = THREE.SRGBColorSpace
    return new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: arm, aoMap: arm, color: tint })
  }
  const [wall, stone, floor, oak] = await Promise.all([
    material('medieval_wall_02', 0xd6d9df),
    material('medieval_blocks_03', 0xe4e1de),
    material('old_wooden_floor_02', 0xc5ada1),
    material('rough_wood', 0x936345),
  ])
  return { wall, stone, floor, oak }
}

export function buildRoom(scene, mats, effects) {
  const { wall, stone, floor, oak } = mats
  const black = new THREE.MeshStandardMaterial({ color: 0x1e1616, roughness: 0.88 })
  const iron = new THREE.MeshStandardMaterial({ color: 0x31292a, metalness: 0.65, roughness: 0.54 })
  const left = new THREE.Group(),
    right = new THREE.Group()
  scene.add(left, right)
  left.position.x = -4.65
  right.position.x = 4.65
  left.rotation.y = Math.PI / 2
  right.rotation.y = -Math.PI / 2

  // Map repeated surfaces in world units instead of stretching one tile over each wall.
  function box(parent, mat, x, y, z, w, h, d, tile = 2, bevel = 0) {
    const geo = bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new THREE.BoxGeometry(w, h, d)
    const { uv, position: p, normal: n } = geo.attributes
    for (let i = 0; i < p.count; i++) {
      const a = Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) + z : p.getX(i) + x
      const b = Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) + z : p.getY(i) + y
      const horizontal = mat === oak && w > h
      uv.setXY(i, (horizontal ? b : a) / tile, (horizontal ? a : b) / tile)
    }
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  box(scene, floor, 0, -0.11, 0.43, 9.6, 0.22, 8.2, 3.7)
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.16, 3.65),
    new THREE.MeshStandardMaterial({ map: paint(1120, 960, rugPattern), roughness: 1 }),
  )
  rug.rotation.x = -Math.PI / 2
  rug.position.y = 0.012
  rug.receiveShadow = true
  scene.add(rug)
  box(scene, wall, 0, 2.16, -3.72, 9.5, 4.32, 0.24, 3.6)
  for (const x of [-4.5, -1.41, 1.82, 4.5]) {
    box(scene, oak, x, 2.16, -3.45, 0.24, 4.32, 0.3, 1.85, 0.016)
    box(scene, stone, x, 0.22, -3.44, 0.37, 0.44, 0.42, 2, 0.025)
    for (const y of [0.51, 2.96, 3.62]) box(scene, iron, x, y, -3.45, 0.265, 0.075, 0.32)
  }
  for (const y of [0.18, 3.3, 4.16]) box(scene, oak, 0, y, -3.43, 9.32, 0.26, 0.25, 2, 0.01)
  for (const x of [-3.82, -0.68, 2.53, 3.82]) {
    box(scene, oak, x, 2.94, -3.39, 0.14, 1.47, 0.16).rotation.z = x > 3 || x < -3.5 ? -0.77 : 0.77
  }

  const glass = new THREE.MeshBasicMaterial({
    map: paint(480, 1360, leadedGlass),
    color: new THREE.Color(1.45, 1.76, 2.1),
  })
  for (const side of [left, right]) {
    box(side, wall, 0, 2.16, -0.12, 9.2, 4.32, 0.24, 3.6)
    for (const x of [-3.3, -1.6, 1.6, 3.3]) box(side, oak, x, 2.16, 0.11, 0.21, 4.32, 0.24, 2, 0.016)
    for (const y of [0.2, 1.04, 3.3, 4.16]) box(side, oak, 0, y, 0.09, 9.2, 0.19, 0.2, 2, 0.012)
    for (const x of [-0.87, 0, 0.87]) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.71, 1.88), glass)
      pane.position.set(x, 2.15, 0.04)
      side.add(pane)
      for (const dx of [-0.4, 0.4]) box(side, oak, x + dx, 2.15, 0.09, 0.105, 2.05, 0.2, 1.7, 0.012)
      for (const y of [1.18, 3.12]) box(side, oak, x, y, 0.09, 0.8, 0.095, 0.21, 1.7, 0.01)
      for (const y of [1.73, 2.57]) box(side, iron, x, y, 0.065, 0.71, 0.024, 0.03)
    }
    box(side, stone, 0, 1.08, 0.17, 2.92, 0.135, 0.38, 2, 0.02)
  }

  // Recessed firebox and individually laid voussoirs around the arch.
  const cx = 0.22
  box(scene, stone, cx, 2.95, -3.22, 2.05, 2.7, 0.76, 2.4, 0.025)
  box(scene, black, cx, 0.81, -3.29, 2.04, 1.49, 0.43)
  box(scene, stone, cx, 0.085, -2.84, 2.63, 0.17, 1.49, 2.4, 0.025)
  box(scene, black, cx, 0.172, -2.78, 1.62, 0.014, 0.84)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      box(scene, stone, cx + side * 0.972, 0.317 + j * 0.295, -2.94, 0.42, 0.292, 1.03, 2.75, 0.024)
    }
    box(scene, stone, cx + side * 0.973, 1.068, -2.92, 0.506, 0.133, 1.1, 2.75, 0.02)
  }
  // Cut wedge-shaped blocks along a circular segment so the joints meet cleanly.
  for (let j = -5; j <= 5; j++) {
    const shape = new THREE.Shape()
    const a = j * 0.16
    const inner = j === 0 ? 0.972 : 1.024
    for (const [r, angle] of [
      [inner, a - 0.078],
      [inner, a + 0.078],
      [1.35, a + 0.078],
      [1.35, a - 0.078],
    ]) {
      const x = r * Math.sin(angle),
        y = r * Math.cos(angle)
      if (r === inner && angle < a) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    }
    shape.closePath()
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.05,
      bevelThickness: 0.006,
      bevelSize: 0.004,
      bevelSegments: 1,
    })
    const uv = geo.attributes.uv
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 2.2, uv.getY(k) / 2.2)
    const block = new THREE.Mesh(geo, stone)
    block.position.set(cx, 0.292, -3.412 + (j === 0 ? 0.034 : 0))
    block.castShadow = block.receiveShadow = true
    scene.add(block)
  }
  box(scene, stone, cx, 1.47, -2.99, 2.33, 0.204, 0.97, 2.75, 0.015)
  box(scene, oak, cx, 1.645, -2.91, 2.71, 0.16, 1.18, 1.8, 0.019)
  for (const side of [-1, 1]) box(scene, iron, cx + side * 0.972, 1.645, -2.91, 0.09, 0.177, 1.196)
  // Stack three rows of unlit logs. The two ends use a lighter wood tint.
  const cutWood = oak.clone()
  cutWood.color.set(0xeac089)
  const logShape = new THREE.CylinderGeometry(0.13, 0.13, 0.62, 12)
  for (let row = 0; row < 3; row++) {
    const count = 5 - row
    for (let i = 0; i < count; i++) {
      const log = new THREE.Mesh(logShape, [oak, cutWood, cutWood])
      log.rotation.x = Math.PI / 2
      log.rotation.y = (i + row) * 0.7
      log.position.set(cx + (i - (count - 1) / 2) * 0.26, 0.309 + row * 0.225, -2.73 + ((i + row) % 3) * 0.035)
      log.castShadow = log.receiveShadow = true
      scene.add(log)
    }
  }
  effects.shade(cx, 0, -2.2, 3.5, 1.52, 0.69)
  return { left, right }
}
