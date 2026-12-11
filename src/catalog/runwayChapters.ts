import { READING_CENTERS } from "./sanctuaryPath";
export const WINGS = [
  { id: "capabilities", center: READING_CENTERS[0], zh: "核心能力", en: "Capabilities" },
  { id: "about", center: READING_CENTERS[1], zh: "关于", en: "About" },
  { id: "contact", center: READING_CENTERS[2], zh: "联系", en: "Contact" },
] as const;
export type WingId = typeof WINGS[number]["id"];

