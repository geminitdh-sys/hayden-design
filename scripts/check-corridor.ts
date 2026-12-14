import assert from "node:assert/strict";
import * as THREE from "three";
import { ITEMS, SHELVES, casePath, getItem } from "../src/catalog/data";
import { CorridorWorld } from "../src/catalog/CorridorWorld";
import { chapterAt, closestStop, nextStop, runwayPose, stops, dampProgress, workProgress, WINGS } from "../src/catalog/runwayMath";
import { EXIT_ANGLE, PANORAMA, ROOM, TRACK_LENGTH, WORK_END, roomPoint, sanctuaryFov } from "../src/catalog/sanctuaryPath";
import {
  INNER_RADIUS, INNER_SLOTS, OUTER_SLOTS, RADIUS, SHELF_ARC, TAU, WALK_STEP, cameraNearPlane, dampAngle, focusPose, galleryFov,
  interpolatePose, itemPlacement, nearestAngle, nextWalkAngle, shelfAtAngle,
  shelfStart, walkOffset, walkPose, type Pose,
} from "../src/catalog/corridorMath";

const close = (a: number, b: number, tolerance = 1e-6) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);
assert.equal(stops.length, ITEMS.length + WINGS.length);
assert.deepEqual([0, workProgress(1,0), workProgress(2,0), ...WINGS.map(w => w.center)].map(chapterAt),
  ["uiux", "product", "video", "capabilities", "about", "contact"]);
