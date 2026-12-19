import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const views = [
  { name: 'Great Hall', eye: [2.86, 2.92, 4.89], focus: [0, 1, -0.35], near: 3.1 },
  { name: 'High Table', eye: [-2.2, 2.3, 2.51], focus: [0, 0.91, 0], near: 2.32 },
  { name: 'Hearth', eye: [1.99, 1.76, -0.31], focus: [0.21, 1.01, -2.72], near: 1.57 },
  { name: 'Overhead', eye: [0, 6.38, 0.52], focus: [0, 0, 0], near: 3.85 },
]
const $ = (selector) => document.querySelector(selector)
const dialog = $('dialog')

export function setupCamera(camera, canvas) {
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.rotateSpeed = 0.68
  controls.minPolarAngle = 0.025
  controls.maxPolarAngle = 1.43
  let current = 0,
    flight = null

  function select(index, instant = false) {
    current = (index + views.length) % views.length
    const view = views[current]
    const focus = new THREE.Vector3(...view.focus)
    const eye = new THREE.Vector3(...view.eye)
    const narrow = camera.aspect < 0.95
    if (narrow && current !== 2) eye.y += current === 3 ? 1.3 : 1.15
    const end = new THREE.Spherical().setFromVector3(eye.sub(focus))
    const start = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
    controls.minDistance = view.near
    controls.maxDistance = [7.1, 5.8, 3.46, 8.2][current]
    controls.maxAzimuthAngle = current === 2 ? 0.92 : 1.47
    controls.minAzimuthAngle = current === 2 ? -0.72 : -controls.maxAzimuthAngle
    controls.maxPolarAngle = [1.41, 1.42, 1.52, 1.14][current]
    if (instant) {
      flight = null
      controls.target.copy(focus)
      camera.position.setFromSpherical(end).add(focus)
      controls.update()
    } else {
      flight = { start, end, focus, from: controls.target.clone(), time: performance.now() }
    }
    $('#viewName').textContent = view.name
    document
      .querySelectorAll('#dots button')
      .forEach((dot, i) => dot.setAttribute('aria-current', String(i === current)))
  }
  function update(ms) {
    if (!flight) return
    const { start, end, focus, from, time } = flight
    const t = THREE.MathUtils.smoothstep(ms - time, 0, 850)
    const path = new THREE.Spherical(
      ...['radius', 'phi', 'theta'].map((key) => THREE.MathUtils.lerp(start[key], end[key], t)),
    )
    controls.target.lerpVectors(from, focus, t)
    camera.position.setFromSpherical(path).add(controls.target)
    camera.lookAt(controls.target)
    if (t === 1) {
      flight = null
      controls.update()
    }
  }
  controls.addEventListener('start', () => {
    flight = null
  })
  views.forEach((view, i) => {
    const dot = document.createElement('button')
    dot.title = view.name
    dot.setAttribute('aria-label', view.name)
    dot.onclick = () => select(i)
    $('#dots').append(dot)
  })
  $('#prev').onclick = () => select(current - 1)
  $('#next').onclick = () => select(current + 1)
  $('#reset').onclick = () => select(current)
  $('#about').onclick = () => dialog.showModal()
  $('#close').onclick = () => dialog.close()
  if (!document.fullscreenEnabled) $('#full').style.display = 'none'
  $('#full').onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen()
  }
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    const k = event.key.toLowerCase()
    if (dialog.open) {
      if (k === 'i') dialog.close()
      return
    }
    if (k === 'h') document.body.classList.toggle('clean')
    if (k === 'arrowleft') select(current - 1)
    if (k === 'arrowright') select(current + 1)
    if (/^[1-4]$/.test(k)) select(Number(k) - 1)
    if (k === 'r') select(current)
    if (k === 'i') dialog.showModal()
    if (k === 'f') $('#full').click()
  })
  select(0, true)
  return { update, resize: () => select(current, true) }
}
