import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export const models = [
  'gothic_coffee_table',
  'WoodenChair_01',
  'brass_candleholders',
  'brass_goblets',
  'wooden_bowl_01',
  'food_apple_01',
  'brass_vase_04',
  'ceramic_pot',
  'brass_pot_01',
  'wine_barrel_01',
  'wooden_crate_01',
  'wooden_bucket_01',
  'wooden_bookshelf_worn',
  'large_castle_door',
  'kite_shield',
  'antique_estoc',
  'wooden_axe_02',
  'wooden_table_02',
]

// Center the footprint and put the origin on the supporting surface.
// This also lets us pick individual objects from multi-object glTF files.
function grounded(object) {
  const copy = object.clone()
  const bounds = new THREE.Box3().setFromObject(copy, true)
  const center = bounds.getCenter(new THREE.Vector3())
  copy.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z))
  const pivot = new THREE.Group()
  pivot.add(copy)
  return pivot
}

export async function loadModels(manager, loader = new GLTFLoader(manager)) {
  const library = {}
  await Promise.all(
    models.map(async (name) => {
      const { scene } = await loader.loadAsync('./models/' + name + '.glb')
      scene.traverse((obj) => {
        if (!obj.isMesh) return
        obj.castShadow = obj.receiveShadow = true
        const m = obj.material
        if (m.name.endsWith('_flame')) {
          obj.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4, 1.1) })
          obj.castShadow = false
        }
        if (name === 'wooden_bookshelf_worn') m.color.set(0x795338)
        if (name === 'wooden_table_02') m.color.set(0xa98465)
        if (name === 'gothic_coffee_table') m.color.multiplyScalar(1.55)
      })
      if (name === 'brass_candleholders' || name === 'brass_goblets') {
        for (const child of scene.children) library[child.name] = grounded(child)
      } else library[name] = grounded(scene)
    }),
  )
  return library
}

export const chairs = [
  // Position in metres, yaw in degrees, and X/Y/Z scale. Local +Z faces the table.
  { side: 'North', x: -0.13, z: -1.13, yaw: 7, scale: [0.9, 0.72, 0.9] },
  { side: 'East', x: 1.34, z: -0.04, yaw: -82, scale: [0.88, 0.71, 0.88] },
  { side: 'South', x: 0.12, z: 1.19, yaw: 191, scale: [0.91, 0.73, 0.91] },
  { side: 'West', x: -1.32, z: 0.08, yaw: 100, scale: [0.89, 0.72, 0.89] },
]

