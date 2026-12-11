import * as THREE from "three";
import { EXIT_ANGLE, ROOM, WALK_RADIUS, worldXZ } from "./sanctuaryPath";
import { INNER_RADIUS, RADIUS } from "./corridorMath";

function paintedSurface(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  paint(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
export class SanctuaryRoom extends THREE.Group {
  constructor() {
    super();
    const origin = worldXZ(0, 0);
    this.position.set(origin.x, 0, origin.z);
    this.rotation.y = -EXIT_ANGLE;
    const plaster = (top: string, middle: string, bottom: string) => paintedSurface(4,256, ctx => {
      const shade = ctx.createLinearGradient(0,0,0,256);
      shade.addColorStop(0,top); shade.addColorStop(.68,middle); shade.addColorStop(1,bottom);
      ctx.fillStyle = shade; ctx.fillRect(0,0,4,256);
    });
    const material = (color: string, map?: THREE.Texture) => new THREE.MeshBasicMaterial({color,map:map ?? null, fog:false});
    const front = material("white",plaster("#edeae3","#f4f1ea","#d6cfc1"));
    const left = material("white",plaster("#d7d0c3","#e5dfd4","#c9c1b2"));
    const right = material("white",plaster("#e4ded3","#f1ede4","#d9d2c6"));
    const ceiling = material("#faf9f5"), reveal = material("#cbc5b8");
    const box = (x: number, y: number, s: number, w: number, h: number, d: number, mat: THREE.Material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
      mesh.position.set(x,y,-s); this.add(mesh);
    };
    const {width:w,height:h,depth:d,entrance:e,centerY} = ROOM;
    const inner = INNER_RADIUS-WALK_RADIUS, outer = RADIUS-WALK_RADIUS;
    box((inner+outer)/2,-.06,e/2,outer-inner,.12,e,material("#f2efe8"));
    box(inner-.06,3.1,e/2,.12,6.2,e,left);
    box(outer+.06,3.1,e/2,.12,6.2,e,right);
    box((inner+outer)/2,6.26,e/2,outer-inner,.12,e,ceiling);
    for (let i=0; i<6; i++) {
      const s = .5+i*1.65;
      box(inner+.075,3.02,s,.15,6.04,.18,front);
      box(outer-.075,3.02,s,.15,6.04,.18,front);
      box((inner+outer)/2,6.02,s,outer-inner,.20,.18,front);
    }
    // Two returns frame the actual opening, so there is a wall corner on each side.
    box((-w/2+inner)/2,h/2,e,inner+w/2,h,.14,left);
    box((w/2+outer)/2,h/2,e,w/2-outer,h,.14,right);
    box((inner+outer)/2,(h+6.2)/2,e,outer-inner,h-6.2,.14,front);
    box(0,h/2,d+.08,w,h,.16,front);
    box(-w/2-.08,h/2,(e+d)/2,.16,h,d-e,left);
    box(w/2+.08,h/2,(e+d)/2,.16,h,d-e,right);
    box(0,h+.08,(e+d)/2,w,.16,d-e,ceiling);
    const floor = paintedSurface(1024,768,ctx => {
      const g = ctx.createLinearGradient(0,0,680,650);
      g.addColorStop(0,"#ddd7ca"); g.addColorStop(.4,"#f2efe8"); g.addColorStop(1,"#e8e4db");
      ctx.fillStyle = g; ctx.fillRect(0,0,1024,768);
      ctx.save(); ctx.transform(1,-.35,.52,1,0,0); ctx.filter="blur(10px)";
      const light = ctx.createLinearGradient(0,0,640,0);
      light.addColorStop(0,"rgba(255,254,246,.88)"); light.addColorStop(.66,"rgba(255,254,246,.68)"); light.addColorStop(1,"rgba(255,254,246,0)");
      ctx.fillStyle=light;
      for (let i=0;i<3;i++) ctx.fillRect(-240,180+i*58,900,48);
      ctx.restore();
    });
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(w,d-e),material("white",floor));
    floorMesh.rotation.x=-Math.PI/2; floorMesh.position.set(0,0,-(d+e)/2); this.add(floorMesh);
    box(0,.045,d-.01,w,.09,.035,reveal);
    box(0,centerY-.035,d-.035,ROOM.backingWidth+.07,ROOM.backingHeight+.075,.058,material("#bbb6ac"));
    box(0,centerY,d-.072,ROOM.backingWidth,ROOM.backingHeight,.118,material("#202321"));
  }
  dispose() {
    const materials = new Set<THREE.MeshBasicMaterial>();
    this.traverse(object => {
      if (object instanceof THREE.Mesh) { object.geometry.dispose(); materials.add(object.material); }
    });
    materials.forEach(m => { m.map?.dispose(); m.dispose(); });
    this.removeFromParent();
  }
}

