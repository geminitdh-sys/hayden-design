import { getShelf, localized, type CatalogItem, type Language } from "./data";

const MONO = '"Portrait Geist Mono", "Geist Mono", "Noto Sans SC", Consolas, monospace';
const SANS = '"Portrait Geist", "Geist", "Noto Sans SC", system-ui, sans-serif';
type Context = CanvasRenderingContext2D;
type Point = readonly [number, number];
type CanvasPalette = { ink: string; accent: string };
// Each canvas owns its palette: a light product drawing cannot recolor a dark UI screen.
const palettes = new WeakMap<Context, CanvasPalette>();
const inkOf = (ctx: Context) => palettes.get(ctx)?.ink ?? "#d8e6df";
const accentOf = (ctx: Context) => palettes.get(ctx)?.accent ?? "#0D8A4B";

function line(ctx: Context, points: Point[], alpha = .5, color = inkOf(ctx), width = 1.5) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
  ctx.restore();
}

function rect(ctx: Context, x: number, y: number, w: number, h: number, alpha = .35, color = inkOf(ctx), radius = 8) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.stroke();
  ctx.restore();
}

function arc(ctx: Context, x: number, y: number, radius: number, start = 0, end = Math.PI * 2, alpha = .5, color = inkOf(ctx), width = 1.5) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, radius, start, end);
  ctx.stroke();
  ctx.restore();
}

