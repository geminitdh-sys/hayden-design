import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type Props = { mode: "scanpath" | "field"; paused: boolean };

export default function AttentionScene({ mode, paused }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const settings = useRef({ mode, paused });
  const wake = useRef<() => void>(() => {});
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => { settings.current = { mode, paused }; wake.current(); }, [mode, paused]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" }); }
    catch { setUnavailable(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.setClearColor(0x080c0d, 0);
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.1, 100);
    camera.position.z = 15;
    const eye = new THREE.Group();
    scene.add(eye);
    let seed = 43;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const count = window.matchMedia("(max-width: 959px)").matches ? 6500 : 15000;
    const positions = new Float32Array(count * 3), colors = new Float32Array(count * 3);
    const seeds = new Float32Array(count), sizes = new Float32Array(count);
    const color = new THREE.Color();

    // An almond-shaped surface and radial iris share one point cloud.
    for (let i = 0; i < count; i++) {
      let x: number, y: number, z: number;
      if (i < count * 0.68) {
        const ray = Math.floor(random() * 420) / 420 * Math.PI * 2;
        const r = 0.43 + random() * 1.17;
        const angle = ray + Math.sin(r * 9 + ray * 5) * 0.014;
        x = Math.cos(angle) * r; y = Math.sin(angle) * r;
        z = 0.5 + Math.sqrt(Math.max(0, 2.7 - r * r)) * 0.38 + random() * 0.08;
        color.setHSL(0.46 + random() * 0.09, 0.25 + random() * 0.4, 0.38 + random() * 0.4);
      } else {
        const u = random() * 2 - 1;
        const edge = Math.pow(Math.sin((u + 1) / 2 * Math.PI), 0.85) * 1.8;
        x = u * 3.8; y = edge * (random() > 0.5 ? 1 : -1) * (0.78 + random() * 0.23);
        z = -0.15 + Math.sin((u + 1) / 2 * Math.PI) * 0.45 + random() * 0.2;
        color.setHSL(0.49, 0.22, 0.3 + random() * 0.35);
      }
      positions.set([x, y, z], i * 3); colors.set([color.r, color.g, color.b], i * 3);
      seeds[i] = random(); sizes[i] = 0.7 + random() * 1.5;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      uniforms: { uTime: { value: 0 }, uField: { value: 0 }, uPixelRatio: { value: renderer.getPixelRatio() } },
      vertexShader: `
        attribute float aSeed;
        attribute float aSize;
        uniform float uTime;
        uniform float uField;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.z += sin(p.x * 2.0 + uTime * 0.6 + aSeed * 6.28) * 0.10;
          p.xy *= 1.0 + 0.012 * sin(uTime * 0.7 + aSeed * 3.0);
          p.y += uField * sin(p.x * 1.7 + uTime * 0.45 + aSeed * 6.28) * 0.45;
          float warm = smoothstep(0.92, 0.99, sin(aSeed * 40.0 + uTime * 0.45));
          vColor = mix(color, vec3(1.0, 0.36, 0.18), warm * (0.25 + uField * 0.75));
          float pulse = sin(aSeed * 10.0 + uTime * 0.25);
          vAlpha = 0.45 + 0.5 * pulse * pulse;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * uPixelRatio * (1.0 + uField * warm * 1.1);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(vColor, (1.0 - smoothstep(0.05, 0.5, d)) * vAlpha);
        }
      `,
    });
    eye.add(new THREE.Points(geometry, material));
    const lineMaterials: THREE.Material[] = [], lineGeometries: THREE.BufferGeometry[] = [];
    const addLine = (points: THREE.Vector3[], hex: number, opacity: number, parent = eye) => {
      const g = new THREE.BufferGeometry().setFromPoints(points);
      const m = new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity });
      lineGeometries.push(g); lineMaterials.push(m);
      const line = new THREE.Line(g, m); parent.add(line); return line;
    };
    for (const side of [-1, 1]) {
      for (let layer = 0; layer < 3; layer++) {
        addLine(Array.from({ length: 161 }, (_, j) => new THREE.Vector3((j / 80 - 1) * (3.8 + layer * 0.11), side * Math.pow(Math.sin(j / 160 * Math.PI), 0.85) * (1.8 + layer * 0.11), 0)), 0x8bdcd1, layer === 0 ? 0.38 : 0.09);
      }
    }
    const iris = new THREE.Group(); eye.add(iris);
    for (const r of [0.42, 0.49, 1.58, 1.68, 2.12]) {
      addLine(Array.from({ length: 161 }, (_, i) => new THREE.Vector3(Math.cos(i / 160 * Math.PI * 2) * r, Math.sin(i / 160 * Math.PI * 2) * r, 0.8)), 0xa2e6dc, r > 2 ? 0.09 : 0.3, iris);
    }
    for (let i = 0; i < 72; i++) {
      const a = i / 72 * Math.PI * 2;
      addLine([new THREE.Vector3(Math.cos(a) * 1.76, Math.sin(a) * 1.76, 0.8), new THREE.Vector3(Math.cos(a) * (i % 6 ? 1.8 : 1.88), Math.sin(a) * (i % 6 ? 1.8 : 1.88), 0.8)], 0x8bdcd1, 0.24, iris);
    }
    const scan = new THREE.Group(); eye.add(scan);
    const targets = [[-2.9, 0.05], [-1.8, 0.62], [-0.4, -0.35], [0.6, 0.65], [2.5, -0.12]];
    addLine(targets.map(([x, y]) => new THREE.Vector3(x, y, 1.4)), 0xef8763, 0.38, scan);
    const rings = targets.map(([x, y], i) => {
      const ring = addLine(Array.from({ length: 65 }, (_, j) => new THREE.Vector3(Math.cos(j / 64 * Math.PI * 2) * (0.09 + i * 0.025), Math.sin(j / 64 * Math.PI * 2) * (0.09 + i * 0.025), 0)), 0xff906c, 0.75, scan);
      ring.position.set(x, y, 1.4); return ring;
    });
    const pointer = new THREE.Vector2(), smoothPointer = new THREE.Vector2();
    let visible = true, disposed = false, contextLost = false, time = 0, last = 0, raf = 0;
    const resize = () => {
      const bounds = element.getBoundingClientRect();
      const { width, height } = bounds;
      if (!width || !height) return;
      const aspect = width / height, narrow = width < 960;
      camera.left = -5 * aspect; camera.right = 5 * aspect;
      camera.updateProjectionMatrix(); renderer.setSize(width, height);
      if (narrow) {
        // Fit the eye between copy and controls, including translated text.
        const copy = element.parentElement?.querySelector(".attention-hero-copy")?.getBoundingClientRect();
        const controls = element.parentElement?.querySelector(".hero-controls")?.getBoundingClientRect();
        const top = (copy ? copy.bottom - bounds.top : height * 0.55) + 16;
        const bottom = (controls ? controls.top - bounds.top : height * 0.85) - 22;
        eye.position.set(0, 5 - (top + bottom) / 2 / height * 10, 0);
        eye.scale.setScalar(Math.min(aspect * 1.13, Math.max(60, bottom - top) / (height * 0.44), 0.78));
      } else {
        eye.position.set(5 * aspect * 0.37, 0.3, 0);
        eye.scale.setScalar(Math.min(1.15, aspect * 0.66));
      }
      wake.current();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(element);
    element.parentElement?.querySelectorAll(".attention-hero-copy, .hero-controls").forEach(node => resizeObserver.observe(node));
    resize();
    const onPointer = (event: PointerEvent) => {
      const bounds = element.getBoundingClientRect();
      pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, -((event.clientY - bounds.top) / bounds.height * 2 - 1));
    };
    const onLeave = () => pointer.set(0, 0);
    const parent = element.parentElement!;
    parent.addEventListener("pointermove", onPointer, { passive: true });
    parent.addEventListener("pointerleave", onLeave);
    const render = (stamp: number) => {
      if (disposed || contextLost || !visible || document.hidden) { raf = 0; return; }
      const delta = Math.min((stamp - last) / 1000, 0.05); last = stamp;
      const { paused: frozen, mode: activeMode } = settings.current;
      if (!frozen) {
        time += delta; smoothPointer.lerp(pointer, 0.035);
        eye.rotation.y = smoothPointer.x * 0.14 + Math.sin(time * 0.15) * 0.06;
        eye.rotation.x = -smoothPointer.y * 0.1 + Math.sin(time * 0.19) * 0.025;
        iris.position.set(smoothPointer.x * 0.12, smoothPointer.y * 0.1, 0);
        rings.forEach((ring, i) => ring.scale.setScalar(1 + 0.25 * Math.max(0, Math.sin(time * 1.5 - i * 1.2))));
      }
      material.uniforms.uTime.value = time;
      const field = activeMode === "field" ? 1 : 0;
      material.uniforms.uField.value += (field - material.uniforms.uField.value) * (frozen ? 1 : 0.04);
      scan.visible = activeMode === "scanpath";
      renderer.render(scene, camera);
      raf = frozen ? 0 : requestAnimationFrame(render);
    };
    const resume = () => { if (!raf && !contextLost && !disposed && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(render); } };
    wake.current = resume;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; resume(); });
    observer.observe(element); document.addEventListener("visibilitychange", resume); resume();
    const onLost = (event: Event) => { event.preventDefault(); contextLost = true; cancelAnimationFrame(raf); raf = 0; setUnavailable(true); };
    renderer.domElement.addEventListener("webglcontextlost", onLost);
    return () => {
      disposed = true; cancelAnimationFrame(raf); observer.disconnect(); resizeObserver.disconnect();
      wake.current = () => {};
      parent.removeEventListener("pointermove", onPointer); parent.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", resume);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      geometry.dispose(); material.dispose(); lineGeometries.forEach(g => g.dispose()); lineMaterials.forEach(m => m.dispose());
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className={`attention-scene ${unavailable ? "scene-unavailable" : ""}`} aria-hidden="true">{unavailable && <div className="eye-fallback"><div /><span /></div>}</div>;
}
