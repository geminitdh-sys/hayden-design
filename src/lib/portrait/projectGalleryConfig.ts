export type GalleryProject = {
  id: string;
  code: string;
  title: string;
  titleZh: string;
  category: string;
  categoryZh: string;
  /** Set a local image URL here to replace the generated artwork. */
  image: string | null;
  href: string;
};

/** Artwork, labels and destinations are independent of the gallery renderer. */
export const PROJECTS: GalleryProject[] = [
  { id: "human-factors", code: "01", title: "HUMAN FACTORS", titleZh: "人因研究", category: "ATTENTION / PERCEPTION", categoryZh: "注意力 / 感知", image: null, href: "#projects" },
  { id: "automotive-hmi", code: "02", title: "AUTOMOTIVE HMI", titleZh: "汽车人机界面", category: "INTERFACE / MOBILITY", categoryZh: "界面 / 出行", image: null, href: "#projects" },
  { id: "silicolife", code: "03", title: "SILICOLIFE SL-01", titleZh: "Silicolife SL-01", category: "HUMAN / ROBOT", categoryZh: "人机 / 协作", image: null, href: "#projects" },
  { id: "conning-display", code: "04", title: "CONNING DISPLAY", titleZh: "船舶驾控台", category: "NAVIGATION / CONTROL", categoryZh: "导航 / 控制", image: null, href: "#projects" },
  { id: "spatial-ui", code: "05", title: "SPATIAL UI", titleZh: "空间交互", category: "SPACE / INTERACTION", categoryZh: "空间 / 交互", image: null, href: "#projects" },
  { id: "cognitive-lab", code: "06", title: "COGNITIVE LAB", titleZh: "认知实验室", category: "SIGNAL / BEHAVIOR", categoryZh: "信号 / 行为", image: null, href: "#projects" },
  { id: "smart-appliance", code: "07", title: "SMART APPLIANCE", titleZh: "智慧家电", category: "PRODUCT / EXPERIENCE", categoryZh: "产品 / 体验", image: null, href: "#projects" },
  { id: "design-system", code: "08", title: "DESIGN SYSTEM", titleZh: "设计系统", category: "STRUCTURE / CONSISTENCY", categoryZh: "结构 / 一致性", image: null, href: "#projects" },
];

/** Distances are world units; arcSpan and scrollSpeed are radians / radians per second. */
export const CAROUSEL_CONFIG = {
  radius: 4.8,
  zPivot: 2.3,
  yOffset: 0.35,
  cardWidth: 1.75,
  cardHeight: 1.02,
  arcSpan: 2.35 / 7 * PROJECTS.length,
  scrollSpeed: 0.045,
};