function dot(ctx: Context, x: number, y: number, radius = 4, color = accentOf(ctx)) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function label(ctx: Context, value: string, x: number, y: number, size = 14, color = inkOf(ctx), alpha = .55, align: CanvasTextAlign = "left") {
  ctx.save();
  ctx.font = `${size}px ${MONO}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.fillText(value, x, y);
  ctx.restore();
}

function cross(ctx: Context, x: number, y: number, alpha = .45, length = 7) {
  line(ctx, [[x - length, y], [x + length, y]], alpha, inkOf(ctx), 1);
  line(ctx, [[x, y - length], [x, y + length]], alpha, inkOf(ctx), 1);
}

function dimension(ctx: Context, x: number, y: number, length: number, title: string) {
  line(ctx, [[x, y - 8], [x, y + 8]], .3);
  line(ctx, [[x + length, y - 8], [x + length, y + 8]], .3);
  line(ctx, [[x, y], [x + length, y]], .22);
  label(ctx, title, x + length / 2, y - 11, 12, inkOf(ctx), .48, "center");
}

function waveform(ctx: Context, x: number, y: number, width: number, height: number, variant: number) {
  const points: Point[] = [];
  for (let i = 0; i <= 150; i++) {
    const t = i / 150;
    const envelope = .28 + .72 * Math.sin(t * Math.PI) ** 2;
    const signal = Math.sin(t * Math.PI * (18 + variant * 3)) * .64
      + Math.sin(t * Math.PI * 49 + variant) * .26;
    points.push([x + t * width, y + envelope * signal * height]);
  }
  line(ctx, points, .54, inkOf(ctx), 1.5);
  line(ctx, [[x, y], [x + width, y]], .1);
  const playhead = x + width * (.24 + variant * .11);
  line(ctx, [[playhead, y - height - 9], [playhead, y + height + 9]], .65, accentOf(ctx), 1.2);
  dot(ctx, playhead, y - height - 9, 2.5);
}

function screen(ctx: Context, x: number, y: number, width: number, height: number) {
  rect(ctx, x, y, width, height, .45);
  line(ctx, [[x, y + 31], [x + width, y + 31]], .22);
  [0, 1, 2].forEach(i => arc(ctx, x + 17 + i * 12, y + 15, 2, 0, Math.PI * 2, .3));
  line(ctx, [[x + width - 82, y + 15], [x + width - 16, y + 15]], .24);
}

function uiDiagram(ctx: Context, id: string, language: Language) {
  const zh = language === "zh";
  if (id === "silicolife") {
    const ice = "#a5e3ff";
    const ink = inkOf(ctx);
    screen(ctx, -418, -204, 836, 408);
    // Trace the head, visor and shoulders in the reference photo's coordinates.
    ctx.save();
    ctx.translate(-288, -156);
    ctx.scale(.9, .9);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(279, 149);
    ctx.bezierCurveTo(180, 5, 378, -39, 376, 65);
    ctx.bezierCurveTo(375, 103, 292, 169, 279, 149);
    ctx.moveTo(255, 94);
    ctx.quadraticCurveTo(284, 25, 364, 27);
    ctx.quadraticCurveTo(340, 27, 330, 81);
    ctx.quadraticCurveTo(313, 140, 275, 140);
    ctx.moveTo(306, 139);
    ctx.bezierCurveTo(324, 217, 207, 157, 219, 269);
    ctx.quadraticCurveTo(238, 344, 219, 400);
    ctx.moveTo(362, 97);
    ctx.bezierCurveTo(354, 201, 473, 148, 477, 223);
    ctx.bezierCurveTo(475, 264, 500, 332, 490, 400);
    ctx.moveTo(289, 185);
    ctx.bezierCurveTo(209, 210, 236, 292, 263, 400);
    ctx.moveTo(412, 172);
    ctx.bezierCurveTo(357, 177, 372, 247, 419, 274);
    ctx.lineTo(456, 400);
    ctx.moveTo(419, 274);
    ctx.bezierCurveTo(396, 317, 309, 279, 292, 400);
    ctx.stroke();
    ctx.shadowColor = ice;
    ctx.shadowBlur = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.ellipse(363, 66, 11, 17, .15, 0, Math.PI * 2);
    ctx.strokeStyle = ice;
    ctx.lineWidth = 4;
    ctx.stroke();
    line(ctx, [[255, 93], [294, 81]], 1, ice, 4);
    line(ctx, [[284, 243], [279, 270]], 1, ice, 5);
    ctx.restore();

    label(ctx, "SL-01", -379, -105, 26, ink, .95);
    dot(ctx, -374, -77, 4, ice);
    label(ctx, zh ? "待机巡航" : "STANDBY", -359, -72, 14, ice, .9);
    label(ctx, zh ? "剩余电量" : "BATTERY", -379, 33, 13);
    label(ctx, "84%", -379, 80, 36, ink, .9);
    label(ctx, "6.2 h", -222, 80, 15, ink, .65, "right");
    for (let i = 0; i < 25; i++) {
      const x = -377 + i * 6.4;
      line(ctx, [[x, 99], [x, 114]], i < 21 ? .8 : .2, ice, 3);
    }
    line(ctx, [[56, -96], [93, -122], [188, -122]], .55, ice);
    label(ctx, zh ? "太阳穴状态环" : "TEMPLE LED", 200, -116, 15, ice, .85);
    for (const radius of [34, 57, 80]) arc(ctx, 292, 33, radius, 0, Math.PI * 2, .28);
    arc(ctx, 292, 33, 80, -Math.PI * .75, -Math.PI * .25, .85, ice, 3);
    dot(ctx, 292, 33, 5, ice);
    label(ctx, zh ? "安全边界  1.5 m" : "SAFETY  1.5 m", 292, 145, 14, ink, .72, "center");
  } else if (id === "conning-display") {
    screen(ctx, -415, -200, 830, 400);
    label(ctx, zh ? "导航状态 / 场景示意" : "NAVIGATION / SCENARIO STUDY", -388, -143, 13);
    [0, 1, 2].forEach(i => arc(ctx, -205, 14, 65 + i * 26, -Math.PI, Math.PI, .16 + i * .12));
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2;
      const r = 117;
      line(ctx, [[-205 + Math.cos(a) * r, 14 + Math.sin(a) * r], [-205 + Math.cos(a) * (r + (i % 3 ? 5 : 11)), 14 + Math.sin(a) * (r + (i % 3 ? 5 : 11))]], .4, inkOf(ctx), 1);
    }
    line(ctx, [[-205, 84], [-183, -46], [-205, -26], [-227, -46], [-205, 84]], .7, inkOf(ctx));
    dot(ctx, -205, 14, 4);
    label(ctx, "N", -205, -125, 13, accentOf(ctx), .9, "center");
    [0, 1, 2].forEach(i => {
      const y = -95 + i * 81;
      rect(ctx, -14, y, 387, 63, .23);
      label(ctx, ["HDG", "SOG", "DPT"][i], 5, y + 24, 13);
      label(ctx, ["078°", "12.4 kn", "28.6 m"][i], 351, y + 41, 27, inkOf(ctx), .84, "right");
      line(ctx, [[5, y + 43], [64 + i * 24, y + 43]], .75, i === 0 ? accentOf(ctx) : inkOf(ctx), 2);
    });
    label(ctx, zh ? "演示值 / 非实测数据" : "ILLUSTRATIVE VALUES", -387, 176, 11, inkOf(ctx), .35);
  } else if (id === "pawmind") {
    const phone = (x: number, y: number, emphasis: boolean) => {
      rect(ctx, x, y, 211, 369, emphasis ? .52 : .24, inkOf(ctx), 23);
      rect(ctx, x + 75, y + 12, 62, 9, .2, inkOf(ctx), 5);
      line(ctx, [[x + 23, y + 57], [x + 118, y + 57]], emphasis ? .55 : .25, inkOf(ctx), 4);
      rect(ctx, x + 21, y + 81, 169, 149, .2);
      arc(ctx, x + 105, y + 156, 48, 0, Math.PI * 2, .2);
      [[-27, -15], [-10, -31], [12, -31], [29, -14]].forEach(([px, py]) => arc(ctx, x + 105 + px, y + 156 + py, 8, 0, Math.PI * 2, emphasis ? .7 : .3, emphasis ? accentOf(ctx) : inkOf(ctx)));
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x + 105, y + 169, 25, 21, 0, 0, Math.PI * 2);
      ctx.strokeStyle = inkOf(ctx); ctx.globalAlpha = emphasis ? .72 : .3; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();
      [0, 1, 2].forEach(i => line(ctx, [[x + 25, y + 262 + i * 22], [x + 171 - i * 21, y + 262 + i * 22]], emphasis ? .4 : .17, inkOf(ctx), i ? 1 : 3));
      if (emphasis) dot(ctx, x + 173, y + 344, 3);
    };
    phone(-223, -194, true);
    phone(19, -161, false);
    line(ctx, [[-361, -29], [-269, -29], [-243, -3]], .3);
    label(ctx, zh ? "观察" : "OBSERVE", -365, -44, 12);
    line(ctx, [[255, 47], [294, 8], [380, 8]], .3);
    label(ctx, zh ? "理解与照护" : "INTERPRET & CARE", 275, -9, 12);
  } else if (id === "porsche") {
    // Keep the silhouette legible even before the studio image arrives.
    ctx.save();
    ctx.strokeStyle = inkOf(ctx);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-323, 64);
    ctx.lineTo(-410, 57);
    ctx.quadraticCurveTo(-424, 2, -367, -23);
    ctx.quadraticCurveTo(-300, -53, -195, -61);
    ctx.bezierCurveTo(-120, -105, -91, -141, 25, -141);
    ctx.bezierCurveTo(139, -141, 194, -83, 329, -45);
    ctx.quadraticCurveTo(405, -22, 398, 42);
    ctx.lineTo(317, 64);
    ctx.moveTo(-155, -61);
    ctx.quadraticCurveTo(-61, -137, 38, -126);
    ctx.quadraticCurveTo(136, -121, 208, -66);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    line(ctx, [[-169, 64], [163, 64]], .9, inkOf(ctx), 3);
    line(ctx, [[9, -125], [-5, -60]], .9, inkOf(ctx), 3);
    line(ctx, [[290, -55], [328, -95], [397, -95], [393, -108], [265, -108]], .9, inkOf(ctx), 3);
    [-246, 240].forEach(x => {
      arc(ctx, x, 42, 68, 0, Math.PI * 2, .83, inkOf(ctx), 3);
      arc(ctx, x, 42, 51);
      dot(ctx, x, 42, 8);
      for (let i = 0; i < 10; i++) {
        const a = Math.PI * i / 5;
        line(ctx, [[x, 42], [x + 51 * Math.cos(a), 42 + 51 * Math.sin(a)]]);
      }
    });
    ["#1674ce", "#b8babe", "#d4151c", "#d2cfc6", "#71ba35"].forEach((color, i) => dot(ctx, (i - 2) * 48, 171, 15, color));
  } else if (id === "mobility-console") {
    rect(ctx, -430, -179, 860, 358, .42, inkOf(ctx), 36);
    arc(ctx, -232, 26, 117, Math.PI * 1.05, Math.PI * 1.95, .5);
    arc(ctx, -232, 26, 105, Math.PI * 1.05, Math.PI * 1.62, .65, accentOf(ctx), 3);
    label(ctx, "64", -232, 33, 65, inkOf(ctx), .88, "center");
    label(ctx, "km/h", -232, 59, 12, inkOf(ctx), .45, "center");
    line(ctx, [[-380, 104], [-88, 104]], .2);
    line(ctx, [[-25, -137], [-25, 137]], .21);
    [0, 1, 2, 3].forEach(i => line(ctx, [[28, -86 + i * 56], [380, -86 + i * 56]], .1));
    [0, 1, 2, 3].forEach(i => line(ctx, [[81 + i * 86, -120], [81 + i * 86, 120]], .1));
    line(ctx, [[58, 96], [145, 96], [145, 7], [250, 7], [250, -71], [358, -71]], .75, accentOf(ctx), 3);
    dot(ctx, 58, 96, 5); dot(ctx, 358, -71, 4);
    label(ctx, zh ? "任务优先 / 场景示意" : "TASK FIRST / SCENARIO STUDY", -386, -140, 12);
  } else if (id === "soma") {
    // The frame remains recognizable while the lakeside cover is loading.
    screen(ctx, -418, -198, 836, 396);
    for (const side of [-1, 1]) {
      const x = (v: number) => side * v;
      line(ctx, [[x(404), -185], [x(284), -112], [x(284), 105], [x(404), 185]], .39);
      line(ctx, [[x(403), 44], [x(119), 44]], .25);
      line(ctx, [[x(403), -21], [x(306), -71], [x(200), -18], [x(167), -30], [x(119), -5]], .4);
      line(ctx, [[x(405), 105], [x(108), 105]], .27);
      line(ctx, [[x(135), -184], [x(92), -112]], .5, accentOf(ctx));
    }
    rect(ctx, -84, -98, 168, 192, .78, inkOf(ctx), 76);
    for (let j = -3; j < 4; j++) {
      const wave: Point[] = Array.from({length: 77}, (_, i) =>
        [2*i - 76, 15*Math.sin(i/13 + j*.2) + 5*j] as const);
      line(ctx, wave, .8 - Math.abs(j)*.12, j ? inkOf(ctx) : accentOf(ctx));
    }
    ctx.save();
    ctx.scale(1, .18);
    arc(ctx, 0, 786, 86, 0, Math.PI*2, .67, accentOf(ctx), 3);
    ctx.restore();
    label(ctx, "SOMA", 0, -140, 16, inkOf(ctx), .72, "center");
  }
}

function isoBox(ctx: Context, x: number, y: number, w: number, h: number, depth: number, alpha = .55) {
  const dx = depth * .82, dy = -depth * .48;
  line(ctx, [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], alpha);
  line(ctx, [[x, y], [x + dx, y + dy], [x + w + dx, y + dy], [x + w, y]], alpha);
  line(ctx, [[x + w, y + h], [x + w + dx, y + h + dy], [x + w + dx, y + dy]], alpha);
  line(ctx, [[x + dx, y + dy], [x + dx, y + h + dy], [x + w + dx, y + h + dy]], .12);
}

function productDiagram(ctx: Context, id: string, language: Language) {
  const zh = language === "zh";
  ctx.setLineDash([4, 10]);
  line(ctx, [[-430, 179], [430, 179]], .18);
  line(ctx, [[-272, -222], [-272, 224]], .15);
  line(ctx, [[217, -222], [217, 224]], .15);
  ctx.setLineDash([]);
  if (id === "haier") {
    isoBox(ctx, -359, -159, 135, 285, 48);
    line(ctx, [[-359, -52], [-224, -52]], .42);
    line(ctx, [[-240, -124], [-240, -75]], .6, accentOf(ctx), 2);
    line(ctx, [[-240, -26], [-240, 35]], .45, inkOf(ctx), 2);
    isoBox(ctx, -110, -44, 222, 170, 77);
    arc(ctx, -60, -45, 24, 0, Math.PI * 2, .55);
    arc(ctx, 37, -45, 31, 0, Math.PI * 2, .65, accentOf(ctx));
    rect(ctx, -87, -13, 176, 111, .25);
    isoBox(ctx, 237, -130, 139, 43, 45);
    line(ctx, [[264, -151], [264, -211], [349, -211], [349, -151]], .4);
    [-1, 0, 1].forEach(i => line(ctx, [[309 + i * 28, -50], [309 + i * 28, 74]], .2));
    dot(ctx, 309, 85, 4);
    dimension(ctx, -359, 212, 171, zh ? "冷藏 / 感知" : "STORE / SENSE");
    dimension(ctx, -110, 212, 283, zh ? "烹饪 / 参与" : "COOK / PARTICIPATE");
    label(ctx, zh ? "设备关系示意" : "APPLIANCE RELATIONSHIP", 235, 212, 12);
  } else if (id === "ctc-device") {
    isoBox(ctx, -343, -158, 234, 292, 104);
    rect(ctx, -322, -130, 191, 111, .4);
    rect(ctx, -305, -113, 152, 74, .25);
    line(ctx, [[-302, -74], [-277, -74], [-266, -96], [-251, -53], [-239, -74], [-167, -74]], .7, accentOf(ctx));
    line(ctx, [[-343, 16], [-109, 16]], .4);
    rect(ctx, -314, 43, 180, 64, .35);
    dot(ctx, -136, -5, 4);
    rect(ctx, 131, -163, 203, 151, .44);
    rect(ctx, 153, -139, 159, 71, .25);
    line(ctx, [[131, -47], [334, -47]], .3);
    label(ctx, zh ? "前视图" : "FRONT", 232, 13, 12, inkOf(ctx), .45, "center");
    rect(ctx, 131, 53, 203, 90, .35);
    line(ctx, [[171, 53], [171, 143]], .2);
    label(ctx, zh ? "俯视图" : "TOP", 232, 171, 12, inkOf(ctx), .45, "center");
    dimension(ctx, -343, 211, 319, zh ? "工作区 / 维护区" : "OPERATE / MAINTAIN");
  } else if (id === "aeris") {
    const visor: Point[] = [[-360, -92], [-315, -121], [-185, -130], [-55, -121], [-10, -92], [-13, 47], [-42, 89], [-116, 88], [-185, 35], [-254, 88], [-328, 89], [-357, 47], [-360, -92]];
    line(ctx, visor, .75);
    for (const side of [-1, 1]) {
      const eye = -185 + side * 90;
      for (let r = 20; r < 60; r += 16) arc(ctx, eye, -22, r, 0, Math.PI * 2, .38, accentOf(ctx));
      for (let i = -3; i <= 3; i++) {
        line(ctx, [[eye + side * 82, -22 + i * 16], [eye + side * 47, -22 + i * 16], [eye, -22 + i * 4]], .42);
      }
    }
    arc(ctx, 211, -18, 122, 0, Math.PI * 2, .5);
    arc(ctx, 211, -18, 109, 0, Math.PI * 2, .26);
    arc(ctx, 211, -30, 152, Math.PI * .12, Math.PI * .88, .9, accentOf(ctx), 3);
    dimension(ctx, -360, 194, 350, zh ? "光波导 / 正面" : "WAVEGUIDE / FRONT");
    dimension(ctx, 89, 194, 244, zh ? "头带 / 俯视" : "HEADBAND / TOP");
  } else {
    line(ctx, [[-378, 145], [-171, 145], [-157, 157], [-392, 157], [-378, 145]], .6);
    line(ctx, [[-279, 145], [-279, 45], [-348, -73], [-337, -80], [-266, 41], [-266, 145]], .55);
    arc(ctx, -273, 42, 8, 0, Math.PI * 2, .75, accentOf(ctx));
    line(ctx, [[-342, -75], [-203, -175], [-193, -160], [-335, -62]], .6);
    line(ctx, [[-205, -175], [-136, -135], [-140, -114], [-223, -161], [-205, -175]], .6);
    line(ctx, [[-145, -97], [-85, 47]], .14, accentOf(ctx));
    line(ctx, [[-173, -111], [-169, 57]], .14, accentOf(ctx));
    line(ctx, [[-199, -126], [-250, 46]], .14, accentOf(ctx));
    rect(ctx, 144, 121, 222, 23, .42);
    line(ctx, [[255, 121], [255, -132]], .5);
    arc(ctx, 255, -134, 71, Math.PI, Math.PI * 2, .5);
    line(ctx, [[184, -134], [326, -134]], .6);
    dot(ctx, 255, -133, 3);
    dimension(ctx, -391, 215, 255, zh ? "侧面 / 动作关系" : "SIDE / MOVEMENT");
    dimension(ctx, 144, 215, 222, zh ? "正面 / 光域" : "FRONT / LIGHT FIELD");
  }
}

function videoDiagram(ctx: Context, item: CatalogItem, language: Language) {
  const width = 862, height = 346;
  rect(ctx, -width / 2, -188, width, height, .4, inkOf(ctx), 1);
  ctx.setLineDash([5, 9]);
  rect(ctx, -382, -159, 764, 286, .18, inkOf(ctx), 0);
  line(ctx, [[-431, -15], [431, -15]], .15);
  line(ctx, [[0, -188], [0, 158]], .15);
  ctx.setLineDash([]);
  // Keep each film's illustration and waveform stable across shelf reordering.
  let waveformSeed: number;
  if (item.id === "bioflow-system") {
    waveformSeed = 2;
    [-220, 0, 220].forEach((x, i) => {
      isoBox(ctx, x - 51, -91 + i * 19, 102, 143, 43, .26 + i * .08);
      for (let n = 0; n < 5; n++) line(ctx, [[x - 42 + n * 19, -81 + i * 19], [x - 42 + n * 19, 42 + i * 19]], .1 + i * .035);
    });
    dot(ctx, 309, -107, 3);
  } else if (item.id === "pawmind-film") {
    waveformSeed = 3;
    [-264, 0, 264].forEach((x, i) => {
      rect(ctx, x - 91, -103, 182, 176, .3);
      rect(ctx, x - 74, -83, 148, 17, .2);
      line(ctx, [[x - 72, -33], [x + 36, -33]], .3, inkOf(ctx), 3);
      rect(ctx, x - 72, 0, 145, 52, .2, i === 1 ? accentOf(ctx) : inkOf(ctx));
    });
    line(ctx, [[-164, -15], [-103, -15]], .45, accentOf(ctx));
    line(ctx, [[103, -15], [164, -15]], .45, accentOf(ctx));
  } else {
    waveformSeed = 4;
    [-320, -160, 160, 320].forEach((x, i) => isoBox(ctx, x - 32, -80 + i * 21, 64, 137 - i * 12, 52, .2 + i * .06));
    line(ctx, [[-380, 103], [0, -137], [380, 103]], .16);
    line(ctx, [[-380, 103], [380, 103]], .16);
    dot(ctx, -289, 55, 3);
  }
  // The play emblem has a charcoal field so it stays legible over every visual study.
  ctx.save();
  ctx.fillStyle = "rgba(7,9,8,.9)";
  ctx.beginPath(); ctx.arc(0, -15, 46, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  arc(ctx, 0, -15, 46, 0, Math.PI * 2, .64, inkOf(ctx));
  line(ctx, [[-10, -33], [19, -15], [-10, 3], [-10, -33]], .95, accentOf(ctx), 2);
  label(ctx, language === "zh" ? "概念影片预览" : "CONCEPT FILM PREVIEW", -410, -166, 11, inkOf(ctx), .5);
  label(ctx, item.duration ?? "--:--", 411, -164, 14, accentOf(ctx), .85, "right");
  waveform(ctx, -425, 204, 850, 19, waveformSeed);
  [0, 1, 2, 3, 4].forEach(i => label(ctx, `00:${String(i * 10).padStart(2, "0")}`, -425 + i * 212.5, 246, 10, inkOf(ctx), .36, i === 4 ? "right" : "left"));
}

function fittedText(ctx: Context, value: string, x: number, y: number, maxWidth: number, fontSize: number, family: string) {
  let size = fontSize;
  ctx.font = `400 ${size}px ${family}`;
  while (size > 19 && ctx.measureText(value).width > maxWidth) ctx.font = `400 ${--size}px ${family}`;
  ctx.fillText(value, x, y);
}

/** A unique, self-contained technical cover. All dimensions are illustrative. */
export function createCatalogCanvas(item: CatalogItem, language: Language): HTMLCanvasElement {
  const shelf = getShelf(item.shelf);
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = Math.round(1200 * shelf.height / shelf.width);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Catalog artwork requires a 2D canvas context.");
  const lightProduct = item.shelf === "product";
  // Art on dark screens uses a related, slightly lighter accent for readability;
  // the museum's labels and navigation keep the exact deep shelf accent.
  const screenAccent = item.shelf === "uiux" ? "#1B9F5F" : "#3E9CBC";
  palettes.set(ctx, { ink: lightProduct ? "#151817" : "#d8e6df", accent: lightProduct ? shelf.accent : screenAccent });
  const w = canvas.width, h = canvas.height;
  const background = ctx.createLinearGradient(0, 0, w, h);
  background.addColorStop(0, lightProduct ? "#EDEAE3" : "#121715");
  background.addColorStop(1, lightProduct ? "#F3F0E9" : "#1B241F");
  ctx.fillStyle = background; ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.strokeStyle = lightProduct ? "rgba(21,24,23,.075)" : "rgba(216,230,223,.075)";
  ctx.lineWidth = 1; ctx.beginPath();
  for (let x = 0; x < w; x += 40) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, h); }
  for (let y = 0; y < h; y += 40) { ctx.moveTo(0, y + .5); ctx.lineTo(w, y + .5); }
  ctx.stroke(); ctx.restore();
  [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]].forEach(([x, y]) => cross(ctx, x, y, .35));
  line(ctx, [[53, 86], [w - 53, 86]], .15, inkOf(ctx), 1);
  label(ctx, `${item.code} // ${shelf.kicker}`, 54, 56, 15, accentOf(ctx), .85);
  label(ctx, language === "zh" ? "展板预览 / 独立占位封面" : "STUDY PREVIEW / PLACEHOLDER", w - 54, 56, 12, inkOf(ctx), .4, "right");

  ctx.save();
  ctx.translate(w / 2, item.shelf === "video" ? h * .445 : h * .47);
  const scale = item.shelf === "video" ? .86 : 1;
  ctx.scale(scale, scale);
  // The subject of a drawing follows the work, even when it moves to another shelf.
  if (item.shelf === "video") {
    videoDiagram(ctx, item, language);
  } else if (["haier", "ctc-device", "aeris", "lumina"].includes(item.id)) {
    productDiagram(ctx, item.id, language);
  } else {
    uiDiagram(ctx, item.id, language);
  }
  ctx.restore();

  line(ctx, [[54, h - 119], [w - 54, h - 119]], .16, inkOf(ctx), 1);
  ctx.fillStyle = lightProduct ? "#151817" : "#f2f5f3";
  fittedText(ctx, localized(item.title, language), 54, h - 64, 850, 35, SANS);
  label(ctx, localized(item.subtitle, language), 55, h - 35, 13, inkOf(ctx), .47);
  label(ctx, item.shelf === "video" ? (item.duration ?? "--:--") : item.year, w - 54, h - 66, 23, inkOf(ctx), .65, "right");
  dot(ctx, w - 57, h - 37, 3);
  return canvas;
}

