import * as THREE from "three";
import { SHELVES, type CatalogItem, type Language } from "./data";
import { createCatalogCanvas, createLabelCanvas } from "./artwork";
import { assetUrl } from "../lib/assetUrl";
import { ART_HEIGHT, INNER_RADIUS, RADIUS, WALL_HEIGHT, itemPlacement, type WallSide } from "./corridorMath";
import { EXIT_ANGLE, WORK_ARC_SCALE } from "./sanctuaryPath";
import { SanctuaryRoom } from "./SanctuaryRoom";

export type ScreenRect = { left: number; top: number; width: number; height: number };
export type Exhibit = {
  item: CatalogItem;
  angle: number;
  side: WallSide;
  width: number;
  height: number;
  group: THREE.Group;
  art: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  /** Opposed FrontSide faces share one readable texture, never a mirrored back face. */
  label: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  labelReverse: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  sign: THREE.Group;
  signBody: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>;
  lightStrip: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>;
  accent: THREE.Color;
  frame: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>;
  outline: THREE.LineSegments<THREE.EdgesGeometry, THREE.LineBasicMaterial>;
  innerEdge: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  hasImage: boolean;
  highlight: number;
};

function canvas(width: number, height: number) {
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  const context = surface.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  return { surface, context };
}

export class CorridorWorld {
  readonly group = new THREE.Group();
  readonly exhibits: Exhibit[] = [];
  private readonly textures = new Set<THREE.Texture>();
  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly materials = new Set<THREE.Material>();
  private readonly rayTargets: THREE.Object3D[] = [];
  private readonly innerEdgeBase = new THREE.Color("#DCD6CA");
  private shadowMap: THREE.Texture;
  private washMap: THREE.Texture;
  private readonly maxAnisotropy: number;
  private disposed = false;
  private sanctuary?: SanctuaryRoom;
  private language: Language;

  constructor(renderer: THREE.WebGLRenderer, language: Language, private readonly invalidate: () => void, private readonly runway = false) {
    this.language = language;
    this.maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    this.group.name = "human-factors-ring-gallery";
    this.buildRoom();
    if (runway) { this.sanctuary = new SanctuaryRoom(); this.group.add(this.sanctuary); }
    this.buildSurfaceTextures();
    SHELVES.forEach((shelf, shelfIndex) => {
      shelf.items.forEach((item, index) => this.addExhibit(item, shelf.width, shelf.height, shelfIndex, index));
    });
    this.group.updateMatrixWorld(true);
  }

  private ownGeometry<T extends THREE.BufferGeometry>(value: T): T { this.geometries.add(value); return value; }
  private ownMaterial<T extends THREE.Material>(value: T): T { this.materials.add(value); return value; }
  private texture(image: HTMLCanvasElement) {
    return this.ownTexture(new THREE.CanvasTexture(image));
  }
  private ownTexture<T extends THREE.Texture>(value: T): T {
    value.colorSpace = THREE.SRGBColorSpace;
    value.anisotropy = this.maxAnisotropy;
    this.textures.add(value);
    return value;
  }
  private releaseTexture(texture: THREE.Texture) {
    if (this.textures.delete(texture)) texture.dispose();
  }

