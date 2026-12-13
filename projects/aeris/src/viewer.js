import {
  MathUtils, Mesh, NeutralToneMapping, PerspectiveCamera, Raycaster, Scene, Vector2, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createHeadband } from './headband.js'
import { createHardware } from './hardware.js'
import { ARC, constrainGaze, visorGeometry } from './shell.js'
import { createGlass } from './optics.js'
import { createStudio } from './studio.js'
import { createComposite } from './composite.js'
import { createWearingShot, duration, shotAt } from './wear.js'

const { degToRad, clamp, lerp } = MathUtils
const presets = [
  { az: 45, el: 13.4, width: 4.94, gaze: .96 },
  { az: 0, el: 3, width: 4.85, gaze: .03 },
  { az: 87, el: 8, width: 5.26, gaze: 1.62 },
]

export async function createViewer(canvas, panel, onView, onShot) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' })
  if (!context) throw new Error('WebGL 2 unavailable')
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1
  renderer.transmissionResolutionScale = .9
  const scene = new Scene()
  const camera = new PerspectiveCamera(17, 1, .05, 85)
  const studio = createStudio(scene)
  const composite = renderer.extensions.has('EXT_color_buffer_float')
    ? createComposite(renderer, scene, camera) : null
  // The cached alpha separates the pre-lit background from the HDR geometry.
  if (composite) studio.floor.uBackdropAlpha.value = 0
  const { material, uniforms } = createGlass(composite)
  material.envMap = scene.environment
  const glass = new Mesh(visorGeometry(), material)
  if (composite) glass.layers.set(1)
  const { body, blue } = createHardware()
  scene.add(glass, createHeadband(), body)
  const mannequin = await createWearingShot(scene)

  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = .102
  controls.rotateSpeed = .56
  controls.zoomSpeed = .83
  controls.enablePan = false
  controls.minPolarAngle = .1
  controls.maxPolarAngle = Math.PI - .1
  const ray = new Raycaster()
  ray.layers.enable(1)
  const pointer = new Vector2()
  const gaze = uniforms.uGaze.value.clone()
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let level = .72, night = 0, scan = 1
  let free = false, lastView = 0, flight, dragging = false, needsHit = false
  let width = 0, height = 0, size, fit, baseDpr
  let prev = 0, frameCost = .016, preview = false, lastMotion = -1000
  let frame, shotTime = null, paused = false, still = false

  function compose(x,y) {
    camera.setViewOffset(width,height,(.5-x)*width,(.5-y)*height,width,height)
    studio.floor.uCenter.value.set(x,1-y)
  }

  function showShot() {
    const shot = shotAt(shotTime, width, height, frame, reduceMotion.matches)
    camera.position.setFromSphericalCoords(shot.distance,shot.polar,shot.azimuth)
    camera.lookAt(0,0,0)
    compose(shot.x,shot.y)
    studio.floor.uWear.value = shot.alpha
    mannequin.expose(shot.alpha)
    uniforms.uFocus.value = lerp(shot.focus,level,shot.exit)
    uniforms.uGaze.value.set(.96,.08)
    composite?.invalidate()
    onShot(shotTime/duration,paused)
  }

  function play() {
    flight = null
    needsHit = false
    controls.enabled = false
    paused = still = false
    shotTime = 0
    onView(0)
    showShot()
  }

  function finish() {
    if (shotTime === null) return
    shotTime = null
    controls.enabled = true
    mannequin.expose(0)
    studio.floor.uWear.value = 0
    uniforms.uFocus.value = level
    compose(frame.x,frame.y)
    composite?.invalidate()
    onShot(null,false)
    goToView(0,true)
  }

  function pause() {
    if (shotTime === null) return
    paused = !paused
    onShot(shotTime/duration,paused)
  }

  canvas.addEventListener('webglcontextrestored', () => composite?.invalidate())
  function setSize() {
    composite?.invalidate()
    width = canvas.clientWidth
    height = canvas.clientHeight
    const phone = width < 720 && height > width
    const landscape = (height < 600 || width < 720) && width >= height
    const portrait = !phone && height > width * 1.1
    let cx = phone ? .516 : landscape ? .38 : portrait ? .51 : width < 980 ? .444 : .478
    const cy = phone ? clamp(.43 - Math.max(640-height,0) / 2300, .32, .43)
      : landscape ? .476 : portrait ? .454 : .476
    size = phone ? Math.min(.876*width, Math.max(180, (height-355)*1.24), .54*height)
      : landscape ? Math.min(.58*width,.897*height)
      : portrait ? width*.765 : Math.min(width * .59,height * .955)
    // Leave room for the widest part of the front view on compact screens.
    const { left, top } = panel.getBoundingClientRect()
    if (!phone && top < cy*height + size*.248) {
      size = Math.min(size, .856 * left)
      cx = Math.min(cx, (left - size*.476 - 9) / width)
    }
    fit = height / (2 * Math.tan(degToRad(camera.fov/2)) * size)
    baseDpr = Math.min(devicePixelRatio, 2, Math.sqrt(3600000 / (width*height)))
    renderer.setPixelRatio(baseDpr)
    renderer.setSize(width, height, false)
    frame = { x: cx, y: cy, distance: presets[0].width*fit }
    compose(cx,cy)
    controls.minDistance = Math.max(3.7, 1.98 * fit)
    controls.maxDistance = 8.7 * fit
  }

  function goToView(id, instant = false) {
    const { az, el, width: span, gaze: x } = presets[id]
    lastView = id
    free = false
    onView(id)
    const az0 = controls.getAzimuthalAngle()
    const delta = degToRad(az) - az0
    // Flush any remaining orbit inertia before interpolating on the camera sphere.
    controls.enableDamping = false
    controls.update()
    controls.enableDamping = true
    flight = {
      time: 0, start: az0, sweep: Math.atan2(Math.sin(delta), Math.cos(delta)),
      polar: controls.getPolarAngle(), to: degToRad(90-el),
      distance: camera.position.length(), radius: span * fit,
    }
    gaze.set(x, .08)
    if (instant) uniforms.uGaze.value.copy(gaze)
    if (instant || reduceMotion.matches) fly(1)
  }

  function fly(dt) {
    const f = flight
    f.time = Math.min(1, f.time + dt/.76)
    const t = MathUtils.smootherstep(f.time, 0, 1)
    camera.position.setFromSphericalCoords(
      lerp(f.distance, f.radius, t), lerp(f.polar, f.to, t), f.start + t * f.sweep)
    controls.update()
    if (f.time >= 1) flight = null
  }

  function trackGaze() {
    needsHit = false
    camera.updateMatrixWorld()
    ray.setFromCamera(pointer, camera)
    const hit = ray.intersectObject(glass, false)[0]
    if (!hit) return
    constrainGaze(gaze.set(ARC * (2*hit.uv.x-1), hit.point.y))
  }

  function recordPointer(e) {
    const bounds = canvas.getBoundingClientRect()
    pointer.set(((e.clientX - bounds.left) / bounds.width)*2-1, 1-((e.clientY - bounds.top) / bounds.height)*2)
    needsHit = true
  }
  let startPoint
  canvas.addEventListener('pointerdown', e => {
    startPoint = { x: e.clientX, y: e.clientY }
    canvas.classList.add('drag')
  })
  canvas.addEventListener('pointermove', e => {
    if (!dragging && !flight && !e.buttons) recordPointer(e)
  })
  canvas.addEventListener('pointerup', e => {
    if (startPoint && Math.hypot(e.clientX-startPoint.x, e.clientY-startPoint.y) < 4) recordPointer(e)
    startPoint = null
  })
  controls.addEventListener('start', () => {
    flight = null
    dragging = true
    needsHit = false
    lastMotion = performance.now()
  })
  controls.addEventListener('change', () => {
    composite?.invalidate()
    if (dragging || flight) lastMotion = performance.now()
    if (dragging && !flight && !free) { free = true; onView(-1) }
  })
  controls.addEventListener('end', () => {
    dragging = false
    canvas.classList.remove('drag')
  })

  setSize()
  goToView(0, true)
  play()
  canvas.addEventListener('pointerdown', finish, true)
  canvas.addEventListener('wheel', finish, {capture:true,passive:true})
  const resize = new ResizeObserver(() => {
    if (width === canvas.clientWidth && height === canvas.clientHeight) return
    const oldFit = fit
    setSize()
    if (shotTime !== null) showShot()
    else if (free) camera.position.multiplyScalar(fit / oldFit)
    else goToView(lastView, true)
  })
  resize.observe(canvas)

  function draw(now) {
    const dt = Math.min((now - prev)/1000, .12)
    prev = now
    if (shotTime !== null) {
      if (!paused && !document.hidden) {
        shotTime += dt
        if (shotTime >= duration) finish()
        else if (!still) {
          showShot()
          still = reduceMotion.matches
        } else onShot(shotTime/duration,false)
      }
    } else if (flight) fly(dt)
    else controls.update()
    if (needsHit) trackGaze()
    const fade = reduceMotion.matches ? 1 : 1 - Math.exp(-dt*10)
    if (shotTime === null || !paused) uniforms.uTime.value += dt
    if (shotTime === null) {
      constrainGaze(uniforms.uGaze.value.lerp(gaze, fade))
      if (Math.abs(uniforms.uFocus.value-level) > .003 || flight) composite?.invalidate()
      uniforms.uFocus.value = lerp(uniforms.uFocus.value, level, fade)
    }
    if (Math.abs(uniforms.uNight.value-night) > .003) composite?.invalidate()
    uniforms.uScan.value = lerp(uniforms.uScan.value, scan, fade)
    uniforms.uNight.value = lerp(uniforms.uNight.value, night, fade)
    const dark = uniforms.uNight.value
    const active = uniforms.uFocus.value
    material.envMapIntensity = lerp(2.02, .56, dark)
    blue.emissiveIntensity = .14 + active * 1.5
    studio.illuminate(dark)
    const ratio = size * 4.94 * fit / camera.position.length()
    studio.floor.uSize.value.set(ratio / width, ratio / height)

    // Limit fragment cost on sustained slow frames without sacrificing resting sharpness.
    const moving = dragging || flight
    frameCost = lerp(frameCost, Math.min(dt,.05), .12)
    if (moving && frameCost > .023) preview = true
    if (!moving && now - lastMotion > 280) preview = false
    const dpr = preview ? baseDpr*.78 : baseDpr
    if (Math.abs(renderer.getPixelRatio() - dpr) > .01) renderer.setPixelRatio(dpr)
    if (composite) composite.draw()
    else renderer.render(scene, camera)
  }
  renderer.setAnimationLoop(draw)

  return {
    play, finish, pause,
    view(id) { finish(); goToView(id) },
    focus(v) { level = v/100 },
    light(v) { night = Number(v) },
    scan(v) { scan = Number(v) },
    reset() { finish(); goToView(0) },
  }
}
