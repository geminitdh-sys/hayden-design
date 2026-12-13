import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createRoom } from './room.js'
import { createMatter } from './matter.js'
import { nextOrder, advanceRoof } from './model.js'
import { createFields } from './fields.js'

export async function createWorld(canvas, model, onView, onTouch, onWake) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(38, 1, 0.038, 110)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.082
  controls.enablePan = false
  controls.minDistance = 1.36
  controls.maxPolarAngle = Math.PI * 0.919
  controls.minPolarAngle = 0.078
  controls.rotateSpeed = 0.45
  controls.zoomSpeed = 0.65
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const compact = innerWidth < 700
  const state = {
    time: { value: 0 },
    roof: { value: 0 },
    travel: { value: 0 },
    frost: { value: 0 },
    dusk: { value: 0 },
    night: { value: 0 },
    wake: { value: 0 },
    autonomy: { value: model.autonomy },
    modes: { value: new THREE.Vector2() },
    touch: { value: new THREE.Vector3(0, 0, 0.46) },
    pulse: { value: 4 },
  }
  const room = await createRoom(scene, state)
  room.update(camera)
  const matter = createMatter(renderer, scene, state, room.grain, compact)
  renderer.shadowMap.needsUpdate = true
  const fields = createFields()
  scene.add(fields.group)

  let flight = null,
    preset = 0,
    dragging = false,
    down = null,
    hover = false
  const pointer = new THREE.Vector2(8, 8),
    raycaster = new THREE.Raycaster()
  const hint = document.getElementById('hint')
  const aim = new THREE.Vector3()
  let roofTour = false,
    returningAt = 0
  function chooseView(index, instant = false, automatic = false) {
    if (!automatic) {
      roofTour = false
      returningAt = 0
    }
    preset = index
    onView(index)
    const tall = 1 - THREE.MathUtils.smoothstep(camera.aspect, 0.58, 1.1)
    let fov = 39.2 + 13 * tall
    // Keep the flush ring above the two-line greeting on short displays.
    const short =
      innerWidth > innerHeight
        ? 0.23 * (1 - THREE.MathUtils.smoothstep(innerHeight, 590, 875)) +
          0.26 * (1 - THREE.MathUtils.smoothstep(innerHeight, 320, 468))
        : 0.49 * (1 - THREE.MathUtils.smoothstep(innerHeight, 550, 805))
    const target = new THREE.Vector3(0, 1.045 - 0.72 * tall - short, 0)
    const position = new THREE.Vector3(0, 1.55, 7.295)
    if (index === 1) {
      position.set(0.538, 1.65, 1.01 + 0.27 * tall)
      target.set(0.03, 1.476 - 0.124 * tall, 0.071)
    } else if (index === 2) {
      position.set(2.72, 7.17 + 0.87 * tall, 3.93)
      target.set(-0.03, 0.56, 0.07 + 0.76 * tall)
    } else if (index === 3) {
      position.set(0.245, 1.025, 3.68)
      target.set(0.536, 3.49, 0.745)
      fov = 68 + 15 * tall
    }
    const end = new THREE.Spherical().setFromVector3(position.clone().sub(target))
    const start = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
    end.theta += 2 * Math.PI * Math.round((start.theta - end.theta) / (2 * Math.PI))
    flight = {
      target,
      fromFov: camera.fov,
      fov,
      start,
      end,
      origin: controls.target.clone(),
      at: performance.now(),
      duration: instant || calm ? 0 : automatic ? 1760 : 1330,
    }
    // Clear inertia from the previous drag before taking control of the camera.
    controls.enableDamping = false
    controls.update()
    controls.enableDamping = true
    if (!flight.duration) moveCamera(1)
  }
  function moveCamera(f) {
    const { target, origin, start, end } = flight
    const k = f * f * f * (10 - 15 * f + 6 * f * f)
    camera.fov = THREE.MathUtils.lerp(flight.fromFov, flight.fov, k)
    camera.updateProjectionMatrix()
    controls.target.lerpVectors(origin, target, k)
    radius.copy(start)
    for (const prop of ['theta', 'phi', 'radius']) radius[prop] += (end[prop] - start[prop]) * k
    radius.radius += Math.sin(f * Math.PI) * 0.22
    camera.position.setFromSpherical(radius).add(controls.target)
    camera.lookAt(controls.target)
    if (f >= 1) flight = null
  }
  const radius = new THREE.Spherical()
  const maxDpr = () => Math.min(devicePixelRatio, 1.85, Math.sqrt(2900000 / (innerWidth * innerHeight)))
  let resolution = maxDpr()
  function resize() {
    camera.aspect = innerWidth / innerHeight
    if (preset < 0) camera.fov = 39.2 + 13 * (1 - THREE.MathUtils.smoothstep(camera.aspect, 0.58, 1.1))
    camera.updateProjectionMatrix()
    renderer.setPixelRatio((resolution = maxDpr()))
    renderer.setSize(innerWidth, innerHeight, false)
    if (preset >= 0) chooseView(preset, true, true)
  }
  resize()
  window.addEventListener('resize', resize)
  function free() {
    if (preset >= 0) onView((preset = -1))
    flight = null
    roofTour = false
    returningAt = 0
  }
  controls.addEventListener('start', () => {
    dragging = true
  })
  controls.addEventListener('end', () => {
    dragging = false
  })
  canvas.addEventListener('wheel', free, { passive: true })
  function track(event) {
    const rect = canvas.getBoundingClientRect()
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      (-(event.clientY - rect.top) / rect.height) * 2 + 1,
    )
    if (event.pointerType === 'mouse' && hint) {
      hint.style.left = Math.min(innerWidth - 95, Math.max(95, event.clientX)) + 'px'
      hint.style.top = Math.max(45, event.clientY - 32) + 'px'
    }
    if (down && (Math.hypot(event.clientX - down.x, event.clientY - down.y) > 4 || !event.isPrimary)) {
      down = null
      free()
    }
  }
  function leave() {
    pointer.set(8, 8)
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (event.isPrimary) down = { x: event.clientX, y: event.clientY }
    track(event)
  })
  canvas.addEventListener('pointermove', track)
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('pointercancel', () => {
    down = null
    leave()
  })
  canvas.addEventListener('pointerup', (event) => {
    if (down && event.button === 0) {
      raycaster.setFromCamera(pointer, camera)
      const p = matter.contact(raycaster)
      if (p) {
        aim.copy(p)
        state.touch.value.copy(p)
        state.pulse.value = 0
        onTouch(true)
        hint?.classList.remove('visible')
        onWake()
      }
    }
    down = null
    if (event.pointerType !== 'mouse') leave()
  })
  window.addEventListener('blur', () => {
    leave()
    down = null
  })
  let last = performance.now(),
    frames = 0,
    total = 0,
    probeDirty = false,
    overview = 0
  const delta = new THREE.Vector3()
  function draw(now) {
    const dt = Math.max(0.001, (now - last) * 0.001)
    last = now
    const t = (state.time.value += Math.min(dt, 0.12) * (calm ? 0.36 : 1))
    const elapsed = Math.min(dt, 0.38)
    state.travel.value = advanceRoof(state.travel.value, model.roof, elapsed)
    model.travel = state.travel.value
    const approach = (uniform, goal, rate) => {
      const v = THREE.MathUtils.damp(uniform.value, goal, rate, elapsed)
      uniform.value = Math.abs(v - goal) < 0.002 ? goal : v
      return Math.abs(uniform.value - goal)
    }
    const frostLeft = approach(state.frost, Number(model.privacy), 3.06)
    const sunsetLeft = approach(state.dusk, Number(model.period === 1), 2.49)
    const nightLeft = approach(state.night, Number(model.period === 2), 2.49)
    model.frost = state.frost.value
    model.weatherProgress = 1 - Math.max(sunsetLeft, nightLeft)
    const busy = frostLeft + nightLeft + sunsetLeft + Math.abs(model.travel - Number(model.roof)) > 0
    if (busy) probeDirty = true
    if (roofTour && model.travel === Number(model.roof)) {
      if (!returningAt) returningAt = now + 310
      if (now >= returningAt && !flight) {
        roofTour = false
        returningAt = 0
        if (!model.roof || model.period !== 2) chooseView(0, false, true)
      }
    }
    if (flight) moveCamera(THREE.MathUtils.clamp((now - flight.at) / flight.duration, 0, 1))
    if (!flight) controls.update()
    // Keep orbiting possible all the way around without crossing any walls.
    delta.subVectors(camera.position, controls.target).normalize()
    controls.maxDistance = Math.min(
      9.85,
      (delta.z < 0 ? 3.21 + controls.target.z : 7.4 - controls.target.z) /
        Math.max(0.01, Math.abs(delta.z)),
      (5.29 - Math.abs(controls.target.x)) / Math.max(0.01, Math.abs(delta.x)),
    )
    if (
      camera.position.distanceTo(controls.target) > controls.maxDistance &&
      camera.position.y < 4.38
    ) {
      camera.position.copy(controls.target).addScaledVector(delta, controls.maxDistance)
      camera.lookAt(controls.target)
    }
    // The overhead target is close to the floor. Expand the minimum orbit
    // radius above it so zooming in cannot put the lens inside the sculpture.
    controls.minDistance = 0.762 + Math.abs(1.47 - controls.target.y) * Math.max(0, delta.y)
    if (camera.position.distanceTo(controls.target) < controls.minDistance) {
      camera.position.copy(controls.target).addScaledVector(delta, controls.minDistance)
    }
    const floorLimit = 0.27
    if (camera.position.y < floorLimit) {
      camera.position.y = floorLimit
      camera.lookAt(controls.target)
    }
    camera.updateMatrixWorld()
    room.update(camera)
    matter.update(t)
    const smooth = (value, goal, rate = 3.6) => {
      const v = THREE.MathUtils.damp(value, goal, rate, Math.min(0.15, dt))
      return Math.abs(v - goal) < 0.0001 ? goal : v
    }
    const modes = state.modes.value
    modes.x = smooth(modes.x, model.intent === 1 ? 1 : 0)
    modes.y = smooth(modes.y, model.intent === 2 ? 1 : 0)
    state.autonomy.value = smooth(state.autonomy.value, model.autonomy, 6)
    state.pulse.value += Math.min(0.126, dt)
    let contact = null
    if (pointer.x < 2 && (!dragging || down) && !flight) {
      raycaster.setFromCamera(pointer, camera)
      contact = matter.contact(raycaster)
      if (contact) aim.copy(contact)
    }
    if (!!contact !== hover) {
      hover = !!contact
      canvas.classList.toggle('near', hover)
      hint?.classList.toggle('visible', hover)
    }
    const active = hover || state.pulse.value < 1.48
    if (active && state.wake.value < 0.01) state.touch.value.copy(aim)
    state.touch.value.lerp(aim, 1 - Math.exp(-dt * 16))
    state.wake.value = smooth(state.wake.value, active ? 1 : 0, active ? 6 : 2.5)
    overview = smooth(overview, model.overview ? 1 : 0, 4.6)
    model.careTime = model.intent === 2 ? model.careTime + Math.min(dt, 0.12) * (calm ? 0.36 : 1) : 0
    // Intake power rises after the first craft has cleared its charging berth.
    const intake = THREE.MathUtils.smoothstep(model.careTime, 1.24, 2.52)
    model.order = nextOrder(model.order, Math.min(dt, 0.24), model.intent, model.autonomy * intake)
    model.aperture = state.roof.value
    if (probeDirty && !busy && !flight && camera.position.y < 3.72) {
      fields.group.visible = false
      matter.refresh()
      fields.group.visible = true
      probeDirty = false
    }
    model.docked = fields.update(
      t,
      modes.x,
      modes.y,
      state.autonomy.value,
      state.wake.value,
      overview,
      model.order,
    )
    onTouch(active)
    renderer.render(scene, camera)
    if (frames === 0) canvas.dataset.ready = 'true'
    // Give slower integrated GPUs headroom without compromising text sharpness.
    if (dt < 0.5 && frames > 6) total += dt
    if (++frames === 61 && total > 2.42 && resolution > 0.81) {
      resolution = Math.max(0.81, resolution * 0.79)
      renderer.setPixelRatio(resolution)
    }
  }
  renderer.setAnimationLoop(draw)
  function demonstrateRoof() {
    if (calm) {
      if (model.period === 2 && model.roof) chooseView(3, true)
      else if (preset !== 0) chooseView(0, true)
      return
    }
    if (preset !== 3) {
      roofTour = true
      chooseView(3, false, true)
    } else if (!model.roof) roofTour = true
    returningAt = 0
  }
  return { view: chooseView, demonstrateRoof }
}