const artworkCache = new Map<string, string>();
/** Shared by DOM thumbnails and the Flyer; no duplicated external image requests. */
export function getArtworkDataUrl(item: CatalogItem, language: Language): string {
  const shelf = getShelf(item.shelf);
  const key = `${item.id}:${language}:${item.title[language]}:${item.subtitle[language]}:${item.duration}:${shelf.accent}:${shelf.width}:${shelf.height}`;
  const cached = artworkCache.get(key);
  if (cached) return cached;
  const url = createCatalogCanvas(item, language).toDataURL("image/png");
  artworkCache.set(key, url);
  return url;
}

function wrapLabelText(ctx: Context, value: string, maxWidth: number) {
  // Keep words together in English and permit natural character breaks in Chinese.
  const tokens = value.trim().match(/[A-Za-z0-9]+(?:['’\-][A-Za-z0-9]+)*|\s+|[^\s]/gu) ?? [];
  const lines: string[] = [];
  let current = "";
  for (const token of tokens) {
    if (ctx.measureText(current + token).width <= maxWidth) {
      current += token;
      continue;
    }
    if (current.trim()) lines.push(current.trimEnd());
    current = token.trimStart();
    // A long unbroken model name must not exceed the sign's right edge.
    if (ctx.measureText(current).width > maxWidth) {
      let fragment = "";
      for (const character of current) {
        if (ctx.measureText(fragment + character).width > maxWidth && fragment) {
          lines.push(fragment);
          fragment = character;
        } else fragment += character;
      }
      current = fragment;
    }
  }
  if (current.trim()) lines.push(current.trimEnd());
  return lines;
}

function multilineLabel(
  ctx: Context, value: string, x: number, y: number, maxWidth: number,
  size: number, lineHeight: number, maxLines: number, family: string, weight = 400,
) {
  ctx.font = `${weight} ${size}px ${family}`;
  const lines = wrapLabelText(ctx, value, maxWidth);
  if (lines.length > maxLines) {
    let last = lines[maxLines - 1].trimEnd();
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last}…`;
  }
  lines.slice(0, maxLines).forEach((text, index) => ctx.fillText(text, x, y + index * lineHeight));
}

/** An opaque ivory 640 × 840 museum sign, independent from the cover image. */
export function createLabelCanvas(item: CatalogItem, language: Language): HTMLCanvasElement {
  const shelf = getShelf(item.shelf);
  const canvas = document.createElement("canvas");
  canvas.width = 640; canvas.height = 840;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Catalog labels require a 2D canvas context.");
  palettes.set(ctx, { ink: "#151817", accent: shelf.accent });
  ctx.fillStyle = "#FAF9F6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const left = 44, width = 552;
  dot(ctx, left + 5, 65, 5, shelf.accent);
  label(ctx, item.code, left + 29, 77, 36, shelf.accent, 1);
  label(ctx, localized(shelf.title, language).toUpperCase(), left, 132, 36, shelf.accent, 1);

  const title = localized(item.title, language);
  let titleSize = 72;
  ctx.font = `700 ${titleSize}px ${SANS}`;
  while (titleSize > 40 && wrapLabelText(ctx, title, width).length > 2) {
    ctx.font = `700 ${--titleSize}px ${SANS}`;
  }
  ctx.fillStyle = "#151817";
  multilineLabel(ctx, title, left, 236, width, titleSize, 84, 2, SANS, 700);
  line(ctx, [[left, 370], [left + width, 370]], 1, "#DEDAD2", 1);

  ctx.fillStyle = "#636966";
  multilineLabel(ctx, item.year, left, 421, width, 32, 40, 1, MONO);
  multilineLabel(ctx, localized(item.role, language), left, 473, width, 32, 39, 2, SANS);
  multilineLabel(ctx, item.tools.join(" / "), left, 564, width, 32, 39, 2, MONO);
  multilineLabel(ctx, localized(item.subtitle, language), left, 655, width, 32, 39, 2, SANS);

  line(ctx, [[left, 738], [left + width, 738]], 1, "#DEDAD2", 1);
  label(ctx, language === "zh" ? "点击查看 →" : "CLICK TO VIEW →", left, 794, 32, shelf.accent, 1);
  return canvas;
}
