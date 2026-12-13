import * as THREE from "three";
import type { GalleryProject } from "./projectGalleryConfig";

const SILVER = "#c9d4ce";
const GREEN = "#2dff7a";
const MONO = '"Geist Mono", "SFMono-Regular", Consolas, "Microsoft YaHei", monospace';
type Context = CanvasRenderingContext2D;

function path(ctx: Context, points: number[][], color = SILVER, alpha = .65, width = 2) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
  ctx.restore();
}

function circle(ctx: Context, x: number, y: number, radius: number, alpha = .65, color = SILVER) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function point(ctx: Context, x: number, y: number, radius = 4, color = GREEN) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function panel(ctx: Context, x: number, y: number, width: number, height: number, alpha = .25) {
  ctx.save();
  ctx.strokeStyle = SILVER;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 8);
  ctx.stroke();
  ctx.restore();
}

function attention(ctx: Context) {
  ctx.save();
  ctx.strokeStyle = SILVER;
  ctx.globalAlpha = .52;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, 247);
  ctx.bezierCurveTo(335, 92, 625, 92, 740, 247);
  ctx.bezierCurveTo(625, 392, 335, 392, 220, 247);
  ctx.stroke();
  ctx.restore();
  circle(ctx, 480, 247, 85, .5);
  circle(ctx, 480, 247, 57, .22);
  circle(ctx, 480, 247, 25, .42, GREEN);
  const fixations = [[304, 230], [427, 192], [490, 249], [608, 283], [670, 227]];
  ctx.setLineDash([5, 8]);
  path(ctx, fixations, GREEN, .5, 1.4);
  ctx.setLineDash([]);
  fixations.forEach(([x, y], index) => {
    circle(ctx, x, y, 10 + index * 2, .18, GREEN);
    point(ctx, x, y, index === 2 ? 5 : 3);
  });
  path(ctx, [[480, 112], [480, 139]], SILVER, .26, 1);
  path(ctx, [[480, 355], [480, 382]], SILVER, .26, 1);
}

function automotive(ctx: Context) {
  const cx = 480, cy = 315;
  [103, 139, 167].forEach((radius, index) => {
    ctx.save();
    ctx.lineWidth = index === 1 ? 3 : 1.5;
    ctx.strokeStyle = SILVER;
    ctx.globalAlpha = index === 1 ? .7 : .18;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
  });
  for (let i = 0; i < 31; i++) {
    const angle = Math.PI * (1.1 + .8 * i / 30);
    const inner = i % 5 === 0 ? 150 : 157;
    path(ctx, [[cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner], [cx + Math.cos(angle) * 166, cy + Math.sin(angle) * 166]], SILVER, i % 5 === 0 ? .65 : .25, 1.5);
  }
  ctx.save();
  ctx.font = `54px ${MONO}`;
  ctx.fillStyle = SILVER;
  ctx.textAlign = "center";
  ctx.fillText("078", cx, 295);
  ctx.restore();
  path(ctx, [[cx, cy], [565, 217]], GREEN, .85, 3);
  point(ctx, 565, 217, 4);
  circle(ctx, cx, cy, 6, .65);
  [220, 665].forEach((x, side) => {
    for (let i = 0; i < 5; i++) {
      path(ctx, [[x, 232 + i * 25], [x + 75 - (side ? i : 4 - i) * 10, 232 + i * 25]], SILVER, .16 + i * .065, 4);
    }
  });
}

function conning(ctx: Context) {
  panel(ctx, 214, 121, 532, 260, .35);
  path(ctx, [[214, 178], [746, 178]], SILVER, .15, 1);
  path(ctx, [[365, 178], [365, 381]], SILVER, .15, 1);
  path(ctx, [[595, 178], [595, 381]], SILVER, .15, 1);
  circle(ctx, 480, 276, 72, .5);
  circle(ctx, 480, 276, 51, .16);
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    path(ctx, [[480 + Math.sin(a) * 66, 276 + Math.cos(a) * 66], [480 + Math.sin(a) * 73, 276 + Math.cos(a) * 73]], SILVER, .4, 1);
  }
  path(ctx, [[480, 226], [467, 289], [480, 280], [493, 289], [480, 226]], GREEN, .8, 2);
  point(ctx, 480, 226, 3);
  [[242, 220], [622, 220]].forEach(([x, y]) => {
    path(ctx, [[x, y], [x + 96, y]], SILVER, .42, 3);
    for (let i = 0; i < 4; i++) path(ctx, [[x, y + 32 + i * 25], [x + 75 - (i % 3) * 15, y + 32 + i * 25]], SILVER, .2, 2);
  });
  path(ctx, [[244, 151], [346, 151], [362, 143], [395, 143]], GREEN, .5, 2);
  path(ctx, [[562, 149], [718, 149]], SILVER, .2, 2);
}