// Crossing a shelf label must use the same camera framing as the rest of the walk.
for (const [index] of SHELVES.entries()) {
  const boundary = workProgress(index, 0);
  for (const offset of [-.03, -.01, 0, .01, .03]) {
    const pose = runwayPose(Math.max(0, boundary + offset));
    assert.deepEqual(pose, walkPose(pose.th, false), "A shelf boundary must not steer the camera toward a work");
  }
}
for (let i = 1; i < stops.length; i++) {
  assert.equal(nextStop(stops[i - 1].progress, 1), stops[i].progress);
  assert.equal(nextStop(stops[i].progress, -1), stops[i - 1].progress);
}
for (const [index,wall] of WINGS.entries()) {
  assert.equal(closestStop(wall.center).id, wall.id);
  const pose = runwayPose(wall.center);
  const [x,,s] = roomPoint(wall.center);
  close(x,(index-1)*ROOM.spacing);
  close(ROOM.boardDepth-s,ROOM.readingDistance);
  close(pose.th+pose.yaw, EXIT_ANGLE);
  close(pose.pitch, 0);
}
const position = (p: number) => {
  const {th,r,y} = runwayPose(p);
  return new THREE.Vector3(r*Math.cos(th),y,r*Math.sin(th));
};
for (let n=1; n<=4000; n++) {
  close(position(n/4000).distanceTo(position((n-1)/4000)), TRACK_LENGTH/4000, .00018);
}
for (const join of [WORK_END,PANORAMA,WINGS[0].center,WINGS[1].center]) {
  const incoming = position(join).sub(position(join-.00001)).normalize();
  const outgoing = position(join+.00001).sub(position(join)).normalize();
  assert.ok(incoming.dot(outgoing)>.9999,"An architectural joint must preserve camera direction");
}
for (const hz of [30,60,120,144]) {
  let value=0;
  for(let i=0;i<hz;i++) value=dampProgress(value,1,1/hz);
  close(value,1-Math.exp(-9));
}
for (const aspect of [.5,.85,1,1.6,2.4,3.5]) {
  const height=2*ROOM.readingDistance*Math.tan(sanctuaryFov(aspect,56)*Math.PI/360);
  assert.ok(ROOM.boardWidth/(height*aspect)<=.64 && ROOM.boardHeight/height<=.68);
}
const expectedOrder = [
  "silicolife", "conning-display", "pawmind", "haier", "porsche", "soma",
  "ctc-device", "mobility-console", "aeris", "lumina",
  "bioflow-system", "pawmind-film", "ambient-cooling",
];
assert.deepEqual(ITEMS.map(item => item.id), expectedOrder);
assert.deepEqual(stops.slice(0, ITEMS.length).map(stop => stop.id), expectedOrder);
for (const retired of ["tactile-dial", "attention-in-motion", "signal-studies"]) {
  assert.equal(getItem(retired), undefined);
}
const silicolife = getItem("silicolife");
assert.equal(silicolife?.code, "01.01");
assert.equal(silicolife.cover, "/silicolife/cover.webp");
assert.equal(casePath(silicolife, "zh"), "/projects/silicolife/");
assert.equal(casePath(silicolife, "en"), "/projects/silicolife/?lang=en");
const conning = getItem("conning-display");
assert.equal(conning?.code, "01.02");
assert.equal(conning.cover, "/catalog/conning-display.webp");
assert.equal(conning.exhibitHref, "/projects/conning-display/studio/");
assert.equal(casePath(conning, "zh"), "/projects/conning-display");
assert.equal(casePath(conning, "en"), "/projects/conning-display");
const kitchen = SHELVES.find(shelf => shelf.id === "uiux")?.items.find(item => item.id === "haier");
assert.equal(kitchen?.caseHref, "/projects/haier");
assert.ok(kitchen.cover);
const cockpit = SHELVES.find(shelf => shelf.id === "product")?.items.find(item => item.id === "mobility-console");
assert.equal(cockpit?.code, "02.02");
assert.equal(cockpit.caseHref, "/projects/su7");
assert.equal(casePath(cockpit, "en"), "/projects/su7?lang=en");
assert.ok(cockpit.cover);
const porsche = getItem("porsche");
assert.equal(porsche?.code, "01.05");
assert.equal(SHELVES[0].items[4], porsche);
assert.equal(itemPlacement(0, 4).side, "inner");
assert.equal(porsche.cover, "/porsche/cover.webp");
assert.equal(porsche.videoUrl, "/porsche/finishes.mp4");
assert.equal(casePath(porsche, "zh"), "/projects/porsche/");
assert.equal(casePath(porsche, "en"), "/projects/porsche/?lang=en");
assert.equal(getItem("attention-atlas"), porsche);
const soma = getItem("soma");
assert.equal(soma?.code, "01.06");
assert.equal(soma.shelf, "uiux");
assert.equal(soma.cover, "/soma/cover.webp");
assert.equal(soma.videoUrl, "/soma/tour.mp4");
assert.ok(soma.exhibitLink);
assert.equal(casePath(soma, "zh"), "/projects/soma/");
assert.equal(casePath(soma, "en"), "/projects/soma/?lang=en");
assert.equal(getItem("field-notes"), soma);
const aeris = getItem("aeris");
assert.equal(aeris?.code, "02.03");
assert.equal(aeris.shelf, "product");
assert.equal(aeris.cover, "/aeris/cover.webp");
assert.ok(aeris.exhibitLink);
assert.equal(casePath(aeris, "zh"), "/projects/aeris/");
assert.equal(casePath(aeris, "en"), "/projects/aeris/?lang=en");
assert.equal(getItem("modular-sensor"), aeris);
const lumina = getItem("lumina");
assert.equal(lumina?.code, "02.04");
assert.equal(lumina.shelf, "product");
assert.equal(lumina.cover, "/lumina/cover.webp");
assert.equal(casePath(lumina, "zh"), "/projects/lumina/");
assert.equal(casePath(lumina, "en"), "/projects/lumina/?lang=en");
assert.equal(getItem("desktop-light"), lumina);
assert.equal(OUTER_SLOTS, 15);
assert.equal(INNER_SLOTS, 10);
for (const [index, shelf] of SHELVES.entries()) {
  assert.equal(shelf.items.length, [6, 4, 3][index]);
  shelf.items.forEach((item, i) => {
    assert.equal(item.shelf, shelf.id);
    assert.equal(chapterAt(workProgress(index, i)), shelf.id, item.id + " should be in its own gallery");
    assert.equal(item.code, `0${shelf.index}.0${i + 1}`);
  });
  const positions = shelf.items.map((_, itemIndex) => itemPlacement(index, itemIndex));
  assert.equal(positions.filter(item => item.side === "outer").length, [3, 2, 2][index]);
  assert.equal(positions.filter(item => item.side === "inner").length, [3, 2, 1][index]);
  close(positions[0].angle, -index * SHELF_ARC - Math.PI / 15);
  for (const placement of positions) {
    const slots = placement.side === "outer" ? OUTER_SLOTS : INNER_SLOTS;
    const slot = -placement.angle / TAU * slots - .5;
    close(slot, Math.round(slot));
  }
  for (const placement of positions) {
    assert.ok(-placement.angle >= index * SHELF_ARC - 1e-8);
    assert.ok(-placement.angle < (index + 1) * SHELF_ARC);
  }
  for (const portrait of [false, true]) {
    const offset = walkOffset(portrait);
    assert.equal(shelfAtAngle(shelfStart(shelf.id, offset), offset), shelf.id);
    assert.equal(shelfAtAngle(shelfStart(shelf.id, offset) - 5 * TAU, offset), shelf.id);
    close(nextWalkAngle(offset, offset, 1), offset - WALK_STEP);
    close(nextWalkAngle(offset, offset, -1), offset + WALK_STEP);
  }
}
close(dampAngle(0, 1, .36), 1 - Math.exp(-1));
close(dampAngle(dampAngle(0, 1, .18), 1, .18), dampAngle(0, 1, .36));
close(dampAngle(0, 1, 0), 0);
assert.ok(Math.abs(nearestAngle(-TAU + .1, -.1) - -.1) < .21);
for (let angle = -20; angle < 20; angle += .13) assert.ok(Math.abs(nearestAngle(2.9, angle) - angle) <= Math.PI);
const start = walkPose(.14, false);
const end = focusPose(-.6, "outer", false);
assert.deepEqual(interpolatePose(start, end, 0), start);
for (const key of ["th", "r", "yaw", "y", "pitch"] as const) close(interpolatePose(start, end, 1)[key], end[key]);
const half = interpolatePose(start, end, .5);
close((half.th - start.th) / (end.th - start.th), .9375);
close((half.yaw - start.yaw) / (end.yaw - start.yaw), .75);
for (const portrait of [false, true]) {
  for (const side of ["outer", "inner"] as const) {
    const pose = focusPose(0, side, portrait);
    close(side === "outer" ? RADIUS - pose.r : pose.r - INNER_RADIUS, portrait ? 6 : 5.05);
    if (portrait) close(cameraNearPlane(pose.r), 1.2);
    else assert.ok(pose.r > INNER_RADIUS && pose.r < RADIUS);
  }
}
close(cameraNearPlane(walkPose(0, false).r), .05);
// The opposite wing's full depth envelope is clipped at the requested 6 m dolly.
assert.ok(cameraNearPlane(12) > Math.hypot(INNER_RADIUS + .04 + .76, 3.2 / 2 + .18 + .013) - 12);

