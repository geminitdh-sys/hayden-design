import { Vector3, type PerspectiveCamera } from "three";
import { INNER_RADIUS, RADIUS } from "./corridorMath";
import { ROOM, WALK_RADIUS, WORK_END, roomPoint, worldXZ } from "./sanctuaryPath";
const point = (x: number, y: number, s: number) => {
  const world = worldXZ(x,s);
  return new Vector3(world.x,y,world.z);
};

/** Beyond the threshold the lens is perpendicular to the flat wall. Project its
 * real corners with the WebGL camera, then lay out native HTML in CSS pixels. */
export class RunwayWalls {
  private layer = document.createElement("div");
  private width = 1;
  private height = 1;
  private designWidth = 1;
  private corners = [0,1,2].map(i => {
    const x = (i-1)*ROOM.spacing;
    return [point(x-ROOM.boardWidth/2,ROOM.centerY+ROOM.boardHeight/2,ROOM.boardDepth),
      point(x+ROOM.boardWidth/2,ROOM.centerY-ROOM.boardHeight/2,ROOM.boardDepth)];
  });
  private door = [point(INNER_RADIUS-WALK_RADIUS+.15,5.92,ROOM.entrance),
    point(RADIUS-WALK_RADIUS-.15,0,ROOM.entrance)];
  private vector = new Vector3();
  constructor(host: HTMLElement, private elements: HTMLElement[]) {
    this.layer.className = "runway-projection";
    this.layer.hidden = true;
    this.layer.append(...elements); host.append(this.layer);
  }
  resize(width: number, height: number, focusFov: number) {
    this.width = width; this.height = height;
    const pixelsPerMetre = height/(2*ROOM.readingDistance*Math.tan(focusFov*Math.PI/360));
    this.designWidth = Math.max(530,Math.round(ROOM.boardWidth*pixelsPerMetre));
    for (const el of this.elements) {
      el.style.width = this.designWidth+"px";
      el.style.height = (this.designWidth*ROOM.boardHeight/ROOM.boardWidth)+"px";
    }
  }
  private screen(corner: Vector3, camera: PerspectiveCamera) {
    const v = this.vector.copy(corner).project(camera);
    return [(v.x+1)*this.width/2,(1-v.y)*this.height/2];
  }
  render(p: number, camera: PerspectiveCamera, settled: boolean) {
    this.layer.hidden = p < WORK_END;
    if (this.layer.hidden) return;
    this.layer.style.opacity = String(Math.min(1,(p-WORK_END)/.009));
    const [x,,s] = roomPoint(p);
    const clipping = s < ROOM.entrance-.06;
    let clipLeft=0, clipRight=this.width;
    if (clipping) {
      const [l,t] = this.screen(this.door[0],camera), [r,b] = this.screen(this.door[1],camera);
      clipLeft = Math.max(l,0); clipRight = Math.min(r,this.width);
      this.layer.style.clipPath = `inset(${Math.max(t,0)}px ${this.width-clipRight}px ${Math.max(this.height-b,0)}px ${clipLeft}px)`;
    } else this.layer.style.clipPath = "";
    this.elements.forEach((el,i) => {
      let [left,top] = this.screen(this.corners[i][0],camera);
      const [right,bottom] = this.screen(this.corners[i][1],camera);
      const scale = (right-left)/this.designWidth;
      // At the reading station use pixel-aligned text whenever its backing is 1:1.
      if (settled && Math.abs(1-scale)<.001) { left=Math.round(left); top=Math.round(top); }
      el.style.transform = `translate(${left}px,${top}px) scale(${scale})`;
      const distance = Math.hypot(x-(i-1)*ROOM.spacing, ROOM.boardDepth-ROOM.readingDistance-s);
      const reveal = Math.min(1,Math.max(0,(3-distance)/1.8));
      el.style.setProperty("--detail",String(reveal));
      const reading = reveal >= .97;
      const visible = right>clipLeft && left<clipRight && bottom>0 && top<this.height;
      el.inert = !visible;
      // An adjacent frame may extend beyond the screen. Keep its title
      // entirely inside the visible slice as its neighbour comes into focus.
      const exposedLeft = Math.max(0,clipLeft-left)/scale;
      const exposedRight = Math.max(0,right-clipRight)/scale;
      const exposed = Math.max(0,this.designWidth-exposedLeft-exposedRight);
      el.style.setProperty("--cover-left",exposedLeft+"px");
      el.style.setProperty("--cover-right",exposedRight+"px");
      el.style.setProperty("--cover-width",exposed+"px");
      el.style.setProperty("--cover-ink",String(Math.min(1,Math.max(0,(exposed/this.designWidth-.14)/.15))));
      const face = el.querySelector<HTMLElement>(".runway-wall-face");
      const cover = el.querySelector<HTMLButtonElement>(".runway-wall-cover");
      if (face && face.inert === reading) face.inert = !reading;
      if (cover) cover.hidden = reading;
      el.dataset.reading = String(reading);
    });
  }
  dispose() { this.layer.remove(); }
}