function spatial(ctx: Context) {
  const a = [480, 116], b = [642, 201], c = [480, 286], d = [318, 201];
  const e = [480, 378], f = [642, 293], g = [318, 293];
  path(ctx, [a, b, c, d, a], SILVER, .68);
  path(ctx, [d, g, e, f, b], SILVER, .38);
  path(ctx, [c, e], SILVER, .65);
  ctx.setLineDash([5, 8]);
  path(ctx, [a, [480, 208], g], SILVER, .17, 1);
  path(ctx, [[480, 208], f], SILVER, .17, 1);
  ctx.setLineDash([]);
  path(ctx, [[480, 246], [480, 151]], GREEN, .75);
  path(ctx, [[480, 246], [590, 305]], SILVER, .65);
  path(ctx, [[480, 246], [370, 305]], SILVER, .65);
  point(ctx, 480, 246, 5);
  circle(ctx, 480, 246, 15, .3, GREEN);
  point(ctx, 480, 151, 3);
}

function cognitive(ctx: Context) {
  for (let i = 0; i < 3; i++) {
    const y = 167 + i * 81;
    path(ctx, [[215, y], [745, y]], SILVER, .12, 1);
    const points: number[][] = [];
    for (let x = 215; x <= 745; x += 3) {
      const t = (x - 215) / 530;
      const amplitude = Math.sin(Math.PI * t) ** 1.3;
      const wave = (Math.sin(t * Math.PI * (8 + i * 4)) + Math.sin(t * Math.PI * 21) * .22) * (19 + i * 5);
      points.push([x, y + wave * amplitude]);
    }
    path(ctx, points, i === 1 ? GREEN : SILVER, i === 1 ? .7 : .34, i === 1 ? 2 : 1.6);
    const target = points[83 + i * 14];
    point(ctx, target[0], target[1], 3, i === 1 ? GREEN : SILVER);
  }
  ctx.setLineDash([3, 7]);
  path(ctx, [[480, 117], [480, 380]], GREEN, .25, 1);
  ctx.setLineDash([]);
  circle(ctx, 480, 248, 13, .35, GREEN);
}

function appliance(ctx: Context) {
  panel(ctx, 237, 118, 486, 264, .45);
  path(ctx, [[237, 188], [723, 188]], SILVER, .22, 1);
  circle(ctx, 282, 153, 13, .5);
  circle(ctx, 680, 153, 13, .5);
  path(ctx, [[433, 151], [524, 151]], GREEN, .6, 3);
  panel(ctx, 269, 215, 209, 135, .27);
  circle(ctx, 588, 281, 56, .6);
  circle(ctx, 588, 281, 45, .19);
  path(ctx, [[588, 240], [588, 252]], GREEN, .85, 3);
  point(ctx, 588, 240, 3);
  for (let i = 0; i < 4; i++) path(ctx, [[292, 242 + i * 27], [455, 242 + i * 27]], SILVER, .16, 1);
  path(ctx, [[305, 296], [337, 296], [354, 261], [374, 316], [394, 275], [432, 275]], SILVER, .65, 2);
  point(ctx, 394, 275, 3);
}

function designSystem(ctx: Context) {
  const x = 241, y = 126;
  panel(ctx, x, y, 294, 134, .45);
  panel(ctx, x + 311, y, 168, 134, .3);
  panel(ctx, x, y + 151, 138, 98, .3);
  panel(ctx, x + 155, y + 151, 138, 98, .3);
  panel(ctx, x + 310, y + 151, 169, 98, .3);
  path(ctx, [[269, 155], [408, 155]], SILVER, .65, 4);
  path(ctx, [[269, 179], [493, 179]], SILVER, .22, 2);
  path(ctx, [[269, 195], [447, 195]], SILVER, .22, 2);
  panel(ctx, 269, 218, 87, 19, .35);
  [0, 1, 2, 3].forEach(i => circle(ctx, 580 + (i % 2) * 61, 164 + Math.floor(i / 2) * 58, 13, .32, i === 0 ? GREEN : SILVER));
  path(ctx, [[269, 329], [284, 310], [309, 338], [344, 296]], SILVER, .6, 2);
  circle(ctx, 464, 325, 24, .35);
  circle(ctx, 464, 325, 12, .55, GREEN);
  [0, 1, 2, 3].forEach(i => path(ctx, [[578 + i * 29, 347], [578 + i * 29, 327 - (i % 3) * 16]], i === 2 ? GREEN : SILVER, .5, 8));
}

