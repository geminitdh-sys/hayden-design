import { Color, MathUtils, PerspectiveCamera, Scene, Spherical, Vector3, WebGLRenderer } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createKit, makeGrain, makeHalo, temperatures } from './finish.js'
import { createStudio, contactMap } from './studio.js'
import { createOptics } from './optics.js'
import { createVesper } from './lamps/vesper.js'
import { createVein } from './lamps/vein.js'
import { createNacre } from './lamps/nacre.js'

const { lerp, clamp } = MathUtils
const polar = Math.PI / 2 - .106
const smooth = x => x * x * (3 - 2 * x)
const ease = x => 1 - (1-x)**3 * (1+3*x)
const radiance = s => s.power ? (s.brightness / 80) ** 1.64 : 0
const defaultPose = () => new Spherical(1, polar, 0)
const heights = [3.37, 3.395, 3.15]

function framing(w,h, i) {
  const aspect = w/h
  const phone = aspect <= 1.08 || w <= 680 && h > 500
  const fit = phone
    ? Math.min(.535, Math.max(.28, .81 - 248/h), aspect * .98)
    : Math.min(.645, .51 * aspect, .88 - 118/h)
  const y = phone ? .064 + 24/h + fit/2 : h < 540 ? .425 : .446
  return { aspect, x: phone ? .463 : .52, y, fit, height: heights[i] }
}

