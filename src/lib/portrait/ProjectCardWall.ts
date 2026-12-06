import * as THREE from "three";
import { CAROUSEL_CONFIG, PROJECTS, type GalleryProject } from "./projectGalleryConfig";
import { createPlaceholderTexture } from "./createPlaceholderTexture";
import { galleryFragmentShader, galleryVertexShader } from "./galleryShaders";

type Language = "zh" | "en";
type CardUniforms = {
  uMap: THREE.IUniform<THREE.Texture>;
  uLight: THREE.IUniform<THREE.Vector3>;
  uBorder: THREE.IUniform<THREE.Color>;
  uGreen: THREE.IUniform<THREE.Color>;
  uImageAspect: THREE.IUniform<number>;
  uCardAspect: THREE.IUniform<number>;
  uHover: THREE.IUniform<number>;
  uOpacity: THREE.IUniform<number>;
  uTextExclusions: THREE.IUniform<THREE.Vector4[]>;
};
type Card = {
  project: GalleryProject;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  uniforms: CardUniforms;
  hasImage: boolean;
  angle: number;
  index: number;
};
export type GalleryHit = { project: GalleryProject; point: THREE.Vector3; distance: number };

const smoothstep = (low: number, high: number, value: number) => {
  const t = THREE.MathUtils.clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
};

