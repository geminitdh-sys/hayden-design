import { BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute } from "three";
import { assetUrl } from "../assetUrl";
import { FIRST_DRAW, HEADER, PACKED_BYTES, readHeader, STRIDE } from "./packedPortrait";
import { PORTRAIT_COUNT } from "./types";

export function portraitBudget(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const device = navigator as Navigator & {deviceMemory?: number; userAgentData?: {mobile: boolean}};
  const mobile = device.userAgentData?.mobile || /Android|iPhone|iPad|Mobile/i.test(device.userAgent)
    || (device.maxTouchPoints > 1 && /Mac/.test(device.platform));
  if (mobile) return 16_000;
  const cores = device.hardwareConcurrency || 4;
  if (cores < 8 || (device.deviceMemory ?? 8) <= 4) return 35_000;
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : "";
  if (/Intel.*(?:UHD|HD Graphics|Iris)|SwiftShader|llvmpipe|Vega \d+ Graphics/i.test(gpu)) return 35_000;
  return cores >= 12 ? PORTRAIT_COUNT : 48_000;
}

// Both typed views reference the same downloaded bytes. WebGL reads bounded
// integer attributes directly; positions and shading are unpacked in the shader.
export function packedGeometry(buffer: ArrayBuffer, target: number) {
  const words = new InterleavedBuffer(new Int16Array(buffer, HEADER, target * STRIDE / 2), STRIDE / 2);
  const bytes = new InterleavedBuffer(new Uint8Array(buffer, HEADER, target * STRIDE), STRIDE);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new InterleavedBufferAttribute(words, 3, 0, true));
  geometry.setAttribute("aSeed", new InterleavedBufferAttribute(words, 1, 7));
  geometry.setAttribute("normal", new InterleavedBufferAttribute(bytes, 3, 6, true));
  geometry.setAttribute("aPart", new InterleavedBufferAttribute(bytes, 1, 9));
  geometry.setAttribute("aShade", new InterleavedBufferAttribute(bytes, 2, 10, true));
  geometry.setAttribute("aFrameAccent", new InterleavedBufferAttribute(bytes, 1, 12, true));
  geometry.setDrawRange(0, FIRST_DRAW);
  return {geometry, update(start: number, end: number) {
    for (const attr of [bytes, words]) {
      attr.addUpdateRange(start * attr.stride, (end - start) * attr.stride);
      attr.needsUpdate = true;
    }
  }};
}

export async function streamPortrait(signal: AbortSignal, target: number,
  onData: (bytes: ArrayBuffer, available: number) => void, progress: (fraction: number) => void) {
  // StrictMode immediately disposes its first mount. Let the surviving
  // scene claim the HTML preload instead of consuming it in the discarded mount.
  await Promise.resolve();
  if (signal.aborted) return;
  const response = await fetch(assetUrl("hero-particles.bin"), {signal, credentials: "same-origin"});
  if (!response.ok) throw new Error("Particle download failed");
  const bytes = new Uint8Array(HEADER + target * STRIDE);
  let offset = 0;
  let announced = 0;
  function consume(chunk: Uint8Array) {
    if (offset + chunk.length > PACKED_BYTES) throw new Error("Oversized particle file");
    const kept = chunk.subarray(0, bytes.length - offset);
    bytes.set(kept, offset);
    const needsHeader = offset < HEADER;
    offset += kept.length;
    if (needsHeader && offset >= HEADER) readHeader(bytes.buffer);
    const available = Math.min(target, Math.floor((offset - HEADER) / STRIDE));
    progress(offset / bytes.length);
    if (available >= FIRST_DRAW && available > announced) {
      onData(bytes.buffer, available);
      announced = available;
    }
  }
  if (response.body) {
    const reader = response.body.getReader();
    try {
      while (announced < target) {
        const {value, done} = await reader.read();
        if (done) break;
        consume(value);
      }
      if (target < PORTRAIT_COUNT) await reader.cancel();
    } finally { reader.releaseLock(); }
  } else consume(new Uint8Array(await response.arrayBuffer()));
  if (announced !== target) throw new Error("Truncated portrait");
}