// Draw only while something moves. The three lightweight models share one
// context, PMREM, grain texture and postprocessing pipeline.
export function initGallery(root, state, thumbs) {
  const canvas = root.querySelector('#stage')
  const still = root.querySelector('#still')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const renderer = new WebGLRenderer({ canvas, alpha: false, powerPreference: 'high-performance' })
  const scene = new Scene()
  const camera = new PerspectiveCamera(25, 1, .05, 50)
  const grain = makeGrain(), soft = makeHalo()
  const studio = createStudio(renderer, scene, grain)
  const optics = createOptics(renderer)
  const artworks = [createVesper, createVein, createNacre].map(build => {
    const kit = createKit(grain, soft)
    const object = build(kit)
    const contact = contactMap(object)
    scene.add(object)
    return { kit, object, contact }
  })
  const orbit = new OrbitControls(camera, canvas)
  orbit.enablePan = false
  orbit.enableDamping = true
  orbit.dampingFactor = .105
  orbit.rotateSpeed = .64
  orbit.zoomSpeed = .76
  orbit.minPolarAngle = .69
  orbit.maxPolarAngle = Math.PI / 2 + .016
  orbit.zoomToCursor = false
  const tint = new Color().copy(temperatures[state.kelvin])
  let light = radiance(state), day = +state.day, pulse = 0, phase = 0
  let view, pose = defaultPose(), distance, selected = state.index, animation
  let raf = 0, previous = 0, active = true, disposed = false
  let quality = 1, totalFrameTime = 0, samples = 0, idleTimer, density = 1

  function setView(frame, position) {
    view = frame
    const { aspect, x, y, fit, height } = view
    camera.aspect = aspect
    distance = height / (fit * 2 * Math.tan(camera.fov * Math.PI / 360))
    orbit.minDistance = distance * (view.x < .5 ? .815 : .793)
    orbit.maxDistance = distance * 1.35
    orbit.target.set(0, height * .5, 0)
    camera.position.setFromSpherical(new Spherical(position.radius * distance,position.phi,position.theta)).add(orbit.target)
    camera.lookAt(orbit.target)
    // Off-axis projection leaves room for the label without moving the pivot.
    camera.setViewOffset(aspect * 1000,1000,(.5-x)*aspect*1000,(.5-y)*1000,aspect*1000,1000)
  }
  function render() {
    for (let i = 0; i < artworks.length; i++) artworks[i].object.visible = i === selected
    const { kit, contact } = artworks[selected]
    const level = light * (1 - pulse * (.26 - .26 * Math.cos(phase)))
    kit.setLight(tint, level)
    studio.update(tint, level * [1, .68, 1.15][selected], day, contact, view)
    optics.draw(scene, camera, level)
  }

  function readPose() {
    return new Spherical().setFromVector3(new Vector3().subVectors(camera.position, orbit.target)
      .divideScalar(distance))
  }
  function resize() {
    const w = root.clientWidth, h = root.clientHeight
    if (!w || !h) return
    density = Math.min(devicePixelRatio, 2, Math.sqrt(2250000 / (w*h)))
    setResolution(quality)
    setView(framing(w,h,selected), pose)
    request()
  }
  function setResolution(scale) {
    const width = Math.max(1,Math.round(root.clientWidth * density * scale))
    const height = Math.max(1,Math.round(root.clientHeight * density * scale))
    if (canvas.width !== width || canvas.height !== height) optics.resize(width,height)
  }
  function request() {
    if (!raf && active && !disposed && !document.hidden) {
      clearTimeout(idleTimer)
      raf = requestAnimationFrame(frame)
    }
  }
  function move(reset) {
    const changing = state.index !== selected
    if (!changing && !reset) return
    const previousIndex = selected
    if (changing && !reduced.matches) {
      // Snapshot the old view only during transitions. Normal frames incur
      // neither a second scene draw nor a GPU read-back.
      render()
      still.width = canvas.width
      still.height = canvas.height
      still.getContext('2d', {alpha:false}).drawImage(canvas,0,0)
      still.hidden = false
      still.style.opacity = '1'
    } else {
      still.hidden = true
    }
    selected = state.index
    pose = readPose()
    pose.theta = Math.atan2(Math.sin(pose.theta),Math.cos(pose.theta))
    const side = (selected - previousIndex + 3) % 3 === 1 ? 1 : -1
    animation = {
      start: performance.now(), duration: reduced.matches ? 0 : (changing ? 770 : 560),
      from: changing ? new Spherical(1.095,polar - .045,side * .43) : pose.clone(),
      changing
    }
    orbit.enabled = false
    // Clear any remaining angular velocity from the preceding gesture.
    orbit.enableDamping = false
    orbit.update()
    orbit.enableDamping = true
    view = framing(root.clientWidth, root.clientHeight, selected)
    request()
  }
  function frame(now) {
    raf = 0
    setResolution(quality)
    const elapsed = now - previous
    const dt = Math.min(.06, Math.max(.001,elapsed * .001))
    previous = now
    if (animation) {
      const { start, duration, from, changing } = animation
      const t = duration ? clamp((now - start)/duration,0,1) : 1
      const k = changing ? ease(t) : smooth(t)
      pose.set(lerp(from.radius,1,k),lerp(from.phi,polar,k),lerp(from.theta,0,k))
      setView(view,pose)
      if (changing) still.style.opacity = 1 - smooth(Math.min(1,t * 1.6))
      if (t === 1) {
        animation = null
        orbit.enabled = true
        still.hidden = true
        still.width = still.height = 1
      }
    }
    const moving = !animation && orbit.update(dt)
    pose = readPose()
    const target = temperatures[state.kelvin]
    const mix = 1 - Math.exp(-dt * (reduced.matches ? 42 : 7.6))
    const approach = (a,b) => Math.abs(a-b) < .001 ? b : lerp(a,b,mix)
    light = approach(light,radiance(state))
    day = approach(day,+state.day)
    pulse = approach(pulse,+state.breathe)
    if (pulse) phase = (phase + dt * Math.PI/3.4) % (2*Math.PI)
    else phase = 0
    tint.lerp(target,mix)
    if (Math.abs(tint.r-target.r) + Math.abs(tint.b-target.b) < .001) tint.copy(target)
    render()
    const busy = animation || moving || day !== +state.day || light !== radiance(state)
      || !tint.equals(target) || (pulse && light > 0)
    if (busy) {
      // Reduce resolution only after sustained slow frames, ignoring first
      // shader compilation, pauses and background tabs.
      if (elapsed > 0 && elapsed < 180 && quality > .65) {
        totalFrameTime += elapsed
        if (++samples >= 48) {
          if (totalFrameTime / samples > 17.8) {
            quality = Math.max(.65,quality * .80)
          }
          samples = totalFrameTime = 0
        }
      }
      request()
    } else if (quality < 1 && !raf) {
      // Bring back the ceramic grain and fine leaf ribs after the user stops.
      idleTimer = setTimeout(() => {
        if (active && !document.hidden) {
          setResolution(1)
          render()
        }
      }, 420)
    }
  }
  function wake() {
    previous = performance.now()
    request()
  }
  function visibility() {
    if (!document.hidden) wake()
  }
  const onResize = new ResizeObserver(resize)
  const onView = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting
    if (active) wake()
  })
  // Render catalogue views from the same geometry, once, at thumbnail scale.
  optics.resize(196,236)
  for (let i = 0; i < artworks.length; i++) {
    selected = i
    setView({ aspect: 196/236, x:.5,y:.48,fit:.777,height:heights[i] }, defaultPose())
    render()
    thumbs[i].getContext('2d').drawImage(canvas,0,0)
  }
  selected = state.index
  resize()
  render()
  orbit.update()
  orbit.addEventListener('change', request)
  orbit.addEventListener('start', wake)
  document.addEventListener('visibilitychange', visibility)
  onResize.observe(root)
  onView.observe(root)

  return {
    update() { move(false); if (!raf) wake() },
    reset() { move(true) },
    dispose() {
      disposed = true
      clearTimeout(idleTimer)
      cancelAnimationFrame(raf)
      onResize.disconnect()
      onView.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      orbit.dispose()
      scene.traverse(obj => {
        obj.geometry?.dispose()
        obj.material?.emissiveMap?.dispose()
        obj.material?.dispose()
      })
      for (const a of artworks) a.contact.dispose()
      grain.dispose()
      soft.dispose()
      studio.dispose()
      optics.dispose()
      renderer.dispose()
    }
  }
}
