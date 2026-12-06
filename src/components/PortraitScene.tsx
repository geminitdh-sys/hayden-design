import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import CONFIG, { MODEL_URL } from "../lib/portrait/config";
import { preparePortraitGeometry } from "../lib/portrait/preparePortraitGeometry";
import { createBustOccluder } from "../lib/portrait/createBustOccluder";
import { ProjectCardWall } from "../lib/portrait/ProjectCardWall";
import { PortraitHitMask } from "../lib/portrait/PortraitHitMask";
import { PROJECTS, type GalleryProject } from "../lib/portrait/projectGalleryConfig";
import { PORTRAIT_COUNT, type PortraitCloud, type PortraitMesh, type PortraitWorkerResult } from "../lib/portrait/types";
import {
  dustFragmentShader, dustVertexShader, lightFragmentShader, lightVertexShader,
  portraitFragmentShader, portraitVertexShader,
} from "../lib/portrait/shaders";

export type PortraitSceneProps = {
  paused: boolean;
  reducedMotion: boolean;
  language?: "zh" | "en";
  onProjectSelect?: (project: GalleryProject) => void;
  onProgress: (progress: number) => void;
  onReady: () => void;
  onError: () => void;
};

/** Three point sets sampled from the complete local GLB; sampling runs in a Worker. */
export default function PortraitScene(props: PortraitSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const current = useRef(props);
  const wakeRef = useRef<() => void>(() => {});
  current.current = props;

  useEffect(() => { wakeRef.current(); }, [props.paused, props.reducedMotion, props.language]);

  useEffect(() => {
    const host = hostRef.current;
    const parent = host?.parentElement;
    if (!host || !parent) return;

    const abort = new AbortController();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    } catch {
      host.dataset.renderState = "error";
      current.current.onError();
      return;
    }
    renderer.setClearColor("#040504", 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    // All transparent layers share the same group-order bucket; renderOrder
    // then deterministically sorts cards → silhouette → portrait → light/dust.
    const layers = new THREE.Group();
    layers.renderOrder = 1;
    scene.add(layers);
    const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
    const cameraTarget = new THREE.Vector3(0, .10, 0);
    const raycaster = new THREE.Raycaster();
    const lightPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.6);
    const pointer = new THREE.Vector2();
    const targetLight = new THREE.Vector3(-1.4, 1.2, 1.6);
    const smoothLight = targetLight.clone();
    const targetHead = new THREE.Vector2();
    const smoothHead = new THREE.Vector2();
    const ink = new THREE.Color("#dce2df");
    const bustUniforms = {
      uTime: { value: 0 }, uAssemble: { value: 0 },
      uSize: { value: 15 * renderer.getPixelRatio() },
      uGlint: { value: -9 }, uShine: { value: 99 },
      uHead: { value: new THREE.Vector2() }, uLight: { value: smoothLight },
      uRingCenter: { value: cameraTarget.clone() }, uRingRadius: { value: 1 },
      uInk: { value: ink }, uBlue: { value: new THREE.Color("#2dff7a") },
      uCream: { value: new THREE.Color("#f2f5f3") },
      uModelScale: { value: CONFIG.modelScale }, uModelYOffset: { value: CONFIG.modelYOffset },
      uVisorYOffset: { value: CONFIG.visorYOffset }, uVisorWidth: { value: CONFIG.visorWidth },
    };
    const dustUniforms = {
      uTime: { value: 0 }, uDpr: { value: renderer.getPixelRatio() },
      uOn: { value: 0 }, uInk: { value: ink },
    };
    const lightUniforms = { uDpr: { value: renderer.getPixelRatio() }, uOn: { value: 0 }, uFocus: { value: 1 } };
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.ShaderMaterial[] = [];
    let worker: Worker | undefined;
    let disposed = false;
    let failed = false;
    let ready = false;
    let loaded = false;
    let assembled = false;
    let visible = false;
    let pointerActive = false;
    let pointerEligible = false;
    let pointerStart: { x: number; y: number; id: string; stamp: number } | null = null;
    let lastTouch = 0;
    let pointerType = "mouse";
    let elapsed = 0;
    let lastFrame = 0;
    let frame = 0;
    let holdTimer = 0;
    let touchTimer = 0;
    let glintMin = -1;
    let glintMax = 1;
    let cursorLight: THREE.Points | undefined;
    let hitMask: PortraitHitMask | undefined;
    let bustOccluder: ReturnType<typeof createBustOccluder> | undefined;
    let galleryLanguage = current.current.language ?? "zh";
    const gallery = new ProjectCardWall(renderer, smoothLight, galleryLanguage, () => wakeRef.current());
    layers.add(gallery.group);
    host.dataset.galleryCount = String(PROJECTS.length);
    host.dataset.renderLayers = "cards:1,occluder:2,portrait:3,dust-light:4";

    const pickProject = () => {
      if (!pointerActive || !pointerEligible || bustUniforms.uAssemble.value < .95) return null;
      raycaster.setFromCamera(pointer, camera);
      const hit = gallery.pick(raycaster);
      return hit && !hitMask?.contains(pointer, camera, bustUniforms.uHead.value) ? hit : null;
    };

    const points = (geometry: THREE.BufferGeometry, uniforms: Record<string, THREE.IUniform>, vertexShader: string, fragmentShader: string) => {
      const material = new THREE.ShaderMaterial({
        uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest: true,
        blending: THREE.AdditiveBlending, toneMapped: false,
      });
      const cloud = new THREE.Points(geometry, material);
      cloud.frustumCulled = false;
      geometries.push(geometry);
      materials.push(material);
      layers.add(cloud);
      return cloud;
    };

    const announceReady = () => {
      if (ready) return;
      ready = true;
      current.current.onReady();
    };
    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
    };
    const fail = () => {
      if (disposed || failed) return;
      failed = true;
      abort.abort();
      worker?.terminate();
      window.clearTimeout(holdTimer);
      window.clearTimeout(touchTimer);
      stop();
      host.dataset.renderState = "error";
      current.current.onError();
    };

    const render = (stamp: number) => {
      frame = 0;
      if (disposed || failed || !loaded || !visible || document.hidden) return;
      const { paused, reducedMotion } = current.current;
      const frozen = paused || reducedMotion;
      const dt = lastFrame ? Math.min((stamp - lastFrame) / 1000, .05) : 0;
      lastFrame = stamp;
      if (!frozen) elapsed += dt;
      const time = reducedMotion ? 0 : elapsed;
      if (frozen || elapsed >= 2.6) assembled = true;
      const assemble = assembled ? 1 : Math.min(1, elapsed / 2.6);
      bustUniforms.uAssemble.value = assemble;
      if (bustOccluder) bustOccluder.visible = assemble > .45;
      if (assemble > .55) announceReady();

      if (!paused || reducedMotion) {
        const active = pointerActive && (pointerType !== "touch" || stamp - lastTouch < 1500);
        if (active) {
          raycaster.setFromCamera(pointer, camera);
          raycaster.ray.intersectPlane(lightPlane, targetLight);
          targetHead.set(.28 * pointer.x, .12 * pointer.y);
        } else {
          targetLight.set(1.9 * Math.sin(.45 * time), .5 + .8 * Math.cos(.33 * time), 2.6);
          targetHead.set(.16 * Math.sin(.45 * time), .05 * Math.cos(.33 * time));
        }
        if (reducedMotion) {
          smoothLight.copy(targetLight);
          smoothHead.set(0, 0);
        } else {
          smoothLight.lerp(targetLight, 1 - Math.exp(-dt * 5));
          smoothHead.lerp(targetHead, 1 - Math.exp(-dt * (active ? 3 : 1.5)));
        }
        bustUniforms.uHead.value.set(smoothHead.x, -smoothHead.y);
      }
      cursorLight?.position.copy(smoothLight);
      bustUniforms.uTime.value = time;
      dustUniforms.uTime.value = time;
      if (frozen) {
        lightUniforms.uOn.value = 1;
        dustUniforms.uOn.value = 1;
      } else {
        lightUniforms.uOn.value += (Math.min(1, assemble * 1.6) - lightUniforms.uOn.value) * (1 - Math.exp(-dt * 4));
        dustUniforms.uOn.value += (1 - dustUniforms.uOn.value) * (1 - Math.exp(-dt * .8));
      }

      const shine = (time - 2.34) / 2.2;
      bustUniforms.uShine.value = !reducedMotion && shine >= 0 && shine <= 1
        ? 2.8 - (1 - (1 - shine) ** 2) * 7.4 : 99;
      const glint = (time - 4.6) % 4.2;
      bustUniforms.uGlint.value = !reducedMotion && time >= 4.6 && glint < .9
        ? THREE.MathUtils.lerp(glintMin - .15, glintMax + .15, glint / .9) : -9;
      const language = current.current.language ?? "zh";
      if (language !== galleryLanguage) {
        galleryLanguage = language;
        gallery.setLanguage(language);
        updateTextExclusions();
      }
      gallery.update(dt, assemble, frozen);
      const hit = pickProject();
      gallery.setHovered(hit?.project.id ?? null);
      // A reduced-motion or paused scene redraws only in response to an event.
      if (frozen) gallery.update(0, assemble, true);
      const focus = hit ? .72 : 1;
      lightUniforms.uFocus.value = frozen ? focus : THREE.MathUtils.lerp(lightUniforms.uFocus.value, focus, 1 - Math.exp(-dt * 7));
      host.dataset.galleryHovered = hit?.project.id ?? "";
      host.dataset.galleryMotion = frozen ? "static" : hit ? "slowed" : "drifting";
      host.dataset.renderState = reducedMotion ? "reduced" : paused ? "paused" : "running";
      try { renderer.render(scene, camera); } catch { fail(); return; }
      if (!frozen && !frame) frame = requestAnimationFrame(render);
    };

    const wake = () => {
      if (disposed || failed || !loaded) return;
      if (!visible || document.hidden) {
        stop();
        host.dataset.renderState = "offscreen";
        return;
      }
      if (!frame) {
        lastFrame = 0;
        frame = requestAnimationFrame(render);
      }
    };
    wakeRef.current = wake;

    const updateTextExclusions = () => {
      const bounds = host.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const regions = Array.from<Element>(parent.querySelectorAll(".portrait-name, .portrait-tagline")).map(label => {
        const rect = label.getBoundingClientRect();
        return new THREE.Vector4(
          ((rect.left + rect.width / 2 - bounds.left) / bounds.width) * 2 - 1,
          1 - ((rect.top + rect.height / 2 - bounds.top) / bounds.height) * 2,
          (rect.width + 48) / bounds.width,
          (rect.height + 32) / bounds.height,
        );
      });
      gallery.setTextExclusions(regions);
    };

    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height);
      camera.aspect = width / height;
      const tangent = Math.tan(Math.PI / 12);
      const distance = Math.max(2.7 / tangent, 1.7 / (tangent * camera.aspect));
      camera.position.set(0, cameraTarget.y, distance);
      camera.lookAt(cameraTarget);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      bustUniforms.uRingRadius.value = 92 * 2 * distance * tangent / height;
      bustUniforms.uSize.value = 15 * dpr;
      lightUniforms.uDpr.value = dpr;
      dustUniforms.uDpr.value = dpr;
      gallery.resize(camera.aspect);
      updateTextExclusions();
      wake();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    }, { threshold: 0 });
    observer.observe(host);
    const onPointer = (event: PointerEvent) => {
      const bounds = host.getBoundingClientRect();
      if (!bounds.width || !bounds.height || event.clientY < bounds.top || event.clientY > bounds.bottom
        || event.clientX < bounds.left || event.clientX > bounds.right) {
        pointerActive = false;
        pointerEligible = false;
        if (current.current.reducedMotion || current.current.paused) wake();
        return;
      }
      pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
      pointerActive = true;
      pointerEligible = !(event.target instanceof Element && event.target.closest("a, button, input, select, textarea, [role='button']"));
      pointerType = event.pointerType;
      window.clearTimeout(touchTimer);
      if (event.pointerType === "touch") {
        lastTouch = performance.now();
        // Reduced motion renders only on demand, including the end of a touch.
        touchTimer = window.setTimeout(() => {
          pointerActive = false;
          if (current.current.reducedMotion || current.current.paused) wake();
        }, 1500);
      }
      if (current.current.reducedMotion || current.current.paused) wake();
    };
    const onPointerDown = (event: PointerEvent) => {
      onPointer(event);
      const hit = event.button === 0 ? pickProject() : null;
      pointerStart = hit ? { x: event.clientX, y: event.clientY, id: hit.project.id, stamp: performance.now() } : null;
    };
    const onPointerUp = (event: PointerEvent) => {
      onPointer(event);
      const start = pointerStart;
      pointerStart = null;
      if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 7
        || performance.now() - start.stamp > 800) return;
      const hit = pickProject();
      if (!hit || hit.project.id !== start.id) return;
      if (current.current.onProjectSelect) current.current.onProjectSelect(hit.project);
      else if (hit.project.href) window.location.assign(hit.project.href);
    };
    const onLeave = () => {
      pointerActive = false;
      pointerStart = null;
      window.clearTimeout(touchTimer);
      if (current.current.reducedMotion || current.current.paused) wake();
    };
    const onVisibility = () => { onLeave(); wake(); };
    const onLost = (event: Event) => { event.preventDefault(); fail(); };
    parent.addEventListener("pointermove", onPointer, { passive: true });
    parent.addEventListener("pointerdown", onPointerDown, { passive: true });
    parent.addEventListener("pointerup", onPointerUp, { passive: true });
    parent.addEventListener("pointerleave", onLeave);
    parent.addEventListener("pointercancel", onLeave);
    window.addEventListener("blur", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    renderer.domElement.addEventListener("webglcontextlost", onLost);
    resize();
    void document.fonts?.ready.then(() => { if (!disposed) { updateTextExclusions(); wake(); } });

    const installCloud = (cloud: PortraitCloud) => {
      if (cloud.positions.length !== PORTRAIT_COUNT * 3) throw new Error("Invalid portrait point count");
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(cloud.positions, 3));
      geometry.setAttribute("normal", new THREE.BufferAttribute(cloud.normals, 3));
      geometry.setAttribute("aPart", new THREE.BufferAttribute(cloud.parts, 1));
      geometry.setAttribute("aRand", new THREE.BufferAttribute(cloud.random, 1));
      geometry.setAttribute("aShade", new THREE.BufferAttribute(cloud.shade, 2));
      geometry.setAttribute("aFrameAccent", new THREE.BufferAttribute(cloud.frameAccent, 1));
      points(geometry, bustUniforms, portraitVertexShader, portraitFragmentShader).renderOrder = 3;
      hitMask = new PortraitHitMask(cloud);
      glintMin = cloud.glintMin;
      glintMax = cloud.glintMax;
      const lightGeometry = new THREE.BufferGeometry();
      lightGeometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3));
      cursorLight = points(lightGeometry, lightUniforms, lightVertexShader, lightFragmentShader);
      cursorLight.renderOrder = 4;
      cursorLight.position.copy(smoothLight);

      const dustPositions = new Float32Array(900 * 3);
      const dustRandom = new Float32Array(900);
      for (let i = 0; i < 900; i++) {
        dustPositions.set([Math.random() * 18 - 9, Math.random() * 12 - 6, Math.random() * 8 - 6], i * 3);
        dustRandom[i] = Math.random();
      }
      const dustGeometry = new THREE.BufferGeometry();
      dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
      dustGeometry.setAttribute("aRand", new THREE.BufferAttribute(dustRandom, 1));
      points(dustGeometry, dustUniforms, dustVertexShader, dustFragmentShader).renderOrder = 4;
      host.dataset.pointCount = String(PORTRAIT_COUNT);
      current.current.onProgress(1);
      const begin = () => { loaded = true; wake(); };
      if (current.current.reducedMotion) begin();
      else holdTimer = window.setTimeout(begin, 380);
    };

    const buildCloud = (mesh: PortraitMesh) => new Promise<PortraitCloud>((resolve, reject) => {
      worker = new Worker(new URL("../lib/portrait/portrait.worker.ts", import.meta.url), { type: "module" });
      const cancelled = () => reject(new DOMException("Aborted", "AbortError"));
      abort.signal.addEventListener("abort", cancelled, { once: true });
      worker.onmessage = (event: MessageEvent<PortraitWorkerResult>) => {
        abort.signal.removeEventListener("abort", cancelled);
        worker?.terminate();
        worker = undefined;
        if (event.data.type === "error") reject(new Error(event.data.message));
        else resolve(event.data.cloud);
      };
      worker.onerror = (event: ErrorEvent) => {
        event.preventDefault();
        abort.signal.removeEventListener("abort", cancelled);
        reject(new Error("Portrait sampling failed"));
      };
      const buffers: Transferable[] = [mesh.positions.buffer, mesh.normals.buffer];
      if (mesh.indices) buffers.push(mesh.indices.buffer);
      worker.postMessage(mesh, buffers);
    });

    const load = async () => {
      host.dataset.renderState = "loading";
      current.current.onProgress(0);
      const response = await fetch(MODEL_URL, { signal: abort.signal });
      if (!response.ok) throw new Error(`Portrait download failed: ${response.status}`);
      const reader = response.body?.getReader();
      const length = Number(response.headers.get("content-length")) || 0;
      let buffer: ArrayBuffer;
      if (reader) {
        const chunks: Uint8Array[] = [];
        let bytes = 0;
        try {
          while (true) {
            const next = await reader.read();
            if (next.done) break;
            chunks.push(next.value);
            bytes += next.value.byteLength;
            current.current.onProgress(length ? Math.min(.99, bytes / length) : Math.min(.95, bytes / 1_500_000));
          }
        } finally { reader.releaseLock(); }
        const joined = new Uint8Array(bytes);
        let offset = 0;
        for (const chunk of chunks) { joined.set(chunk, offset); offset += chunk.byteLength; }
        buffer = joined.buffer;
      } else {
        buffer = await response.arrayBuffer();
        current.current.onProgress(.99);
      }
      if (disposed || abort.signal.aborted) return;
      const modelDirectory = new URL(".", new URL(MODEL_URL, window.location.href)).href;
      const gltf = await new GLTFLoader().parseAsync(buffer, modelDirectory);
      let geometry: THREE.BufferGeometry | undefined;
      let mesh: PortraitMesh;
      try {
        geometry = preparePortraitGeometry(gltf.scene);
        if (!disposed) {
          bustOccluder = createBustOccluder(geometry, bustUniforms.uHead, bustUniforms.uAssemble);
          geometries.push(bustOccluder.geometry);
          materials.push(bustOccluder.material);
          layers.add(bustOccluder);
          host.dataset.occluderVertices = String(bustOccluder.geometry.getAttribute("position").count);
        }
        const sourcePosition = geometry.getAttribute("position");
        const sourceNormal = geometry.getAttribute("normal");
        // The prepared geometry owns tightly packed buffers: transfer them to the
        // Worker; the silhouette owns only its position and index buffers.
        const positions = sourcePosition.array as Float32Array;
        const normals = sourceNormal.array as Float32Array;
        const indices = geometry.index ? geometry.index.array as Uint32Array | Uint16Array : null;
        mesh = { positions, normals, indices };
        host.dataset.sourceMeshCount = String(geometry.userData.sourceMeshCount);
        host.dataset.modelHeight = String(geometry.boundingBox!.max.y - geometry.boundingBox!.min.y);
      } finally {
        geometry?.dispose();
        gltf.scene.traverse(object => {
          if (!(object instanceof THREE.Mesh)) return;
          object.geometry.dispose();
          const sourceMaterials = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of sourceMaterials) {
            for (const value of Object.values(material)) {
              if (!(value instanceof THREE.Texture)) continue;
              value.dispose();
              // Textures are not used by the point cloud. Release decoded GLB
              // bitmaps as soon as the source mesh has been copied.
              if (typeof ImageBitmap !== "undefined" && value.image instanceof ImageBitmap) value.image.close();
            }
            material.dispose();
          }
        });
      }
      if (disposed || abort.signal.aborted) return;
      const cloud = await buildCloud(mesh);
      if (!disposed && !abort.signal.aborted) installCloud(cloud);
    };
    void load().catch(error => { if (error?.name !== "AbortError") fail(); });

    return () => {
      disposed = true;
      abort.abort();
      worker?.terminate();
      window.clearTimeout(holdTimer);
      window.clearTimeout(touchTimer);
      stop();
      wakeRef.current = () => {};
      observer.disconnect();
      resizeObserver.disconnect();
      parent.removeEventListener("pointermove", onPointer);
      parent.removeEventListener("pointerdown", onPointerDown);
      parent.removeEventListener("pointerup", onPointerUp);
      parent.removeEventListener("pointerleave", onLeave);
      parent.removeEventListener("pointercancel", onLeave);
      window.removeEventListener("blur", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      gallery.dispose();
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="portrait-stage" data-render-state="idle" aria-hidden="true" />;
}