// Canvas is only a test double here; browser checks cover artwork and actual pixels.
const noop = () => {};
const gradient = { addColorStop: noop };
const context = new Proxy({}, {
  get: (_, key) => key === "measureText" ? (text: string) => ({ width: text.length * 20 })
    : key === "createLinearGradient" || key === "createRadialGradient" ? () => gradient : noop,
  set: () => true,
});
const originalDocument = globalThis.document;
Object.defineProperty(globalThis, "document", {
  configurable: true, writable: true,
  value: { createElement: () => ({ width: 0, height: 0, getContext: () => context }) },
});
const renderer = { capabilities: { getMaxAnisotropy: () => 16 } } as THREE.WebGLRenderer;
const world = new CorridorWorld(renderer, "en", noop);
assert.equal(world.exhibits.length, ITEMS.length);
assert.equal(new Set(world.exhibits.map(exhibit => exhibit.item.id)).size, ITEMS.length);
world.group.traverse(object => {
  if (object instanceof THREE.Mesh) {
    for (const material of [object.material].flat()) assert.notEqual(material.blending, THREE.AdditiveBlending, "museum lighting uses natural blending, not colored glow");
  }
  assert.ok(!object.name.startsWith("ceiling-guide-"), "the luminous ceiling rings are removed");
});
const camera = new THREE.PerspectiveCamera(56, 1440 / 900, .05, 100);
function applyPose(pose: Pose) {
  camera.near = cameraNearPlane(pose.r);
  camera.updateProjectionMatrix();
  const ct = Math.cos(pose.th), st = Math.sin(pose.th);
  camera.position.set(pose.r * ct, pose.y, pose.r * st);
  camera.lookAt(camera.position.x + Math.cos(pose.yaw) * st + Math.sin(pose.yaw) * ct, pose.y + pose.pitch,
    camera.position.z - Math.cos(pose.yaw) * ct + Math.sin(pose.yaw) * st);
  camera.updateMatrixWorld();
}
const ray = new THREE.Raycaster();
for (const exhibit of world.exhibits) {
  assert.equal(exhibit.art.material.map?.colorSpace, THREE.SRGBColorSpace);
  assert.equal(exhibit.art.material.map?.anisotropy, 16);
  applyPose(focusPose(exhibit.angle, exhibit.side, false));
  const target = exhibit.art.getWorldPosition(new THREE.Vector3());
  ray.set(camera.position, target.clone().sub(camera.position).normalize());
  ray.near = camera.near;
  assert.equal(world.pick(ray)?.item.id, exhibit.item.id, "front-facing art must be selectable on both walls");
  const rect = world.projectRect(exhibit.item.id, camera, { left: 0, top: 0, width: 1440, height: 900 } as DOMRect);
  assert.ok(rect && rect.width > 100 && rect.height > 80);
  close(rect!.left + rect!.width / 2, 720, .01);
  assert.equal(exhibit.label.material.map, exhibit.labelReverse.material.map);
  assert.equal(exhibit.label.material.side, THREE.FrontSide);
  assert.equal(exhibit.signBody.material.transparent, false);
  assert.equal(exhibit.signBody.material.depthWrite, true);
  assert.equal(exhibit.signBody.material.opacity, 1);
  assert.equal(exhibit.signBody.material.color.getHexString(), "faf9f6");
  // Along the normal decreasing-angle walk, the sign belongs to the far edge
  // of either wall's artwork. The inner wall needs the opposite local side.
  const approach = walkPose(exhibit.angle + .45, false);
  const observer = new THREE.Vector3(approach.r * Math.cos(approach.th), approach.y, approach.r * Math.sin(approach.th));
  const signCenter = exhibit.sign.localToWorld(new THREE.Vector3(0, 0, .40));
  const oppositeEdge = exhibit.group.localToWorld(new THREE.Vector3(-exhibit.sign.position.x, exhibit.sign.position.y, .40));
  assert.ok(signCenter.distanceTo(observer) > oppositeEdge.distanceTo(observer), "wing signs sit beyond their artwork when approached, not across its near edge");
  const faceNormal = new THREE.Vector3(0, 0, 1).transformDirection(exhibit.label.matrixWorld);
  const reverseNormal = new THREE.Vector3(0, 0, 1).transformDirection(exhibit.labelReverse.matrixWorld);
  close(faceNormal.dot(reverseNormal), -1);
  // Neither readable side uses a mirrored transform or a back-face material.
  assert.ok(exhibit.label.matrixWorld.determinant() > 0 && exhibit.labelReverse.matrixWorld.determinant() > 0);
  for (const face of [exhibit.label, exhibit.labelReverse]) {
    const position = face.getWorldPosition(new THREE.Vector3());
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(face.matrixWorld);
    ray.near = .05;
    ray.set(position.clone().addScaledVector(normal, .4), normal.clone().negate());
    assert.equal(world.pick(ray)?.item.id, exhibit.item.id, "both side-wing faces must open their own case");
  }
}
for (const [width, height] of [[375, 812], [320, 900]]) {
  camera.aspect = width / height;
  camera.fov = galleryFov(camera.aspect, Math.max(...SHELVES.map(shelf => shelf.width)));
  for (const exhibit of world.exhibits) {
    applyPose(focusPose(exhibit.angle, exhibit.side, true));
    const rect = world.projectRect(exhibit.item.id, camera, { left: 0, top: 0, width, height } as DOMRect);
    assert.ok(rect && rect.left > 10 && rect.left + rect.width < width - 10, "large panels retain portrait side margins");
    assert.ok(rect!.top > 180 && rect!.top + rect!.height < height - 200, "portrait panels avoid navigation and lower controls");
    const target = exhibit.art.getWorldPosition(new THREE.Vector3());
    ray.near = camera.near;
    ray.set(camera.position, target.clone().sub(camera.position).normalize());
    assert.equal(world.pick(ray)?.item.id, exhibit.item.id, "opposite-wall signs cannot intercept portrait focus");
  }
}
for (const side of ["outer", "inner"] as const) {
  const onWall = world.exhibits.filter(exhibit => exhibit.side === side).sort((a, b) => a.angle - b.angle);
  const radius = side === "outer" ? RADIUS : INNER_RADIUS;
  for (let i = 0; i < onWall.length; i++) {
    const next = onWall[(i + 1) % onWall.length];
    const gap = Math.abs(nearestAngle(next.angle, onWall[i].angle) - onWall[i].angle) * radius;
    assert.ok(gap > (onWall[i].width + next.width) / 2 + .18 + .72 + 1, "occupied slots leave over 1 m around the enlarged panels and wings");
  }
}
camera.aspect = 1440 / 900;
camera.fov = 56;
applyPose(walkPose(0, false));
ray.set(camera.position, new THREE.Vector3(-1, 0, 0));
assert.equal(world.pick(ray), undefined, "the inner pillar blocks back-side exhibits");
const selected = world.exhibits[0];
world.updateHighlights(selected.item.id, null, 0, true);
close(selected.highlight, 1);
assert.equal(selected.innerEdge.material.color.getHexString(), SHELVES[0].accent.slice(1).toLowerCase());
const fixedSignZ = selected.sign.position.z;
for (const shelf of SHELVES) {
  const exhibit = world.exhibits.find(work => work.item.shelf === shelf.id)!;
  world.updateHighlights(null, exhibit.item.id, 0, true);
  assert.equal(exhibit.innerEdge.material.color.getHexString(), shelf.accent.slice(1).toLowerCase());
  close(exhibit.lightStrip.material.opacity, 1);
  close(exhibit.art.position.z, .108);
  close(exhibit.frame.position.z, .078);
  close(exhibit.shadow.material.opacity, .24);
  applyPose(focusPose(exhibit.angle, exhibit.side, false));
  const floatingRect = world.projectRect(exhibit.item.id, camera, {left:0, top:0, width:1440, height:900} as DOMRect);
  assert.ok(floatingRect && floatingRect.width > 100, "Flyer retains the projected floating artwork bounds");
}
world.updateHighlights(null, null, 0, true);
close(selected.highlight, 0);
close(selected.lightStrip.material.opacity, 1);
close(selected.sign.position.z, fixedSignZ);
close(selected.art.position.z, .068);
close(selected.shadow.material.opacity, .18);
const oldArt = selected.art.material.map!;
let disposedArt = 0;
oldArt.addEventListener("dispose", () => disposedArt++);
world.setLanguage("zh");
assert.equal(disposedArt, 1);
let disposedGeometry = 0;
selected.art.geometry.addEventListener("dispose", () => disposedGeometry++);
world.dispose();
world.dispose();
assert.equal(disposedGeometry, 1);
assert.equal(world.group.children.length, 0);
Object.defineProperty(globalThis, "document", { configurable: true, writable: true, value: originalDocument });
console.log("PASS: corridor slots, distinct projects, sector transitions, shortest-path glides, inertia, mobile camera fit, both-wall picking, occlusion, projected Flyers and resource cleanup.");
