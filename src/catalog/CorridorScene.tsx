import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as THREE from "three";
import { SHELVES, type CatalogItem, type Language, type ShelfId } from "./data";
import { CorridorWorld, type ScreenRect } from "./CorridorWorld";
import { RunwayWalls } from "./RunwayWalls";
import { clamp, dampProgress, lensBlend, nextStop, runwayPose, WORK_END } from "./runwayMath";
import { sanctuaryFov } from "./sanctuaryPath";
import {
  GLIDE_SECONDS, INNER_SLOTS, OUTER_SLOTS, SMALL_SCREEN_QUERY, cameraNearPlane, dampAngle, focusPose, galleryFov,
  interpolatePose, nearestAngle, nextWalkAngle, shelfAtAngle, shelfStart,
  walkOffset, walkPose, type Pose,
} from "./corridorMath";

export type CorridorHandle = {
  refresh: () => void;
  gotoShelf: (id: ShelfId) => void;
  step: (direction: 1 | -1) => void;
  exitFocus: () => void;
  focusItem: (id: string) => void;
  getItemRect: (id: string) => ScreenRect | null;
};
export type CorridorSceneProps = {
  runway?: {
    walls: HTMLElement[];
    target: () => number;
    scroll: (progress: number, smooth: boolean) => void;
    onFrame: (progress: number) => void;
  };
  embedded?: boolean;
  language: Language;
  reducedMotion: boolean;
  active: boolean;
  onShelfChange: (id: ShelfId) => void;
  onFocusChange: (item: CatalogItem | null) => void;
  onHover: (item: CatalogItem | null, point: { x: number; y: number } | null) => void;
  onOpen: (item: CatalogItem, rect: ScreenRect) => void;
  onReady: () => void;
  onError: () => void;
};
type Glide = { from: Pose; to: Pose; elapsed: number; duration: number; intro?: boolean };
const noop = () => {};
const emptyHandle: CorridorHandle = { refresh: noop, gotoShelf: noop, step: noop, exitFocus: noop, focusItem: noop, getItemRect: () => null };