export function furnish(scene, library, effects) {
  const { shade, glow } = effects
  function place(name, x, y, z, scale = 1, yaw = 0) {
    const prop = library[name].clone()
    prop.name = name
    prop.position.set(x, y, z)
    prop.rotation.y = yaw
    if (Array.isArray(scale)) prop.scale.set(...scale)
    else prop.scale.setScalar(scale)
    scene.add(prop)
    return prop
  }
  function candle(type, x, y, z, s = 1) {
    place('brass_candleholder_0' + type, x, y, z, s)
    // Match each halo to the wick in the one-, three- or seven-arm model.
    const wicks = [[0, [0, 0.356, 0.39, 0.823][type], 0]]
    if (type === 2) wicks.push([-0.106, 0.372, 0], [0.106, 0.372, 0])
    if (type === 3) {
      for (let i = 0; i < 6; i++)
        wicks.push([0.17 * Math.cos((i * Math.PI) / 3), 0.741, 0.17 * Math.sin((i * Math.PI) / 3)])
    }
    for (const [dx, dy, dz] of wicks) {
      glow(x + dx * s, y + dy * s, z + dz * s, 0.34 * s, 0.83)
      glow(x + dx * s, y + dy * s, z + dz * s, 0.088 * s, 1)
    }
  }
  const rug = 0.012
  place('gothic_coffee_table', 0, rug, 0, [1.21, 1.48, 1])
  shade(0, rug, 0, 3.25, 2.75, 0.78)
  for (const x of [-0.79, 0.79]) for (const z of [-0.65, 0.65]) shade(x, rug, z, 0.55, 0.5, 0.84)

  // One imported chair, four independently transformed clones.
  for (const spec of chairs) {
    const chair = library.WoodenChair_01.clone()
    chair.name = 'Chair ' + spec.side
    chair.scale.set(...spec.scale)
    chair.position.set(spec.x, rug, spec.z)
    chair.rotation.y = THREE.MathUtils.degToRad(spec.yaw)
    scene.add(chair)
    shade(spec.x, rug, spec.z, 1.14, 1.14, 0.62)
    for (const x of [-0.25, 0.25])
      for (const z of [-0.24, 0.24]) {
        const foot = new THREE.Vector3(x, 0, z).applyEuler(chair.rotation).add(chair.position)
        shade(foot.x, rug, foot.z, 0.26, 0.26, 0.6)
      }
  }

  // The center panel sits below the carved lip.
  const top = rug + (0.52549 - 0.00028) * 1.48
  candle(3, -0.17, top, -0.1, 0.79)
  place('brass_vase_04', 0.39, top, -0.33, 1.85, -0.8)
  place('wooden_bowl_01', 0.19, top, 0.12, 1.01)
  for (const [x, y, z] of [
    [0.24, 0.04, 0.13],
    [0.145, 0.04, 0.09],
    [0.16, 0.05, 0.18],
    [0.19, 0.115, 0.12],
  ]) {
    place('food_apple_01', x, top + y, z, 0.94, x * 21)
  }
  for (const [x, z, id] of [
    [-0.57, 0.18, 1],
    [0.59, 0.15, 2],
    [-0.31, -0.46, 3],
    [-0.22, 0.45, 1],
  ]) {
    place('brass_goblet_0' + id, x, top, z, 0.73, x * 6)
    shade(x, top, z, 0.23, 0.23, 0.73)
  }
  for (const [x, z, s] of [
    [-0.17, -0.1, 0.32],
    [0.39, -0.33, 0.21],
    [0.19, 0.12, 0.38],
  ])
    shade(x, top, z, s, s, 0.82)

  // East wall of the hearth and the publican's shelves
  const shelfX = 2.83
  place('wooden_bookshelf_worn', shelfX, 0, -3.25)
  shade(shelfX, 0, -3.18, 2.35, 1.3, 0.8)
  const levels = [0.107, 0.392, 0.672, 0.961, 1.276, 1.664, 2.063]
  function stock(row, dx, name, scale, yaw = 0, z = -3.13) {
    place(name, shelfX + dx, levels[row], z, scale, yaw)
  }
  for (let i = 0; i < 4; i++) {
    stock(1, -0.48 + i * 0.32, 'wooden_bowl_01', 0.82, i)
    stock(3, -0.49 + i * 0.18, 'brass_goblet_0' + (1 + (i % 3)), 0.85)
    stock(5, 0.06 + i * 0.14, 'brass_vase_04', 1.58, i)
  }
  stock(0, 0, 'wooden_crate_01', 0.74)
  stock(2, -0.33, 'ceramic_pot', 0.7)
  stock(2, 0.29, 'brass_pot_01', 0.84)
  stock(3, 0.34, 'wooden_bowl_01', 1.15)
  stock(4, -0.32, 'brass_vase_04', 1.82)
  stock(4, 0.29, 'ceramic_pot', 0.86)
  stock(5, -0.37, 'brass_pot_01', 1.16)
  stock(6, 0.26, 'ceramic_pot', 0.95)
  candle(2, 2.46, 2.063, -3.13)
  place('large_castle_door', -2.65, 0, -3.49, 0.98)
  place('kite_shield', 0.22, 1.84, -2.75, 0.84)
  for (const side of [-1, 1]) {
    const sword = place('antique_estoc', 0.22 - side * 0.66, 1.94, -2.79, 1.13)
    sword.rotation.z = -side * 0.9
  }
  for (const x of [-0.52, 0.95]) candle(1, x, 1.725, -2.68, 1.04)

  // Cooper's corner and service table
  for (const [x, z, s, yaw] of [
    [-3.97, -2.88, 1.22, 1],
    [-3.96, -1.86, 1.08, 2],
    [-3.28, -2.28, 0.89, -0.4],
    [3.96, -2.81, 1.15, 1.6],
    [3.89, -1.88, 1, 2],
  ]) {
    place('wine_barrel_01', x, 0, z, s, yaw)
    shade(x, 0, z, 1.5 * s, 1.5 * s, 0.94)
  }
  candle(1, -3.96, 0.941, -1.86, 1.19)
  place('wooden_bucket_01', -1.48, 0, -2.5, 1.1, -0.6)
  shade(-1.48, 0, -2.5, 0.82, 0.82, 0.85)
  const axe = place('wooden_axe_02', -1.21, 0, -2.21, 1.12, 1.4)
  axe.rotation.x = -0.43
  axe.position.y = -new THREE.Box3().setFromObject(axe, true).min.y
  place('wooden_table_02', -4.03, 0, 0.15, [2.32, 1.09, 1.12], Math.PI / 2)
  shade(-4.03, 0, 0.15, 1.4, 3.6, 0.87)
  place('ceramic_pot', -4, 0.872, -0.62, 1.04, 0.4)
  place('brass_vase_04', -3.91, 0.872, 0.26, 2.1, 0.3)
  place('brass_goblet_03', -3.84, 0.872, 0.57, 0.79)
  candle(2, -4.08, 0.872, 1.06, 1.27)
  place('wooden_crate_01', -3.78, 0, 2.16, 1.38, 0.35)
  place('wooden_crate_01', -3.81, 0.483, 2.15, 0.95, 0.16)
  shade(-3.78, 0, 2.16, 1.86, 1.1, 0.9)
}