  private buildRoom() {
    const wallTexture = (stops: [number, string][]) => {
      const wall = canvas(4, 512);
      const gradient = wall.context.createLinearGradient(0, 0, 0, 512);
      stops.forEach(([at, color]) => gradient.addColorStop(at, color));
      wall.context.fillStyle = gradient;
      wall.context.fillRect(0, 0, 4, 512);
      return this.texture(wall.surface);
    };
    const outerMap = wallTexture([[0, "#E6DFD3"], [.25, "#EFEAE0"], [.78, "#EBE4D8"], [1, "#DDD5C6"]]);
    const innerMap = wallTexture([[0, "#E9E2D6"], [.3, "#F2EDE4"], [.8, "#EDE6DA"], [1, "#DFD7C8"]]);
    const startAngle = .82;
    const arc = this.runway ? startAngle - EXIT_ANGLE : Math.PI * 2;
    const wallStart = this.runway ? Math.PI/2 - startAngle : 0;
    const floorStart = this.runway ? -startAngle : 0;
    const outer = new THREE.Mesh(this.ownGeometry(new THREE.CylinderGeometry(RADIUS, RADIUS, WALL_HEIGHT, 160, 1, true, wallStart, arc)), this.ownMaterial(new THREE.MeshBasicMaterial({ map: outerMap, side: THREE.BackSide })));
    const inner = new THREE.Mesh(this.ownGeometry(new THREE.CylinderGeometry(INNER_RADIUS, INNER_RADIUS, WALL_HEIGHT, 120, 1, true, wallStart, arc)), this.ownMaterial(new THREE.MeshBasicMaterial({ map: innerMap, side: THREE.FrontSide })));
    outer.position.y = inner.position.y = WALL_HEIGHT / 2;
    this.group.add(outer, inner);
    this.rayTargets.push(outer, inner);

    const floor = canvas(1024, 1024);
    const radius = 512;
    const floorGradient = floor.context.createRadialGradient(radius, radius, radius * INNER_RADIUS / RADIUS, radius, radius, radius);
    floorGradient.addColorStop(0, "#F7F6F2");
    floorGradient.addColorStop(.5, "#F2F0EA");
    floorGradient.addColorStop(1, "#EAE7DF");
    floor.context.fillStyle = floorGradient;
    floor.context.fillRect(0, 0, 1024, 1024);
    const floorMesh = new THREE.Mesh(this.ownGeometry(new THREE.CircleGeometry(RADIUS, 160, floorStart, arc)), this.ownMaterial(new THREE.MeshBasicMaterial({ map: this.texture(floor.surface) })));
    floorMesh.rotation.x = -Math.PI / 2;
    const ceiling = new THREE.Mesh(this.ownGeometry(new THREE.CircleGeometry(RADIUS, 160, floorStart, arc)), this.ownMaterial(new THREE.MeshBasicMaterial({ color: "#FAF9F6", side: THREE.BackSide })));
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.y = WALL_HEIGHT;
    this.group.add(floorMesh, ceiling);
  }

  private buildSurfaceTextures() {
    const shadow = canvas(256, 256);
    shadow.context.filter = "blur(13px)";
    shadow.context.fillStyle = "#26221c";
    shadow.context.fillRect(22, 22, 212, 212);
    this.shadowMap = this.texture(shadow.surface);

    const wash = canvas(256, 512);
    const vertical = wash.context.createLinearGradient(0, 0, 0, 512);
    vertical.addColorStop(0, "rgba(255,253,248,0)");
    vertical.addColorStop(.16, "rgba(255,253,248,.45)");
    vertical.addColorStop(.36, "rgba(255,253,248,.22)");
    vertical.addColorStop(.68, "rgba(255,253,248,.06)");
    vertical.addColorStop(1, "rgba(255,253,248,0)");
    wash.context.fillStyle = vertical;
    wash.context.fillRect(0, 0, 256, 512);
    wash.context.globalCompositeOperation = "destination-in";
    const horizontal = wash.context.createLinearGradient(0, 0, 256, 0);
    horizontal.addColorStop(0, "rgba(255,255,255,0)");
    horizontal.addColorStop(.16, "rgba(255,255,255,1)");
    horizontal.addColorStop(.84, "rgba(255,255,255,1)");
    horizontal.addColorStop(1, "rgba(255,255,255,0)");
    wash.context.fillStyle = horizontal;
    wash.context.fillRect(0, 0, 256, 512);
    this.washMap = this.texture(wash.surface);
  }