/** A lightweight backdrop: its timing is driven by the portrait's existing animation loop. */
export class ProjectCardWall {
  readonly group = new THREE.Group();
  private readonly cards: Card[] = [];
  private readonly textures = new Set<THREE.Texture>();
  private readonly geometry: THREE.PlaneGeometry;
  private readonly anisotropy: number;
  private disposed = false;
  private language: Language;
  private hoveredId: string | null = null;
  private phase = 0;
  private speed = 1;
  private size = 1;
  private yOffset: number = CAROUSEL_CONFIG.yOffset;
  private assemble = 0;
  private readonly textExclusions = [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)];
  private readonly onInvalidate: () => void;

  constructor(renderer: THREE.WebGLRenderer, light: THREE.Vector3, language: Language, onInvalidate: () => void) {
    this.language = language;
    this.onInvalidate = onInvalidate;
    this.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.group.name = "project-card-wall";
    // PortraitScene puts every transparent layer in this same group-order bucket.
    this.group.renderOrder = 1;
    this.geometry = new THREE.PlaneGeometry(CAROUSEL_CONFIG.cardWidth, CAROUSEL_CONFIG.cardHeight, 24, 1);
    const position = this.geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const angle = position.getX(i) / CAROUSEL_CONFIG.radius;
      position.setXYZ(i, CAROUSEL_CONFIG.radius * Math.sin(angle), position.getY(i), CAROUSEL_CONFIG.radius * (1 - Math.cos(angle)));
    }
    position.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingBox();
    this.geometry.computeBoundingSphere();

    PROJECTS.forEach((project, index) => {
      const texture = this.prepareTexture(createPlaceholderTexture(project, index, language));
      const uniforms: CardUniforms = {
        uMap: { value: texture }, uLight: { value: light },
        uBorder: { value: new THREE.Color("#dce2df") }, uGreen: { value: new THREE.Color("#2dff7a") },
        uImageAspect: { value: 960 / 560 },
        uCardAspect: { value: CAROUSEL_CONFIG.cardWidth / CAROUSEL_CONFIG.cardHeight },
        uHover: { value: 0 }, uOpacity: { value: 0 },
        uTextExclusions: { value: this.textExclusions },
      };
      const material = new THREE.ShaderMaterial({
        uniforms, vertexShader: galleryVertexShader, fragmentShader: galleryFragmentShader,
        transparent: true, depthTest: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      });
      material.forceSinglePass = true;
      const mesh = new THREE.Mesh(this.geometry, material);
      mesh.name = `gallery-card-${project.id}`;
      mesh.renderOrder = 1;
      mesh.userData.projectId = project.id;
      mesh.userData.project = project;
      const card: Card = { project, mesh, uniforms, index, angle: 0, hasImage: false };
      this.cards.push(card);
      this.group.add(mesh);
      if (project.image) this.loadImage(card, project.image);
    });
    this.layout();
  }

  private prepareTexture<T extends THREE.Texture>(texture: T): T {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.anisotropy;
    this.textures.add(texture);
    return texture;
  }

  private releaseTexture(texture: THREE.Texture) {
    if (this.textures.delete(texture)) texture.dispose();
  }

  private loadImage(card: Card, url: string) {
    // The Canvas card remains displayed while its replacement downloads, and on any image error.
    let pending: THREE.Texture;
    try {
      pending = new THREE.TextureLoader().load(url, texture => {
        if (this.disposed) { texture.dispose(); return; }
        this.prepareTexture(texture);
        const image = texture.image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
        const width = image.naturalWidth || image.width || 960;
        const height = image.naturalHeight || image.height || 560;
        this.releaseTexture(card.uniforms.uMap.value);
        card.uniforms.uMap.value = texture;
        card.uniforms.uImageAspect.value = width / height;
        card.hasImage = true;
        this.onInvalidate();
      }, undefined, () => {
        if (pending) this.releaseTexture(pending);
        if (!this.disposed) this.onInvalidate();
      });
      this.prepareTexture(pending);
    } catch {
      // Malformed or unsupported image URLs have the same safe fallback as a failed request.
    }
  }

  resize(aspect: number) {
    if (this.disposed) return;
    const narrow = aspect < 0.85;
    this.size = narrow ? THREE.MathUtils.clamp(aspect / 0.85, 0.62, 0.82) : 1;
    this.yOffset = CAROUSEL_CONFIG.yOffset + (narrow ? 0.16 : 0);
    this.layout();
  }

  setLanguage(language: Language) {
    if (this.disposed || language === this.language) return;
    this.language = language;
    for (const card of this.cards) {
      if (card.hasImage) continue;
      const previous = card.uniforms.uMap.value;
      card.uniforms.uMap.value = this.prepareTexture(createPlaceholderTexture(card.project, card.index, language));
      this.releaseTexture(previous);
    }
    this.onInvalidate();
  }

  setHovered(id: string | null) {
    this.hoveredId = id;
  }

  /** NDC center and half extents, measured from the existing DOM labels by the scene. */
  setTextExclusions(regions: THREE.Vector4[]) {
    for (let i = 0; i < this.textExclusions.length; i++) {
      if (regions[i]) this.textExclusions[i].copy(regions[i]);
      else this.textExclusions[i].set(0, 0, 0, 0);
    }
  }

  private textOpacity(x: number, y: number) {
    let opacity = 1;
    for (const region of this.textExclusions) {
      if (region.z <= 0 || region.w <= 0) continue;
      const radius = Math.min(0.025, Math.min(region.z, region.w) * 0.4);
      const qx = Math.abs(x - region.x) - region.z + radius;
      const qy = Math.abs(y - region.y) - region.w + radius;
      const distance = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
      opacity *= 0.02 + 0.98 * smoothstep(-0.03, 0.045, distance);
    }
    return opacity;
  }

  update(dt: number, assemble: number, frozen: boolean) {
    if (this.disposed) return;
    this.assemble = assemble;
    const ease = frozen ? 1 : 1 - Math.exp(-Math.max(0, dt) * 5);
    this.speed += ((this.hoveredId ? 0.08 : 1) - this.speed) * ease;
    if (!frozen && assemble >= 0.65) this.phase = (this.phase + Math.max(0, dt) * CAROUSEL_CONFIG.scrollSpeed * this.speed) % CAROUSEL_CONFIG.arcSpan;
    for (const card of this.cards) {
      card.uniforms.uHover.value += ((card.project.id === this.hoveredId ? 1 : 0) - card.uniforms.uHover.value) * ease;
    }
    this.layout();
  }

  private layout() {
    const { radius, zPivot, arcSpan } = CAROUSEL_CONFIG;
    const spacing = arcSpan / this.cards.length;
    const entrance = smoothstep(0.65, 1, this.assemble);
    for (const card of this.cards) {
      const initial = (card.index - (this.cards.length - 1) / 2) * spacing;
      card.angle = THREE.MathUtils.euclideanModulo(initial + this.phase + arcSpan / 2, arcSpan) - arcSpan / 2;
      const edgeFade = smoothstep(0, 0.22, arcSpan / 2 - Math.abs(card.angle));
      card.uniforms.uOpacity.value = entrance * edgeFade;
      card.mesh.visible = card.uniforms.uOpacity.value > 0.001;
      card.mesh.position.set(radius * Math.sin(card.angle), this.yOffset, zPivot - radius * Math.cos(card.angle));
      card.mesh.rotation.y = -card.angle;
      card.mesh.scale.setScalar(this.size * (1 + card.uniforms.uHover.value * 0.04));
      card.mesh.userData.edgeFade = edgeFade;
      card.mesh.userData.hover = card.uniforms.uHover.value;
    }
  }

  pick(raycaster: THREE.Raycaster): GalleryHit | null {
    if (this.disposed || this.assemble < 0.8) return null;
    this.group.updateWorldMatrix(true, true);
    for (const hit of raycaster.intersectObjects(this.group.children, false)) {
      const card = this.cards.find(item => item.mesh === hit.object);
      if (!card || !card.mesh.visible || card.uniforms.uOpacity.value < 0.15 || !hit.uv) continue;
      if (raycaster.camera) {
        const ndc = hit.point.clone().project(raycaster.camera);
        if (card.uniforms.uOpacity.value * this.textOpacity(ndc.x, ndc.y) < 0.15) continue;
      }
      const aspect = card.uniforms.uCardAspect.value;
      const x = Math.abs((hit.uv.x - 0.5) * aspect) - (aspect * 0.5 - 0.014) + 0.032;
      const y = Math.abs(hit.uv.y - 0.5) - (0.5 - 0.014) + 0.032;
      const distanceToEdge = Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0) - 0.032;
      if (distanceToEdge > 0) continue;
      return { project: card.project, point: hit.point.clone(), distance: hit.distance };
    }
    return null;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.geometry.dispose();
    for (const card of this.cards) card.mesh.material.dispose();
    for (const texture of this.textures) texture.dispose();
    this.textures.clear();
    this.group.clear();
    this.group.removeFromParent();
  }
}
