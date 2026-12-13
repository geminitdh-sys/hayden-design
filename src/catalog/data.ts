import { bioflowFilm } from "../data/bioflow";
import { pawmindFilm } from "../data/pawmind";

export type Language = "zh" | "en";
export type Localized = { zh: string; en: string };
export type ShelfId = "uiux" | "product" | "video";
export type CatalogAccordion = { id: string; title: Localized; body: Localized };
export type CatalogItem = {
  id: string;
  shelf: ShelfId;
  code: string;
  title: Localized;
  subtitle: Localized;
  year: string;
  role: Localized;
  tools: string[];
  summary: Localized;
  /** Independent cover image URL. Null keeps the generated technical artwork. */
  cover: string | null;
  /** A video source URL, such as ./videos/attention-study.mp4. No autoplay is used. */
  videoUrl: string | null;
  muted?: boolean;
  modelCredit?: { author: string; source: string; license: string; licenseUrl: string };
  /** Optional display duration. Placeholder examples are labelled as concept previews. */
  duration: string | null;
  accordions: CatalogAccordion[];
  /** Existing full case-study route, when available. */
  caseHref?: string;
  /** An interactive exhibit opens from the introduction, ahead of the design notes. */
  exhibitLink?: Localized;
};
export type CatalogShelf = {
  id: ShelfId;
  index: number;
  title: Localized;
  kicker: string;
  accent: string;
  width: number;
  height: number;
  items: CatalogItem[];
};

export const localized = (value: Localized, language: Language) => value[language];
export function casePath(item: CatalogItem, language: Language) {
  if (!item.caseHref) return "projects.html#case/" + item.id;
  const bilingual = item.caseHref === "/projects/su7" || !!item.exhibitLink;
  return bilingual && language === "en" ? item.caseHref + "?lang=en" : item.caseHref;
}
const text = (zh: string, en: string): Localized => ({ zh, en });
const accordions = (background: Localized, solution: Localized, output: Localized): CatalogAccordion[] => [
  { id: "background", title: text("设计背景", "Design context"), body: background },
  { id: "solution", title: text("核心方案", "Design approach"), body: solution },
  { id: "output", title: text("工具与产出", "Tools & outcomes"), body: output },
];