function silicolife(ctx: Context) {
  circle(ctx, 515, 237, 130, .18);
  path(ctx, [[312, 386], [343, 353], [428, 322], [432, 291], [399, 253], [379, 186], [403, 136],
    [462, 110], [521, 119], [561, 161], [568, 209], [541, 270], [556, 310], [650, 343], [690, 386]]);
  path(ctx, [[382, 186], [455, 159], [515, 154], [489, 223], [433, 291]], SILVER, .4);
  path(ctx, [[390, 216], [448, 199]], GREEN, .94, 5);
  circle(ctx, 533, 196, 24, .85, GREEN);
  circle(ctx, 533, 196, 34, .36);
  path(ctx, [[557, 196], [615, 152], [719, 152]], SILVER, .5);
  point(ctx, 719, 152);
  [6, 17, 32, 12, 42, 24, 7, 14, 5].forEach((h, i) => {
    const x = 225 + 14 * i;
    path(ctx, [[x, 227 - h], [x, 227 + h]], GREEN, .6, 3);
  });
}

const DIAGRAMS = [attention, automotive, silicolife, conning, spatial, cognitive, appliance, designSystem];

/** Self-contained artwork: no requests, external assets or persistent animation. */
export function createPlaceholderTexture(project: GalleryProject, index: number, language: "zh" | "en" = "en"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 560;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Project artwork requires a 2D canvas context.");

  const background = ctx.createLinearGradient(0, 0, 960, 560);
  background.addColorStop(0, "#0b0e0c");
  background.addColorStop(1, "#121714");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 960, 560);

  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(201,212,206,0.045)";
  ctx.beginPath();
  for (let x = 0; x <= 960; x += 40) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, 560); }
  for (let y = 0; y <= 560; y += 40) { ctx.moveTo(0, y + .5); ctx.lineTo(960, y + .5); }
  ctx.stroke();
  const light = ctx.createRadialGradient(480, 247, 12, 480, 247, 295);
  light.addColorStop(0, "rgba(201,212,206,0.035)");
  light.addColorStop(1, "rgba(201,212,206,0)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 960, 440);

  [[30, 30], [930, 30], [30, 530], [930, 530]].forEach(([x, y]) => {
    path(ctx, [[x - 6, y], [x + 6, y]], SILVER, .22, 1);
    path(ctx, [[x, y - 6], [x, y + 6]], SILVER, .22, 1);
  });
  ctx.font = `13px ${MONO}`;
  ctx.fillStyle = "rgba(201,212,206,0.48)";
  ctx.fillText(language === "zh" ? project.categoryZh : project.category, 53, 60);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(201,212,206,0.3)";
  ctx.fillText(language === "zh" ? "概念预览" : "PREVIEW", 908, 60);
  ctx.textAlign = "left";

  DIAGRAMS[((index % DIAGRAMS.length) + DIAGRAMS.length) % DIAGRAMS.length](ctx);

  path(ctx, [[53, 429], [908, 429]], SILVER, .14, 1);
  ctx.fillStyle = SILVER;
  ctx.font = `26px ${MONO}`;
  const label = `${project.code} // ${language === "zh" ? project.titleZh : project.title}`;
  ctx.fillText(label, 53, 479, 800);
  ctx.fillStyle = "rgba(201,212,206,0.32)";
  ctx.font = `11px ${MONO}`;
  ctx.fillText(language === "zh" ? "HAYDEN / 研究与设计" : "HAYDEN / RESEARCH & DESIGN", 53, 507);
  point(ctx, 901, 476, 3);
  const texture = new THREE.CanvasTexture(canvas);
  texture.name = `project-placeholder:${project.id}:${language}`;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