  /** Surface decals follow the wall and stay visible around the larger flat frames. */
  private wallDecalGeometry(width: number, height: number, radius: number, side: WallSide) {
    const geometry = new THREE.PlaneGeometry(width, height, 24, 1);
    const position = geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const bend = radius - Math.sqrt(Math.max(0, radius * radius - x * x));
      position.setZ(i, side === "outer" ? bend : -bend);
    }
    geometry.computeVertexNormals();
    return this.ownGeometry(geometry);
  }

  private addExhibit(item: CatalogItem, width: number, height: number, shelfIndex: number, index: number) {
    const placement = itemPlacement(shelfIndex, index);
    const { side } = placement;
    const angle = placement.angle * (this.runway ? WORK_ARC_SCALE : 1);
    const radius = side === "outer" ? RADIUS - .06 : INNER_RADIUS + .04;
    const group = new THREE.Group();
    group.name = `exhibit-${item.id}`;
    group.position.set(radius * Math.cos(angle), ART_HEIGHT, radius * Math.sin(angle));
    group.rotation.y = side === "outer" ? -Math.PI / 2 - angle : Math.PI / 2 - angle;
    const accent = new THREE.Color(SHELVES[shelfIndex].accent);
    const washRadius = radius + (side === "outer" ? -.008 : .008);
    const wash = new THREE.Mesh(this.wallDecalGeometry(width * 1.14, height + 1.65, washRadius, side), this.ownMaterial(new THREE.MeshBasicMaterial({ map: this.washMap, transparent: true, opacity: 1, depthWrite: false, blending: THREE.NormalBlending })));
    wash.name = `wall-wash-${item.id}`;
    wash.position.set(0, .55, .008);
    const shadowRadius = radius + (side === "outer" ? -.006 : .006);
    const shadow = new THREE.Mesh(this.wallDecalGeometry(width * 1.27, height * 1.31, shadowRadius, side), this.ownMaterial(new THREE.MeshBasicMaterial({ map: this.shadowMap, transparent: true, opacity: .18, depthWrite: false, blending: THREE.NormalBlending })));
    shadow.name = `frame-shadow-${item.id}`;
    shadow.position.set(.08, -.10, .006);
    const frameGeometry = this.ownGeometry(new THREE.BoxGeometry(width + .055, height + .055, .055));
    const frame = new THREE.Mesh(frameGeometry, this.ownMaterial(new THREE.MeshBasicMaterial({ color: "#1E2220" })));
    // The solid frame also covers numerical misses exactly on the art's shared
    // triangle edge, and makes its narrow physical border a useful click target.
    frame.userData.itemId = item.id;
    frame.position.set(0, 0, .038);
    const outline = new THREE.LineSegments(this.ownGeometry(new THREE.EdgesGeometry(frameGeometry)), this.ownMaterial(new THREE.LineBasicMaterial({ color: "#1E2220", transparent: true, opacity: .65 })));
    outline.position.copy(frame.position);
    const innerEdge = new THREE.LineLoop(this.ownGeometry(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-width / 2 - .006, -height / 2 - .006, 0),
      new THREE.Vector3(width / 2 + .006, -height / 2 - .006, 0),
      new THREE.Vector3(width / 2 + .006, height / 2 + .006, 0),
      new THREE.Vector3(-width / 2 - .006, height / 2 + .006, 0),
    ])), this.ownMaterial(new THREE.LineBasicMaterial({ color: this.innerEdgeBase, transparent: true, opacity: .70 })));
    innerEdge.position.z = .070;
    const art = new THREE.Mesh(this.ownGeometry(new THREE.PlaneGeometry(width, height)), this.ownMaterial(new THREE.MeshBasicMaterial({ map: this.texture(createCatalogCanvas(item, this.language)) })));
    art.position.set(0, 0, .068);
    art.userData.itemId = item.id;
    const labelCanvas = createLabelCanvas(item, this.language);
    const sign = new THREE.Group();
    sign.name = `side-sign-${item.id}`;
    // The inner wall faces the opposite direction. Its local right edge is the
    // far edge when approaching along the corridor, keeping the sign clear of
    // the artwork instead of projecting across its near-side silhouette.
    const signSide = side === "inner" ? 1 : -1;
    sign.position.set(signSide * (width / 2 + .18), height / 2 - .52, 0);
    const signGeometry = this.ownGeometry(new THREE.BoxGeometry(.026, .96, .72));
    const signBody = new THREE.Mesh(signGeometry, this.ownMaterial(new THREE.MeshBasicMaterial({ color: "#FAF9F6", transparent: false, opacity: 1, depthWrite: true })));
    signBody.position.z = .40;
    const signEdge = new THREE.LineSegments(this.ownGeometry(new THREE.EdgesGeometry(signGeometry)), this.ownMaterial(new THREE.LineBasicMaterial({ color: "#DCD6CA" })));
    signEdge.position.copy(signBody.position);
    const labelGeometry = this.ownGeometry(new THREE.PlaneGeometry(.72, .96));
    const labelMaterial = this.ownMaterial(new THREE.MeshBasicMaterial({ map: this.texture(labelCanvas), transparent: true, depthWrite: false, side: THREE.FrontSide }));
    const label = new THREE.Mesh(labelGeometry, labelMaterial);
    label.position.set(.015, 0, .40);
    label.rotation.y = Math.PI / 2;
    const labelReverse = new THREE.Mesh(labelGeometry, labelMaterial);
    labelReverse.position.set(-.015, 0, .40);
    labelReverse.rotation.y = -Math.PI / 2;
    const lightStrip = new THREE.Mesh(this.ownGeometry(new THREE.BoxGeometry(.012, .96, .012)), this.ownMaterial(new THREE.MeshBasicMaterial({ color: accent, transparent: false, opacity: 1, depthWrite: true, blending: THREE.NormalBlending })));
    lightStrip.position.z = .76;
    for (const surface of [label, labelReverse, signBody, lightStrip]) surface.userData.itemId = item.id;
    const signShadowGeometry = this.ownGeometry(new THREE.PlaneGeometry(.78, .18));
    const signShadowMaterial = this.ownMaterial(new THREE.MeshBasicMaterial({ map: this.shadowMap, transparent: true, opacity: .10, depthWrite: false, side: THREE.FrontSide, blending: THREE.NormalBlending }));
    for (const direction of [-1, 1]) {
      const footShadow = new THREE.Mesh(signShadowGeometry, signShadowMaterial);
      footShadow.position.set(direction * .011, -.49, .40);
      footShadow.rotation.y = direction * Math.PI / 2;
      sign.add(footShadow);
    }
    sign.add(signBody, signEdge, label, labelReverse, lightStrip);
    group.add(wash, shadow, frame, outline, innerEdge, art, sign);
    this.group.add(group);
    const exhibit: Exhibit = { item, angle, side, width, height, group, art, label, labelReverse, sign, signBody, lightStrip, accent, frame, outline, innerEdge, shadow, hasImage: false, highlight: 0 };
    this.exhibits.push(exhibit);
    this.rayTargets.push(art, frame, label, labelReverse, signBody, lightStrip);
    if (item.cover) this.loadImage(exhibit, item.cover);
  }

  private loadImage(exhibit: Exhibit, url: string) {
    let pending: THREE.Texture | undefined;
    try {
      pending = new THREE.TextureLoader().load(assetUrl(url), texture => {
        if (this.disposed) { texture.dispose(); return; }
        this.ownTexture(texture);
        const image = texture.image as HTMLImageElement;
        const imageAspect = (image.naturalWidth || image.width) / (image.naturalHeight || image.height);
        const cardAspect = exhibit.width / exhibit.height;
        if (imageAspect > cardAspect) {
          texture.repeat.x = cardAspect / imageAspect;
          texture.offset.x = (1 - texture.repeat.x) / 2;
        } else {
          texture.repeat.y = imageAspect / cardAspect;
          texture.offset.y = (1 - texture.repeat.y) / 2;
        }
        this.releaseTexture(exhibit.art.material.map!);
        exhibit.art.material.map = texture;
        exhibit.art.material.needsUpdate = true;
        exhibit.hasImage = true;
        this.invalidate();
      }, undefined, () => { if (pending) this.releaseTexture(pending); });
      this.ownTexture(pending);
    } catch { /* The generated artwork is always a usable fallback. */ }
  }

  setLanguage(language: Language, force = false) {
    if (this.disposed || (!force && language === this.language)) return;
    this.language = language;
    for (const exhibit of this.exhibits) {
      if (!exhibit.hasImage) {
        this.releaseTexture(exhibit.art.material.map!);
        exhibit.art.material.map = this.texture(createCatalogCanvas(exhibit.item, language));
      }
      // Both sign faces share a FrontSide material; replacing its map updates each
      // face once and releases the previous label texture exactly once.
      this.releaseTexture(exhibit.label.material.map!);
      exhibit.label.material.map = this.texture(createLabelCanvas(exhibit.item, language));
    }
    this.invalidate();
  }

  find(id: string) { return this.exhibits.find(exhibit => exhibit.item.id === id); }

  pick(raycaster: THREE.Raycaster): Exhibit | undefined {
    this.group.updateWorldMatrix(true, true);
    const hit = raycaster.intersectObjects(this.rayTargets, false)[0];
    // Include the actual cylindrical walls so hidden cards cannot be clicked through the inner pillar.
    return hit?.object.userData.itemId ? this.find(hit.object.userData.itemId) : undefined;
  }

  updateHighlights(hovered: string | null, focused: string | null, dt: number, reduced: boolean) {
    let moving = false;
    const ease = reduced ? 1 : 1 - Math.exp(-Math.max(0, dt) * 8);
    for (const exhibit of this.exhibits) {
      const target = exhibit.item.id === hovered || exhibit.item.id === focused ? 1 : 0;
      exhibit.highlight += (target - exhibit.highlight) * ease;
      if (Math.abs(target - exhibit.highlight) < .002) exhibit.highlight = target;
      else moving = true;
      exhibit.innerEdge.material.color.lerpColors(this.innerEdgeBase, exhibit.accent, exhibit.highlight);
      exhibit.innerEdge.material.opacity = .70 + exhibit.highlight * .30;
      exhibit.shadow.material.opacity = .18 + exhibit.highlight * .06;
      const lift = exhibit.highlight * .04;
      exhibit.art.position.z = .068 + lift;
      exhibit.frame.position.z = .038 + lift;
      exhibit.outline.position.z = .038 + lift;
      exhibit.innerEdge.position.z = .070 + lift;
    }
    return moving;
  }

  projectRect(id: string, camera: THREE.Camera, viewport: DOMRect): ScreenRect | null {
    const exhibit = this.find(id);
    if (!exhibit) return null;
    exhibit.art.updateWorldMatrix(true, false);
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => new THREE.Vector3(x * exhibit.width / 2, y * exhibit.height / 2, 0).applyMatrix4(exhibit.art.matrixWorld).project(camera));
    if (corners.some(point => point.z > 1 || point.z < -1)) return null;
    const left = Math.min(...corners.map(point => viewport.left + (point.x + 1) * viewport.width / 2));
    const right = Math.max(...corners.map(point => viewport.left + (point.x + 1) * viewport.width / 2));
    const top = Math.min(...corners.map(point => viewport.top + (1 - point.y) * viewport.height / 2));
    const bottom = Math.max(...corners.map(point => viewport.top + (1 - point.y) * viewport.height / 2));
    return { left, top, width: right - left, height: bottom - top };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.geometries.forEach(geometry => geometry.dispose());
    this.materials.forEach(material => material.dispose());
    this.textures.forEach(texture => texture.dispose());
    this.textures.clear();
    this.sanctuary?.dispose();
    this.group.clear();
    this.group.removeFromParent();
  }
}