/** Three independent shelves, five unique projects each. Replace media URLs in place. */
export const SHELVES: CatalogShelf[] = [
  {
    id: "uiux", index: 1, title: text("UI/UX 设计", "UI & UX"), kicker: "UI & UX",
    accent: "#0D8A4B", width: 3.10, height: 1.94,
    items: [
      {
        id: "conning-display", shelf: "uiux", code: "01.01",
        title: text("船舶驾控台", "Conning Display"),
        subtitle: text("用视觉注意力组织航行信息", "Navigation shaped by visual attention"),
        year: "2026", role: text("HMI 设计 / 人因研究", "HMI design / Human factors research"),
        tools: ["Figma", "Tobii Pro Lab", "Python"],
        summary: text("以视觉注意力与眼动评估为线索，重构船舶驾控台的核心信息层级，让界面响应航行场景与操作任务。", "A maritime HMI study connecting visual attention, eye-tracking evaluation and scenario-based information hierarchy."),
        cover: null, videoUrl: null, duration: null, caseHref: "/projects/conning-display",
        accordions: accordions(
          text("高负荷航行任务要求操作者快速辨识航向、航速与告警。研究关注密集信息与任务优先级之间的关系。", "High-load navigation requires quick recognition of heading, speed and alerts. The study considers dense information in relation to task priorities."),
          text("把核心航行信息拆解为组件，并围绕港内航行、靠泊等场景调整尺寸、位置、表现形态与对比度。", "Core navigation data becomes a component system, with size, position, visual form and contrast adapted to harbor navigation and berthing."),
          text("使用 Figma 构建界面，结合 Tobii Pro Lab 与 Python 分析 RFT、TTFF、AFC 指标。完整案例保留研究过程与页面展示。", "Figma supports interface construction; Tobii Pro Lab and Python support RFT, TTFF and AFC analysis. The full case retains the research and design documentation."),
        ),
      },
      {
        id: "pawmind", shelf: "uiux", code: "01.02",
        title: text("爪语通", "PawMind"),
        subtitle: text("看懂它没说的情绪", "Understand what they cannot say"),
        year: "2026", role: text("UI/UX 设计 / 产品设计", "UI/UX design / Product design"),
        tools: ["Figma", "AI-assisted design"],
        summary: text("围绕宠物照护场景，将图像、声音和行为线索转化为可解释的情绪提示与温和的互动建议。", "A pet companion concept translating visual, audio and behavioral cues into explainable emotional insights and gentle care suggestions."),
        cover: pawmindFilm.detail, videoUrl: pawmindFilm.videoUrl, duration: pawmindFilm.duration, caseHref: pawmindFilm.caseHref,
        accordions: accordions(
          text("宠物无法直接表达感受，照护者需要把零散的行为线索放回具体情境中理解。", "Pets cannot describe their feelings directly. Caregivers need to understand scattered behavioral cues in context."),
          text("以观察、理解和行动构建体验路径，使分析结果保持可解释性，并明确区分线索与确定结论。", "The experience follows observation, interpretation and action, keeping insights explainable and distinguishing cues from firm conclusions."),
          text("用 Figma 完成界面设计，再用 25 秒短片串起 Momo 的一次情绪观察、照护建议和长期记录。", "I designed the screens in Figma. The 25-second film follows Momo from a single observation to a care suggestion and an ongoing mood journal."),
        ),
      },
      {
        id: "haier", shelf: "uiux", code: "01.03",
        title: text("超越屏幕", "Beyond the Screen"),
        subtitle: text("海尔厨电的具身交互探索", "Embodied interaction for Haier appliances"),
        year: "2026", role: text("交互设计 / 产品体验设计", "Interaction design / Product experience"),
        tools: ["React", "TypeScript", "Canvas", "SVG"],
        summary: text("在冰箱上擦开霜面，向油烟机挥手调节气流，沿灶台边缘滑动控制火候。试试三个交互原型，看看熟悉的动作如何变成厨房里的操作。", "Wipe away frost, wave to adjust airflow, and slide along the edge of a cooktop to control heat. Try three interactive prototypes built around familiar kitchen gestures."),
        cover: "/catalog/beyond-the-screen.svg", videoUrl: null, duration: null, caseHref: "/projects/haier",
        accordions: accordions(
          text("当 AI 提升烹饪效率，产品仍需要回应人的参与、感知与情感记忆。", "As AI improves cooking efficiency, appliances still need to support participation, perception and emotional memory."),
          text("用霜面的融凝表达信息的显隐，用挥手的方向与速度控制气流，再将烹饪模式与程度分别映射到灶台的两条边。", "Frost reveals or hides information. A wave’s direction and speed control airflow. Two edges of the cooktop separate choosing a mode from adjusting its intensity."),
          text("三个可操作原型与 9 位同事的测试反馈。8 人理解了灶台的滑动逻辑，触控边界仍需更明确。", "Nine colleagues tested the prototypes. Eight understood the cooktop gestures. The touch boundaries still need clearer cues."),
        ),
      },
      {
        id: "porsche", shelf: "uiux", code: "01.04",
        title: text("Porsche 911 GT3", "Porsche 911 GT3"),
        subtitle: text("3D 交互式选配器", "Interactive 3D configurator"),
        year: "2026", role: text("交互设计 / 三维动效", "Interaction design / 3D motion"),
        tools: ["Three.js", "WebGL", "GLSL"],
        summary: text("选一抹卫红，看它从车头掠过车门，铺满尾翼。点开前轮特写，细小的色粒在轮辐间聚成黄色卡钳。切到暗棚，再看看这套配色在车灯下的样子。", "Choose Guards Red and watch the paint sweep from the nose to the rear wing. Zoom in on the front wheel as yellow particles gather on the brake caliper. Switch to the dark studio to see the same finishes under a different light."),
        cover: "/porsche/cover.webp", videoUrl: "/porsche/finishes.mp4", duration: "00:09", muted: true,
        caseHref: "/projects/porsche/",
        exhibitLink: text("进入 3D 选配器", "Open the 3D configurator"),
        modelCredit: {
          author: "kjxws",
          source: "https://sketchfab.com/3d-models/porsche-911-gt3-rs-3fa74d902b694f64abe90e8f9ec0fb58",
          license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        },
        accordions: accordions(
          text("色板很小，车身很大。同一种蓝色落在前盖、翼子板和车门上，会随曲面与光线变化。我想让人选颜色时就能看清这些差异。", "A small swatch says little about how light falls across a car. I wanted people to see how the same blue changes across the hood, fenders and doors as they choose a finish."),
          text("把选项收在画面下沿，给车身留出完整的观察空间。切换车漆、轮毂或卡钳时，镜头留在原位，方便在同一角度反复比较。选好后可保存配置，或导出一张不带界面的棚拍图。", "The controls sit along the lower edge, leaving the whole car in view. The camera stays in place as you compare paint, wheels and calipers. Save your choices or export a clean studio shot."),
          text("用 Three.js 搭建明暗摄影棚，以 GLSL 控制车漆拖尾与卡钳粒子。独立概念作品，基于 911 GT3 RS 模型调整材质、灯光和轮组。性能数据对应 911 GT3，价格仅供演示。", "I built two studios in Three.js and used GLSL for the paint trail and caliper particles. This independent concept uses a 911 GT3 RS model with revised finishes, lights and wheels. Performance figures describe the 911 GT3 and prices are illustrative."),
        ),
      },
      {
        id: "soma", shelf: "uiux", code: "01.05",
        title: text("SOMA · 空间智能住宅", "SOMA · Spatial Home"),
        subtitle: text("让湖风吹进客厅", "Let the lake breeze in"),
        year: "2026", role: text("空间交互设计 / 3D 原型", "Spatial interaction design / 3D prototyping"),
        tools: ["Three.js", "WebGL", "GLSL"],
        summary: text("唤醒悬浮在客厅中央的 SOMA，打开天穹。八块顶棚沿导轨收起，阳光落在地面，橄榄树的叶片随湖风轻晃。试着切换到极夜星空，抬头看银河。", "Wake SOMA at the center of the room and open the roof. Eight panels slide back, sunlight crosses the floor and a lake breeze stirs the olive tree. Switch to night and look up at the Milky Way."),
        cover: "/soma/cover.webp", videoUrl: "/soma/tour.mp4", duration: "00:20", muted: true,
        caseHref: "/projects/soma/",
        exhibitLink: text("进入 3D 住宅", "Explore the home in 3D"),
        accordions: accordions(
          text("当家能够主动照看自己，人还需要决定什么？我把一座山湖住宅作为试验场，探索如何让居住者表达意图、感知空间的回应，也能随时收回授权。", "What decisions stay with us when a home can look after itself? This lakeside house explores how residents can express an intent, see the response and take back control."),
          text("靠近悬浮体，光纹会跟随指尖。你可以让玻璃雾化，也可以召唤微机群。把权限调到静默观察，机器人仍会巡检，但会停止回收微粒。", "Move closer and light ripples follow your touch. Frost the glass or call the microbots. Set autonomy to Observer and the bots continue to inspect the room while particle collection stops."),
          text("用 Three.js 构建住宅，以着色器模拟晶体折射、湖面波光与流动的云。顶棚开度同时影响室内天光、微尘与枝叶。温度、空气和巡检数据均为模拟。", "I built the room in Three.js and used shaders for refraction, moving clouds and glints on the lake. The roof opening drives daylight, drifting dust and leaf movement. Temperature, air and inspection readings are simulated."),
        ),
      },
    ],
  },
  {
    id: "product", index: 2, title: text("产品设计", "Product Design"), kicker: "PRODUCT DESIGN",
    accent: "#A66328", width: 2.75, height: 2.06,
    items: [
      {
        id: "ctc-device", shelf: "product", code: "02.01",
        title: text("CTC 检测设备", "CTC Detection Device"),
        subtitle: text("以任务为中心的医疗设备设计", "Medical equipment organized around tasks"),
        year: "2026", role: text("工业设计 / UI/UX 设计", "Industrial design / UI/UX design"),
        tools: ["Task analysis", "Interaction design", "Usability evaluation"],
        summary: text("将外观结构与界面设计放在同一条任务流程中，重组操作触点、维护通道与状态反馈。", "Enclosure and interface design share a task flow, reorganizing operating touchpoints, maintenance access and status feedback."),
        cover: bioflowFilm.detail, videoUrl: bioflowFilm.videoUrl, duration: bioflowFilm.duration, caseHref: bioflowFilm.caseHref,
        accordions: accordions(
          text("CTC 富集与染色设备需要区分高频操作与维护任务，并清晰表达流程进度及告警。", "A CTC enrichment and staining system needs to separate frequent operation from maintenance, while clearly expressing progress and alerts."),
          text("围绕人的操作路径组织产品结构，使高频触点更易到达，维护操作退出核心工作区。", "The physical structure follows operator tasks, making frequent touchpoints accessible and separating maintenance from the main working area."),
          text("55 秒短片演示舱门开合、独立维护通道和触控界面。完整案例记录了从任务分析到可用性测试的设计过程。", "The 55-second film shows the doors, separate service access and touchscreen in use. The full case follows the design from task analysis to usability testing."),
        ),
      },
      {
        id: "mobility-console", shelf: "product", code: "02.02",
        title: text("视线之内 · SU7 座舱", "In View · SU7 HMI"),
        subtitle: text("从驻车到接管，中控屏该留下什么？", "What belongs on screen as the drive changes?"),
        year: "2026", role: text("座舱交互设计 / 3D 原型", "Cockpit interaction design / 3D prototyping"),
        tools: ["React", "Three.js", "Web Audio"],
        summary: text("以小米 SU7 为载体的独立 HMI 概念设计。跟随一段从驻车到夜间接管的行程，观察中控屏如何在车控、路况和行动提示之间切换。", "An independent cockpit concept for the Xiaomi SU7. Follow a drive from parking to a nighttime takeover and see how the display shifts between controls, road context and a request to act."),
        cover: "/su7/cover.jpg", videoUrl: null, duration: null, caseHref: "/projects/su7",
        accordions: accordions(
          text("驻车时，驾驶者要找的是一个部件。开上高速后，需要先看到车速、行驶路径和下一次转向。", "When parked, the driver needs to locate a part. On the highway, speed, path and the next turn take priority."),
          text("点前轮只查看悬架高度，选定档位才调节。进入巡航后镜头转向道路。预警时先收起导航和娱乐，让接管指令留在前景。", "Tap the wheel to inspect suspension height, then choose a setting to change it. The camera follows the road in Drive. A takeover request clears navigation and media from view."),
          text("可操作的 3D 原型与设计手记，记录前轮标注、夜间显示、预警反馈的取舍及待验证的问题。", "An interactive 3D prototype and design notes about wheel controls, night visibility, takeover feedback and open questions."),
        ),
      },
      {
        id: "tactile-dial", shelf: "product", code: "02.03",
        title: text("触觉旋钮", "Tactile Dial"),
        subtitle: text("手边控制器的概念预览", "A physical controller concept"),
        year: "2026", role: text("概念预留 / 待补充", "Concept placeholder / To be documented"),
        tools: ["Rhino", "Prototyping"],
        summary: text("概念预览：研究旋转、按压与触觉阻尼如何形成可理解的控制关系，连接数字状态与手部动作。", "Concept preview: exploring how rotation, pressing and tactile resistance connect digital state to hand movement."),
        cover: null, videoUrl: null, duration: null,
        accordions: accordions(
          text("屏幕中的连续参数需要与手部操作建立稳定、容易理解的对应关系。", "Continuous on-screen parameters need a clear and consistent relationship with physical input."),
          text("用形态、刻度与反馈节奏提示操作方向，设想一种可在不同任务中复用的旋钮控制器。", "Form, markings and feedback rhythm suggest input direction in a dial concept that can serve different tasks."),
          text("此条目预留形态推演、三维模型与原型测试记录。图中尺寸标线为视觉示意。", "Reserved for form exploration, 3D models and prototype-testing records. Dimension marks are illustrative."),
        ),
      },
      {
        id: "aeris", shelf: "product", code: "02.04",
        title: text("Aeris One · VR 头显", "Aeris One · VR Headset"),
        subtitle: text("用光波导呈现注意力变化", "Visualizing attention through optical waveguides"),
        year: "2026", role: text("产品设计 / 交互开发", "Product design / Creative development"),
        tools: ["Three.js", "WebGL", "GLSL"],
        summary: text("移动指针，模拟视线落在镜罩上的位置。提高专注度，细小的光点沿着玻璃里的刻线向焦点汇聚。调低专注度，镜罩上只剩缓慢起伏的微光。", "Move the pointer across the visor to simulate a shifting gaze. Raise the focus level and points of light travel along the etched lines toward your target. Lower it and the glass returns to a slow pulse."),
        cover: "/aeris/cover.webp", videoUrl: null, duration: null, caseHref: "/projects/aeris/",
        exhibitLink: text("体验 3D 头显", "Explore the headset in 3D"),
        accordions: accordions(
          text("头显怎样回应一次短暂的注视，又不打断眼前的任务？我把提示藏进透明镜罩，让焦点环随专注度的提高逐渐变得清晰。", "How can a headset acknowledge a glance without interrupting the task? I embedded the cue in the glass, letting the focus ring come into view as attention builds."),
          text("开场用白色人台展示镜罩与鼻梁、太阳穴的贴合关系。人台淡出后，转动头显，可以看到透明镜罩怎样过渡到白色侧臂和编织头带。", "A white mannequin shows the fit at the nose and temples. As it fades, rotate the headset to follow the transition from the clear visor to the white arms and woven band."),
          text("在棚拍与暗场间切换，比较玻璃反射和冰蓝光波导的可见度。原型通过指针或触控模拟视线，专注度由滑块控制，不采集眼动或生理信号。", "Switch between studio and dark lighting to compare reflections and the blue waveguides. Pointer or touch input simulates gaze, and a slider sets focus. The prototype collects no eye-tracking or biometric data."),
        ),
      },
      {
        id: "lumina", shelf: "product", code: "02.05",
        title: text("LUMINA · 光之雕塑", "LUMINA · Light Sculptures"),
        subtitle: text("三盏仿生灯具的交互展厅", "Three sculptural lamps in an interactive gallery"),
        year: "2026", role: text("灯具设计 / 交互开发", "Lighting design / Creative development"),
        tools: ["Three.js", "WebGL", "GLSL"],
        summary: text("让光沿着瓷面铺开，穿过叶脉，从壳体的孔隙里透出来。转动三盏灯，试着改变亮度和色温，观察光怎样重新勾勒它们的轮廓。", "Light washes over ceramic, traces the veins of a leaf and slips through a shell. Turn each lamp and adjust the brightness and color temperature to see how the light redraws its silhouette."),
        cover: "/lumina/cover.webp", videoUrl: null, duration: null, caseHref: "/projects/lumina/",
        exhibitLink: text("进入 3D 灯具展厅", "Enter the 3D gallery"),
        accordions: accordions(
          text("关灯时，一盏灯靠什么留住目光？我从浪峰、垂叶和海螺里各取了一条曲线，先看它们在暗处的剪影，再决定让光从哪里出来。", "What catches the eye when a lamp is off? I drew a curve from a breaking wave, a drooping leaf and a seashell, then studied each silhouette before deciding where light should escape."),
          text("Vesper 把两道灯口收进同一片瓷面。Vein 用金属细肋托起一片磨砂玻璃。Nacre 的外壳开了 36 个错列的孔，从不同角度看，露出的内芯也随之变化。", "Two openings meet in one continuous ceramic surface in Vesper. Fine metal ribs carry a leaf of frosted glass in Vein. The 36 staggered apertures in Nacre reveal different parts of its core as you move around it."),
          text("三盏灯均用代码建模。切换作品时保留调光设置，可以在同一束暖光下比较三种材质，也可以开启呼吸光，观察光斑在展台上的变化。", "All three forms are modeled in code. The dimmer holds its setting between pieces so you can compare materials under the same light. In breathing mode, watch the pool of light on the plinth expand and recede."),
        ),
      },
    ],
  },
  {
    id: "video", index: 3, title: text("视频作品", "Motion & Film"), kicker: "MOTION & FILM",
    accent: "#1B6B8A", width: 3.20, height: 1.80,
    items: [
      {
        id: "attention-in-motion", shelf: "video", code: "03.01",
        title: text("注意力的形状", "The Shape of Attention"),
        subtitle: text("研究影像 / 概念预览", "Research film / Concept preview"),
        year: "2026", role: text("影像预留 / 待补充", "Film placeholder / To be documented"),
        tools: ["Motion study", "Storyboarding"],
        summary: text("影像概念预览：用粒子、停留与路径讲述注意力如何在画面中移动。当前未接入视频，时长为版式示意。", "Film concept preview: particles, dwell and paths describe attention moving through a frame. No video is attached; the duration is illustrative."),
        cover: null, videoUrl: null, duration: "00:42",
        accordions: accordions(
          text("探索如何把抽象的注意力概念转译为容易感知的时间与运动。", "Exploring how abstract attention concepts can become perceptible through time and movement."),
          text("以停留、跳转和重组形成视觉段落，保留静默与留白的节奏。", "Dwell, jumps and reorganization form visual sequences, leaving room for silence and negative space."),
          text("预留脚本、分镜、实验片段与成片。上传 videoUrl 后即可在案例页播放。", "Reserved for scripts, storyboards, experiments and a final film. Adding videoUrl enables playback on the case page."),
        ),
      },
      {
        id: "signal-studies", shelf: "video", code: "03.02",
        title: text("信号练习", "Signal Studies"),
        subtitle: text("动态图形 / 概念预览", "Motion graphics / Concept preview"),
        year: "2026", role: text("影像预留 / 待补充", "Film placeholder / To be documented"),
        tools: ["Motion study", "Sound sketch"],
        summary: text("影像概念预览：以波形和节拍构建克制的视听关系，观察信息由噪声变得清晰的过程。当前未接入视频。", "Film concept preview: restrained audiovisual relationships built from waveforms and rhythm, tracing information emerging from noise. No video is attached."),
        cover: null, videoUrl: null, duration: "01:06",
        accordions: accordions(
          text("把日常界面中的信号、等待与响应作为动态创作的起点。", "Signals, waiting and responses in everyday interfaces form the starting point for motion exploration."),
          text("通过密度、频率与对齐建立连续段落，让亮点承担视觉转场的作用。", "Density, frequency and alignment create sequences, with light accents carrying transitions."),
          text("预留动态图形测试、声音草图和输出版本；时长是占位封面的示例标记。", "Reserved for motion tests, sound sketches and exported versions. The duration is a placeholder label."),
        ),
      },
      {
        id: "bioflow-system", shelf: "video", code: "03.03",
        title: text("BIOFLOW SYSTEM", "BIOFLOW SYSTEM"),
        subtitle: text("CTC 检测设备 · 3D 产品短片", "CTC detection device · 3D product film"),
        year: "2026", role: text("产品设计 / 三维动效", "Product design / 3D motion"),
        tools: ["Remotion", "React Three Fiber", "Three.js"],
        summary: text("从舱门转轴到触控屏，镜头沿着操作者的视线和动作展开，呈现 CTC 检测设备的设计细节。", "From the door hinge to the touchscreen, the camera follows the operator’s gaze and movements through the CTC detection device."),
        cover: bioflowFilm.poster, videoUrl: bioflowFilm.videoUrl, duration: bioflowFilm.duration, caseHref: bioflowFilm.caseHref,
        accordions: accordions(
          text("操作者、补给人员与维护工程师共用一台设备。不同任务如何各有入口？", "Operators, supply staff and service engineers share one device. Where does each task begin?"),
          text("侧视镜头标出屏幕的 12° 倾角，低机位跟随废液盒滑出，俯视透视镜头揭示液路与电控仓的分隔。", "A side view shows the 12° screen tilt. A low tracking shot follows the waste tray, then an overhead cutaway reveals the separation between fluid paths and electronics."),
          text("使用 Three.js 程序化建模，借助 Remotion 编排机构动作和界面转场。成片 55 秒，1080p，60 fps。", "Procedural models in Three.js, with motion and interface transitions timed in Remotion. 55 seconds at 1080p and 60 fps."),
        ),
      },
      {
        id: "pawmind-film", shelf: "video", code: "03.04",
        title: text("爪语通 · PawMind", "PawMind"),
        subtitle: text("AI 宠物情绪洞察 · UI 动效短片", "Pet emotion insights · UI motion film"),
        year: "2026", role: text("界面动效 / 角色动画", "UI motion / Character animation"),
        tools: ["Remotion", "React", "SVG"],
        summary: text("Momo 压低耳朵，短促地叫了几声。镜头跟着这些细微动作进入爪语通，看看它如何解释判断、给出照护建议。", "Momo’s ears flatten. A few short meows follow. The film follows these cues into PawMind to show how the app explains its reading and suggests a way to help."),
        cover: pawmindFilm.poster, videoUrl: pawmindFilm.videoUrl, duration: pawmindFilm.duration, caseHref: pawmindFilm.caseHref,
        accordions: accordions(
          text("当屏幕显示「可能感到焦虑」时，主人能看到这个判断的依据吗？", "When PawMind suggests Momo might be anxious, can the owner see why?"),
          text("取景框标出耳朵、姿态和叫声。界面显示可信度，再建议降低周围噪音。Momo 慢慢竖起耳朵，闭上眼睛。", "The viewfinder highlights ear position, posture and sound. A confidence score appears, followed by a suggestion to reduce the noise. Momo’s ears lift and eyes gently close."),
          text("用 SVG 绘制 Momo，在 Remotion 中同步角色动作与界面反馈。成片 25 秒，1080p，30 fps。", "Momo is drawn in SVG. Remotion synchronizes each movement with the interface. 25 seconds at 1080p and 30 fps."),
        ),
      },
      {
        id: "ambient-cooling", shelf: "video", code: "03.05",
        title: text("隐于空间", "Ambient Cooling"),
        subtitle: text("冰箱门板的距离感知交互", "A proximity-sensitive refrigerator interface"),
        year: "2026", role: text("交互设计 / 三维动效", "Interaction design / 3D motion"),
        tools: ["Remotion", "Three.js", "React Three Fiber"],
        summary: text("远看，冰箱门上只有一线微光。走近时，冷藏和冷冻温度浮现。指尖把冷冻温度从 −18°C 调到 −22°C，冰蓝色光波从触点扩散，透出抽屉里加速的冷流。", "From across the room, a sliver of light pulses on the door. Step closer and two temperatures appear. As a fingertip sets the freezer to −22°C from −18°C, a ripple travels across the door, revealing faster currents of cold air inside the drawer."),
        cover: "/projects/ambient-cooling/poster.jpg",
        videoUrl: "/projects/ambient-cooling/ambient-cooling.mp4",
        duration: "00:22", muted: true,
        modelCredit: {
          author: "Jimmy Johansson",
          source: "https://sketchfab.com/3d-models/modern-refrigerator-with-freezer-drawer-5436bb89a0d8400f80abc23992049f53",
          license: "CC BY 4.0",
          licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        },
        accordions: accordions(
          text("路过厨房、查看温度、调整冷冻设置，这三个时刻需要的信息各不相同。冰箱怎样判断何时该亮起屏幕，何时可以安静下来？", "Walking past the kitchen, checking the temperature and changing a setting each call for different information. When should the display light up, and when should it fade?"),
          text("距离控制温度数字的显隐，触碰才展开三温区面板。确认速冻后，抽屉滑出，透视画面同时展示冷藏、变温和冷冻区的气流差异。人离开时，门板只留一线呼吸光。", "Distance controls the temperature readout. A tap opens the three-zone panel. Confirming Super Freeze slides the drawer forward and reveals how air circulates in each zone. As the viewer steps away, only the pulsing light remains."),
          text("在原始冰箱模型上重新设计材质与门屏，用 Three.js 绘制三维冷流，再用 Remotion 逐帧同步触控反馈与抽屉动作。静音短片，1080p，30 帧/秒。", "I reworked the model’s materials and door display, built the airflow in Three.js and timed the touchscreen feedback and drawer motion in Remotion. Silent film, 1080p at 30 fps."),
        ),
      },
    ],
  },
];

export const ITEMS: CatalogItem[] = SHELVES.flatMap(shelf => shelf.items);
export function getShelf(id: ShelfId): CatalogShelf {
  return SHELVES.find(shelf => shelf.id === id)!;
}
const legacyIds: Record<string, string> = {
  "attention-atlas": "porsche",
  "field-notes": "soma",
  "modular-sensor": "aeris",
  "desktop-light": "lumina",
  "material-dialogue": "bioflow-system",
  "interface-rhythm": "pawmind-film",
  "quiet-machines": "ambient-cooling",
};
export function getItem(id: string): CatalogItem | undefined {
  const key = legacyIds[id] ?? id;
  return ITEMS.find(item => item.id === key);
}