/** The room stays still. One demand-driven loop moves only the visitor's camera. */
export default forwardRef<CorridorHandle, CorridorSceneProps>(function CorridorScene(props, ref) {
  const hostRef = useRef<HTMLDivElement>(null);
  const current = useRef(props);
  const controls = useRef<CorridorHandle>(emptyHandle);
  const invalidate = useRef(noop);
  current.current = props;
  useImperativeHandle(ref, () => ({
    refresh: () => invalidate.current(),
    gotoShelf: id => controls.current.gotoShelf(id),
    step: direction => controls.current.step(direction),
    exitFocus: () => controls.current.exitFocus(),
    focusItem: id => controls.current.focusItem(id),
    getItemRect: id => controls.current.getItemRect(id),
  }), []);
  useEffect(() => { invalidate.current(); }, [props.active, props.reducedMotion, props.language]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      host.dataset.state = "error";
      current.current.onError();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    host.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-hidden", "true");
    const runway = current.current.runway;
    let progress = runway?.target() ?? 0;
    let lastTarget = progress;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#F4F1EA");
    scene.fog = new THREE.Fog("#F4F1EA", 14, 54);
    const camera = new THREE.PerspectiveCamera(56, 1, .05, 100);
    let workFov = 56, readingFov = 56;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const look = new THREE.Vector3();
    const smallQuery = window.matchMedia(SMALL_SCREEN_QUERY);
    let small = smallQuery.matches;
    let portrait = window.innerWidth < window.innerHeight && small;
    let offset = walkOffset(portrait);
    let targetAngle = offset;
    let pose = walkPose(offset, portrait);
    let focusedId: string | null = null;
    let hoveredId: string | null = null;
    let currentShelf: ShelfId | null = null;
    let glide: Glide | null = null;
    let returning: { from: Pose; elapsed: number } | null = null;
    let frame = 0;
    let renderCount = 0;
    let lastFrame = 0;
    let started = false;
    let disposed = false;
    let failed = false;
    let visible = true;
    let pointerInside = false;
    let pointerClient = { x: 0, y: 0 };
    let lastHoverKey = "";
    let language = current.current.language;
    let fontTimer = 0;
    let drag: { id: number; x: number; y: number; angle: number; moved: boolean; blocked: boolean; touch: boolean } | null = null;
    let world: CorridorWorld;
    try {
      world = new CorridorWorld(renderer, language, () => invalidate.current(), !!runway);
    } catch {
      renderer.dispose();
      renderer.domElement.remove();
      host.dataset.state = "error";
      current.current.onError();
      return;
    }
    scene.add(world.group);
    const walls = runway ? new RunwayWalls(host, runway.walls) : null;
    host.dataset.projectCount = String(world.exhibits.length);
    host.dataset.outerSlots = String(OUTER_SLOTS);
    host.dataset.innerSlots = String(INNER_SLOTS);

    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
    };
    const clearHover = () => {
      hoveredId = null;
      if (lastHoverKey) current.current.onHover(null, null);
      lastHoverKey = "";
    };
    const fail = () => {
      if (disposed || failed) return;
      failed = true;
      stop();
      host.dataset.state = "error";
      current.current.onError();
    };
    const applyPose = () => {
      const near = runway && progress >= WORK_END ? .05 : cameraNearPlane(pose.r);
      const fov = runway ? workFov + (readingFov-workFov)*lensBlend(progress) : workFov;
      if (Math.abs(camera.near-near) > .00001 || Math.abs(camera.fov-fov) > .000001) {
        camera.fov = fov;
        camera.near = near;
        camera.updateProjectionMatrix();
      }
      const ct = Math.cos(pose.th), st = Math.sin(pose.th);
      const cy = Math.cos(pose.yaw), sy = Math.sin(pose.yaw);
      camera.position.set(pose.r * ct, pose.y, pose.r * st);
      look.set(camera.position.x + cy * st + sy * ct, pose.y + pose.pitch, camera.position.z - cy * ct + sy * st);
      camera.lookAt(look);
      camera.updateMatrixWorld();
    };
    const getRect = (id: string) => world.projectRect(id, camera, host.getBoundingClientRect());
    const setFocus = (id: string | null) => {
      if (id === focusedId) return;
      focusedId = id;
      host.dataset.focused = id ?? "";
      current.current.onFocusChange(id ? world.find(id)!.item : null);
    };
    const startGlide = (to: Pose, duration = GLIDE_SECONDS, intro = false) => {
      targetAngle = to.th;
      if (current.current.reducedMotion) {
        pose = { ...to };
        glide = null;
        applyPose();
      } else glide = { from: { ...pose }, to, elapsed: 0, duration, intro };
      wake();
    };
    const exitFocus = () => {
      if (!focusedId) return;
      setFocus(null);
      startGlide(runway ? runwayPose(progress) : walkPose(pose.th + offset, portrait));
    };
    const focusItem = (id: string) => {
      const exhibit = world.find(id);
      if (!exhibit) return;
      returning = null;
      setFocus(id);
      startGlide(focusPose(nearestAngle(exhibit.angle, pose.th), exhibit.side, portrait));
    };
    const step = (direction: 1 | -1) => {
      if (runway) {
        if (focusedId) returning = { from: { ...pose }, elapsed: 0 };
        setFocus(null);
        glide = null;
        runway.scroll(nextStop(runway.target(), direction), true);
        return;
      }
      if (focusedId) { exitFocus(); return; }
      glide = null;
      targetAngle = nextWalkAngle(targetAngle, offset, direction);
      wake();
    };
    controls.current = {
      refresh: wake,
      gotoShelf(id) {
        setFocus(null);
        startGlide(walkPose(nearestAngle(shelfStart(id, offset), pose.th), portrait));
      },
      step, exitFocus, focusItem, getItemRect: getRect,
    };

    const pick = () => {
      if (!pointerInside || (runway && progress >= WORK_END) || Math.abs(pointer.x) > 1 || Math.abs(pointer.y) > 1) return undefined;
      raycaster.setFromCamera(pointer, camera);
      raycaster.near = camera.near;
      return world.pick(raycaster);
    };
    const updateHover = () => {
      const hovered = !drag?.moved ? pick() : undefined;
      hoveredId = hovered?.item.id ?? null;
      host.style.cursor = drag?.moved ? "grabbing" : hovered ? "pointer" : "grab";
      let item = hovered?.item ?? null;
      let point: { x: number; y: number } | null = item ? pointerClient : null;
      if (small && focusedId) {
        const rect = getRect(focusedId);
        item = world.find(focusedId)!.item;
        point = rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height * .55 } : null;
      }
      const key = item && point ? `${item.id}:${Math.round(point.x)}:${Math.round(point.y)}` : "";
      if (key !== lastHoverKey) {
        lastHoverKey = key;
        current.current.onHover(item, point);
      }
    };

    const render = (stamp: number) => {
      frame = 0;
      if (disposed || failed || !started || !current.current.active || !visible || document.hidden) return;
      const reduced = current.current.reducedMotion;
      const dt = lastFrame ? Math.min((stamp - lastFrame) / 1000, .05) : 1 / 60;
      lastFrame = stamp;
      if (language !== current.current.language) {
        language = current.current.language;
        world.setLanguage(language);
      }
      let moving = false;
      if (runway) {
        const target = runway.target();
        if (Math.abs(target - lastTarget) > .00001) {
          if (focusedId || glide) returning = { from: { ...pose }, elapsed: 0 };
          setFocus(null);
          glide = null;
        }
        lastTarget = target;
        progress = reduced ? target : dampProgress(progress, target, dt);
        moving = Math.abs(target-progress) > 1e-7;
        if (!moving) progress = target;
        runway.onFrame(progress);
      }
      if (glide) {
        glide.elapsed += dt;
        const progress = reduced ? 1 : Math.min(1, glide.elapsed / glide.duration);
        pose = interpolatePose(glide.from, glide.to, progress, glide.intro);
        if (progress >= 1) glide = null;
        else moving = true;
      } else if (runway && !focusedId) {
        pose = runwayPose(progress);
        if (returning) {
          returning.elapsed += dt;
          const t = reduced ? 1 : Math.min(1, returning.elapsed / .38);
          pose = interpolatePose(returning.from, pose, t);
          if (t === 1) returning = null;
          else moving = true;
        }
      } else if (!focusedId) {
        const angle = reduced ? targetAngle : dampAngle(pose.th, targetAngle, dt);
        pose = walkPose(Math.abs(targetAngle - angle) < .00005 ? targetAngle : angle, portrait);
        moving = pose.th !== targetAngle;
      }
      applyPose();
      walls?.render(progress, camera, !moving);
      updateHover();
      moving = world.updateHighlights(hoveredId, focusedId, dt, reduced) || moving;
      const shelf = focusedId ? world.find(focusedId)!.item.shelf : glide?.intro ? "uiux" : shelfAtAngle(pose.th, offset);
      if (shelf !== currentShelf) {
        currentShelf = shelf;
        current.current.onShelfChange(shelf);
      }
      host.dataset.shelf = shelf;
      host.dataset.cameraAngle = pose.th.toFixed(5);
      host.dataset.state = reduced ? "reduced" : glide ? "gliding" : focusedId ? "focused" : moving ? "walking" : "idle";
      try { renderer.render(scene, camera); } catch { fail(); return; }
      host.dataset.renderCount = String(++renderCount);
      if (moving && !reduced && !frame) frame = requestAnimationFrame(render);
    };
    function wake() {
      if (disposed || failed) return;
      if (!current.current.active || !visible || document.hidden) {
        stop();
        clearHover();
        host.dataset.state = "inactive";
        return;
      }
      if (!started) return;
      if (!frame) {
        frame = requestAnimationFrame(render);
      }
    }
    invalidate.current = wake;

    const resize = () => {
      const bounds = host.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      small = smallQuery.matches;
      const wasPortrait = portrait;
      portrait = bounds.width < bounds.height && small;
      offset = walkOffset(portrait);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(bounds.width, bounds.height);
      camera.aspect = bounds.width / bounds.height;
      workFov = galleryFov(camera.aspect, Math.max(...SHELVES.map(shelf => shelf.width)));
      readingFov = sanctuaryFov(camera.aspect,workFov);
      camera.fov = workFov;
      camera.updateProjectionMatrix();
      walls?.resize(bounds.width, bounds.height, readingFov);
      if (wasPortrait !== portrait || !started) {
        if (focusedId) {
          const exhibit = world.find(focusedId)!;
          pose = focusPose(nearestAngle(exhibit.angle, pose.th), exhibit.side, portrait);
          targetAngle = pose.th;
        } else pose = walkPose(pose.th, portrait);
        glide = null;
      }
      applyPose();
      wake();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    const visibilityObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }, { threshold: 0 });
    visibilityObserver.observe(host);
    const onVisibility = () => { pointerInside = false; drag = null; wake(); };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onVisibility);
    const onContextLost = (event: Event) => { event.preventDefault(); fail(); };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    const updatePointer = (event: PointerEvent) => {
      const bounds = host.getBoundingClientRect();
      pointerClient = { x: event.clientX, y: event.clientY };
      pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
      pointerInside = Math.abs(pointer.x) <= 1 && Math.abs(pointer.y) <= 1;
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!current.current.active || !started || event.button !== 0 || !event.isPrimary) return;
      if (runway && event.target instanceof Element && event.target.closest("a, button, summary, input, textarea, [tabindex='0'], .runway-wall :is(p,h2,h3,li,dt,dd)")) return;
      updatePointer(event);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, angle: runway ? runway.target() : targetAngle, moved: false, blocked: false, touch: event.pointerType !== "mouse" };
      if (!runway || !(event.target instanceof Element && event.target.closest(".runway-wall"))) host.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!current.current.active || !started) return;
      updatePointer(event);
      if (drag && drag.id === event.pointerId) {
        const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) > 6) {
          drag.moved = true;
          // A vertical gesture belongs to the homepage, including on touch devices.
          if (current.current.embedded && Math.abs(dy) > Math.abs(dx)) drag.blocked = true;
          else if (focusedId) { drag.blocked = true; exitFocus(); }
        }
        if (drag.moved && !drag.blocked) {
          glide = null;
          if (runway) runway.scroll(clamp(drag.angle - dx / Math.max(2600, host.clientWidth * 3)), false);
          else targetAngle = drag.angle + (current.current.embedded || Math.abs(dx) > Math.abs(dy) ? dx : dy) * (small ? .0042 : .0022);
        }
      }
      wake();
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      updatePointer(event);
      const gesture = drag;
      drag = null;
      if (host.hasPointerCapture(event.pointerId)) host.releasePointerCapture(event.pointerId);
      if (!gesture.moved) {
        const exhibit = pick();
        if (exhibit) {
          if (exhibit.item.id === focusedId) {
            if (!glide) {
              const rect = getRect(exhibit.item.id);
              if (rect) current.current.onOpen(exhibit.item, rect);
            }
          } else focusItem(exhibit.item.id);
        } else exitFocus();
      }
      if (gesture.touch) pointerInside = false;
      wake();
    };
    const onPointerLeave = () => { if (!drag) pointerInside = false; wake(); };
    const onPointerCancel = (event: PointerEvent) => {
      if (host.hasPointerCapture(event.pointerId)) host.releasePointerCapture(event.pointerId);
      drag = null;
      pointerInside = false;
      wake();
    };
    const onWheel = (event: WheelEvent) => {
      if (!current.current.active || !started) return;
      if (current.current.embedded && !event.shiftKey) return;
      event.preventDefault();
      if (focusedId) { exitFocus(); return; }
      glide = null;
      const multiplier = event.deltaMode === 1 ? 33 : event.deltaMode === 2 ? host.clientHeight : 1;
      targetAngle -= (event.deltaY || event.deltaX) * multiplier * .0016;
      wake();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!current.current.active || !started || event.altKey || event.ctrlKey || event.metaKey) return;
      if (current.current.embedded) {
        if (!visible || !(event.target instanceof Node) || !host.closest(".catalog-app")?.contains(event.target)) return;
        if (event.key === "ArrowDown" || event.key === "ArrowUp") return;
      }
      if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable='true']")) return;
      if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) {
        event.preventDefault();
        step(event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1);
      } else if (event.key === "Escape" && focusedId) { event.preventDefault(); exitFocus(); }
    };
    host.addEventListener("pointerdown", onPointerDown);
    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerup", onPointerUp);
    host.addEventListener("pointerleave", onPointerLeave);
    host.addEventListener("pointercancel", onPointerCancel);
    if (!runway) host.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    resize();

    const begin = () => {
      if (disposed || failed || started) return;
      started = true;
      window.clearTimeout(fontTimer);
      current.current.onReady();
      const destination = walkPose(offset, portrait);
      if (runway) {
        progress = runway.target();
        pose = runwayPose(progress);
        wake();
      } else if (!current.current.reducedMotion) {
        pose = { ...destination, th: destination.th + .16, r: destination.r - .35 };
        startGlide(destination, 1.4, true);
      } else { pose = destination; targetAngle = offset; wake(); }
    };
    fontTimer = window.setTimeout(begin, 4000);
    if (runway) begin();
    void document.fonts.ready.then(() => {
      if (disposed || failed) return;
      world.setLanguage(current.current.language, true);
      begin();
    });

    return () => {
      disposed = true;
      stop();
      window.clearTimeout(fontTimer);
      invalidate.current = noop;
      controls.current = emptyHandle;
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onVisibility);
      window.removeEventListener("keydown", onKeyDown);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      host.removeEventListener("pointerdown", onPointerDown);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerup", onPointerUp);
      host.removeEventListener("pointerleave", onPointerLeave);
      host.removeEventListener("pointercancel", onPointerCancel);
      host.removeEventListener("wheel", onWheel);
      world.dispose();
      walls?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="catalog-stage" data-state="loading" aria-hidden={props.runway ? undefined : true} />;
});
