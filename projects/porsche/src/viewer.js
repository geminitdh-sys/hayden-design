import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createStudio } from './studio'
import { loadCar } from './car'
import { categories, views, spots } from './catalog'
import { createPaintSweep } from './paintSweep'
import { createCaliperParticles } from './caliperParticles'

const rad = T.MathUtils.degToRad
const blend = T.MathUtils.lerp
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const ease = t => t*t*t*(10+t*(6*t-15))
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

export async function createViewer(canvas, pins, state, { progress, onOrbit }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.NeutralToneMapping
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(24, 1, .042, 105)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableDamping = true
  controls.dampingFactor = .105
  controls.rotateSpeed = .55
  controls.zoomSpeed = .77
  controls.minPolarAngle = rad(20)
  controls.maxPolarAngle = rad(90.7)
  controls.minDistance = 2.85
  controls.maxDistance = 19
  const loading = loadCar(progress)
  const studio = createStudio(scene, renderer)
  const car = await loading
  scene.add(car.root)
  const paintSweep = createPaintSweep(car.materials.paint[0])
  const caliperParticles = createCaliperParticles(car.root, car.materials.calipers[0])
  const lastSelection = {}
  const tweens = new Map()
  let width, height, pixelRatio, layout, frame, lit = 0, dark = 0
  let flight, previous, view = 0, focused = -1
  const origin = new T.Vector3()
  const projected = new T.Vector3()
  let shiftX = 0, shiftY = 0, detailMix = 0
  let current = {}

  function snapshot() {
    const sphere = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
    return { sphere, target: controls.target.clone(), shiftX, shiftY, detailMix }
  }

  function pose(item, detail = false, side = 1) {
    const { angle, pitch, target, span } = item
    const isEnd = !detail && Math.abs(Math.cos(rad(angle))) > .94
    const scale = layout === 'phone' ? (detail ? .95 : isEnd ? .72 : .815)
      : layout === 'tablet' ? .899 : 1
    const frameHeight = detail ? 1.46 : isEnd ? 2.68 : 2.89
    const distance = Math.max(span * scale, frameHeight * camera.aspect) / .745
    const t = new T.Vector3(...target)
    t.x *= side
    const isWide = layout !== 'phone'
    return {
      target: t,
      detailMix: Number(detail),
      sphere: new T.Spherical(distance, rad(90 - pitch), rad(angle * side)),
      shiftX: detail ? (isWide ? -.146 : 0) : (item === views[0] ? .035 : item === views[2] ? .075 : 0),
      shiftY: detail ? (isWide ? -.01 : -.128) : (isWide ? -.015 : .015),
    }
  }

  function applyPose(a, b, k) {
    const s = new T.Spherical(
      blend(a.sphere.radius, b.sphere.radius, k),
      blend(a.sphere.phi, b.sphere.phi, k),
      a.sphere.theta + wrap(b.sphere.theta - a.sphere.theta) * k,
    )
    controls.target.lerpVectors(a.target, b.target, k)
    camera.position.setFromSpherical(s).add(controls.target)
    shiftX = blend(a.shiftX, b.shiftX, k)
    shiftY = blend(a.shiftY, b.shiftY, k)
    detailMix = blend(a.detailMix, b.detailMix, k)
    camera.setViewOffset(width, height, -shiftX * width, -shiftY * height, width, height)
    camera.lookAt(controls.target)
  }

  function move(to, duration = 1050) {
    controls.enabled = false
    controls.enableDamping = false
    controls.update()
    controls.enableDamping = true
    flight = { start: performance.now(), duration: reduced.matches ? 1 : duration, from: snapshot(), to }
    invalidate()
  }

  function go(index) {
    focused = -1
    previous = null
    view = index
    move(pose(views[index]))
  }

  function focus(index) {
    controls.minDistance = 1.6
    if (focused < 0) previous = snapshot()
    focused = index
    const side = Math.sign(Math.sin(previous.sphere.theta)) || 1
    move(pose(spots[index], true, side), 960)
  }

  function back() {
    if (previous) move(previous, 880)
    previous = null
    focused = -1
  }

  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    layout = width <= 720 && height >= width ? 'phone' : width/height < 1.5 ? 'tablet' : 'desktop'
    pixelRatio = Math.min(2.25, Math.max(window.devicePixelRatio, 1.45), Math.sqrt(4000000 / (width * height)))
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(width, height, false)
    camera.aspect = width/height
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(.745 / (2 * camera.aspect)))
    controls.maxDistance = Math.max(18, camera.aspect * 7)
    if (view >= 0 && previous) previous = pose(views[view])
    const side = Math.sign(camera.position.x) || 1
    const target = focused >= 0 ? pose(spots[focused], true, side) : view < 0 ? snapshot() : pose(views[view])
    applyPose(target, target, 1)
    flight = null
    controls.enabled = focused < 0
    invalidate()
  }

  // As the camera rises the car's length occupies more of the frame. Back
  // the lens off gradually while retaining the user's wheel/pinch distance.
  function frameCar() {
    const dir = origin.copy(camera.position).sub(controls.target).normalize()
    const above = Math.max(0,dir.y - .16)
    const aspectFactor = T.MathUtils.clamp((camera.aspect - .85) / .9,0,1.15)
    const extra = above * (.45 + .99 * Math.abs(dir.z)) * aspectFactor
    camera.zoom = 1 / (1 + extra * (1 - detailMix))
    camera.updateProjectionMatrix()
  }

  function pinLocations() {
    const dir = origin.copy(camera.position).sub(controls.target).normalize()
    const close = camera.position.distanceTo(controls.target) < (layout === 'phone' ? 4.3 : 6.5)
    canvas.parentElement.classList.toggle('zoom', view < 0 && close)
    const visible = {
      wing: dir.z < .83, front: dir.z > .2, side: Math.abs(dir.x) > .31, back: dir.z < -.25,
    }
    pins.forEach((pin, i) => {
      const spot = spots[i]
      projected.fromArray(spot.point)
      projected.x *= Math.sign(dir.x) || 1
      projected.project(camera)
      const x = width * (projected.x + 1) / 2
      const y = height * (1 - projected.y) / 2
      pin.hidden = !visible[spot.facing] || focused >= 0 || !!flight ||
        x < 20 || x > width - 20 || y < Math.min(56,height*.14) || y > height - Math.min(60,height*.17) || projected.z > 1
      if (!pin.hidden) pin.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)'
    })
  }

  function updateMaterials(instant = false) {
    const now = performance.now()
    // Studio lights, rims and brakes run independently. A toggle or a
    // re-click on the same swatch must never restart a paint pass.
    if (state.dark !== lastSelection.dark || state.lights !== lastSelection.lights) {
      const fromLit = lit, fromDark = dark
      const toLit = Number(state.lights), toDark = Number(state.dark)
      lastSelection.dark = state.dark
      lastSelection.lights = state.lights
      tweens.set('studio', { start: now, duration: 540, apply(t) {
        lit = blend(fromLit, toLit, ease(t))
        dark = blend(fromDark, toDark, ease(t))
        car.lamps(lit)
      } })
    }
    for (const { key, options } of categories) {
      if (lastSelection[key] === state[key]) continue
      lastSelection[key] = state[key]
      const opt = options[state[key]]
      const finish = { ...opt, color: new T.Color(opt.color) }
      if (key === 'paint') {
        paintSweep.start(finish, now)
        continue
      }
      const mat = car.materials[key][0]
      const from = { color: mat.color.clone(), roughness: mat.roughness, metalness: mat.metalness }
      const brake = key === 'calipers'
      tweens.set(key, { start: now, duration: brake ? 1120 : 540, apply(t) {
        const weight = brake ? T.MathUtils.smoothstep(t,.27,.89) : ease(t)
        for (const surface of car.materials[key]) {
          surface.color.lerpColors(from.color,finish.color,weight)
          surface.metalness = blend(from.metalness,finish.metalness,weight)
          surface.roughness = blend(from.roughness,finish.roughness,weight)
        }
        if (brake) caliperParticles(t, finish.color, from.color)
      } })
    }
    if (instant || reduced.matches) updateFinishes(Infinity)
    invalidate()
  }

  function updateFinishes(now) {
    const painting = paintSweep.tick(now)
    for (const [key, tween] of tweens) {
      const t = T.MathUtils.clamp((now-tween.start)/tween.duration, 0, 1)
      tween.apply(t)
      if (t === 1) tweens.delete(key)
    }
    studio(dark, lit, paintSweep.groundTint)
    return painting || tweens.size > 0
  }

  function draw(now) {
    frame = null
    let active = false
    if (flight) {
      const t = T.MathUtils.clamp((now - flight.start) / flight.duration, 0, 1)
      applyPose(flight.from, flight.to, ease(t))
      if (t >= 1) {
        flight = null
        controls.enabled = focused < 0
        if (controls.enabled) controls.minDistance = 2.85
        controls.update()
      } else active = true
    } else if (controls.enabled) active = controls.update()
    if (updateFinishes(reduced.matches ? Infinity : now)) active = true
    frameCar()
    renderer.render(scene, camera)
    pinLocations()
    if (active) invalidate()
  }
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(draw)
  }

  controls.addEventListener('change', invalidate)
  controls.addEventListener('start', () => {
    current = snapshot()
    canvas.classList.add('moving')
  })
  controls.addEventListener('end', () => {
    canvas.classList.remove('moving')
    if (current.sphere && !flight && focused < 0) {
      const s = snapshot().sphere
      if (Math.abs(s.theta-current.sphere.theta)+Math.abs(s.phi-current.sphere.phi)+Math.abs(s.radius-current.sphere.radius) > .001) {
        view = -1
        onOrbit()
      }
    }
  })
  updateMaterials(true)
  resize()
  const watcher = new ResizeObserver(resize)
  watcher.observe(canvas)
  await renderer.compileAsync(scene, camera)
  if (frame) cancelAnimationFrame(frame)
  draw(performance.now())
  return {
    go, focus, back, updateMaterials, invalidate,
    async capture() {
      updateFinishes(Infinity)
      // A synchronous draw followed by toBlob avoids a permanently preserved
      // WebGL framebuffer. The PNG has the current camera, without UI chrome.
      const scale = Math.min(3840 / width, 3200 / height, Math.max(pixelRatio, 2400 / width))
      renderer.setPixelRatio(scale)
      renderer.render(scene, camera)
      const result = new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
      renderer.setPixelRatio(pixelRatio)
      invalidate()
      return result
    },
  }
}
