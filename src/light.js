import * as THREE from 'three'
import { paint } from './patterns.js'

function radial(stops) {
  return paint(128, 128, (c) => {
    const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [t, alpha] of stops) fade.addColorStop(t, 'rgba(255,255,255,' + alpha + ')')
    c.fillStyle = fade
    c.fillRect(0, 0, 128, 128)
  })
}

export function lightRoom(scene, renderer) {
  const soft = radial([
    [0, 1],
    [0.34, 0.7],
    [0.72, 0.17],
    [1, 0],
  ])
  const halo = radial([
    [0, 1],
    [0.08, 0.66],
    [0.28, 0.22],
    [0.58, 0.056],
    [1, 0],
  ])

  function shade(x, y, z, w, d, opacity) {
    const patch = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        map: soft,
        color: 0x0b0402,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    )
    patch.position.set(x, y + 0.002, z)
    patch.rotation.x = -Math.PI / 2
    scene.add(patch)
  }
  function glow(x, y, z, size, opacity) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: halo,
        color: 0xff8b31,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    sprite.scale.set(size, size, 1)
    sprite.position.set(x, y, z)
    scene.add(sprite)
  }

  // A dim panoramic reflection with two bright window strips for the brassware.
  const reflection = paint(512, 256, (c) => {
    c.fillStyle = '#735949'
    c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#32201a'
    c.fillRect(0, 140, 512, 116)
    c.fillStyle = '#ffe2b6'
    for (const x of [12, 36, 60, 255, 301, 419]) c.fillRect(x, 48, 16, 83)
  })
  reflection.mapping = THREE.EquirectangularReflectionMapping
  scene.environment = reflection
  scene.environmentIntensity = 0.44
  scene.add(new THREE.HemisphereLight(0xffe7d3, 0xb47652, 0.47))
  function point(color, power, x, y, z, reach) {
    const lamp = new THREE.PointLight(color, power, reach, 2)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }
  point(0xffae56, 3.45, -0.17, 1.47, -0.1, 3.9)
  point(0xffb05a, 3, 2.44, 2.61, -2.84, 3.65)
  point(0xffad52, 2.9, -3.86, 1.54, 1.08, 3.4)
  point(0xffa454, 3.35, -3.63, 1.53, -1.78, 3.8)
  point(0xffb461, 3.75, 0.22, 2.1, -2.12, 2.75)
  function spot(color, power, from, to, angle) {
    const light = new THREE.SpotLight(color, power, 15, angle, 0.71, 2)
    light.position.set(...from)
    light.target.position.set(...to)
    light.castShadow = true
    light.shadow.mapSize.set(1536, 1536)
    light.shadow.normalBias = 0.014
    light.shadow.bias = -0.00018
    light.shadow.camera.near = 0.28
    light.shadow.camera.far = 14
    scene.add(light, light.target)
  }
  spot(0xffc58b, 53, [1.62, 3.94, 1.6], [0, 0.2, 0], 1.22)
  spot(0x89cfff, 80, [-4.34, 2.79, -0.42], [0.56, 0, -0.61], 1.14)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  // The solid architecture and furniture are stationary.
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true

  return { glow, shade }
}
