import * as THREE from 'three'
import './style.css'
import { setupCamera } from './controls.js'
import { hangBanners } from './pennants.js'
import { loadModels, furnish } from './furniture.js'
import { surfaces, buildRoom } from './room.js'
import { lightRoom } from './light.js'

const canvas = document.querySelector('#room')
const gl = canvas.getContext('webgl2', { antialias: true, alpha: false })
if (!gl) {
  document.querySelector('#intro p').textContent =
    'WebGL 2 is unavailable. Open this scene with hardware acceleration enabled.'
  document.querySelector('progress').remove()
  throw new Error('WebGL 2 required')
}
const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true })
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x150f0c)
scene.fog = new THREE.FogExp2(0x241817, 0.041)
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.23
const camera = new THREE.PerspectiveCamera(46, 1, 0.045, 55)
let views
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.fov = THREE.MathUtils.clamp(46 / Math.min(1, camera.aspect), 46, 75)
  camera.updateProjectionMatrix()
  views?.resize()
  renderer.setPixelRatio(Math.min(1.65, devicePixelRatio))
  renderer.setSize(innerWidth, innerHeight)
}
resize()
window.addEventListener('resize', resize)

async function start() {
  const manager = new THREE.LoadingManager()
  const progress = document.querySelector('progress')
  manager.onProgress = (_, done, total) => {
    progress.value = done / total
  }
  const [assets, mats] = await Promise.all([loadModels(manager), surfaces(manager), hangBanners(scene)])
  const effects = lightRoom(scene, renderer)
  const walls = buildRoom(scene, mats, effects)
  furnish(scene, assets, effects)
  views = setupCamera(camera, canvas)
  function draw(ms) {
    views.update(ms)
    walls.left.visible = camera.position.x > -4.45
    walls.right.visible = camera.position.x < 4.45
    renderer.render(scene, camera)
    requestAnimationFrame(draw)
  }
  draw(0)
  document.body.classList.add('ready')
}
start().catch((error) => {
  console.error(error)
  document.querySelector('#intro p').textContent =
    'The room could not load. Check WebGL 2 and the local files, then reload.'
})
