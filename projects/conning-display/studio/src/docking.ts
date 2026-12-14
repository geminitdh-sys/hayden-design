// Source: eye_tracking_project/10_gate4_attention_requirement_model/
// gate4c_design_translation/v03_native_workbench/runtime.js
// NATIVE.slotKeys, NATIVE.sourceAssets['DOC-04'], ARRANGEMENTS and nativePlan('DOC-04', 'joint').
// Slot indices are shared by all layouts: L, M1, M2, S1, S2, S3, S4, S5, S6.
export type Card = 'maneuver' | 'rot' | 'speed' | 'depth' | 'wind' | 'heading' | 'route' | 'time' | 'position'

export const cards: Card[] = [
  'maneuver', 'rot', 'speed', 'depth', 'wind', 'heading', 'route', 'time', 'position',
]

type Slot = { col: number; row: number; cs: number; rs: number }

// Zero-based 4 × 4 grid below the 64 px header of the 1920 × 1080 Figma frame.
const large = (col: number): Slot => ({ col, row: 0, cs: 2, rs: 3 })
const medium = (col: number, row: number): Slot => ({ col, row, cs: 1, rs: 2 })
const small = (col: number, row: number): Slot => ({ col, row, cs: 1, rs: 1 })

export const layouts: { name: string; slots: Slot[] }[] = [
  {
    name: '左锚并排',
    slots: [
      large(0), medium(2, 0), medium(3, 0),
      small(2, 2), small(3, 2), small(0, 3), small(1, 3), small(2, 3), small(3, 3),
    ],
  },
  {
    name: '左锚纵叠',
    slots: [
      large(0), medium(2, 0), medium(2, 2),
      small(3, 0), small(3, 1), small(3, 2), small(3, 3), small(0, 3), small(1, 3),
    ],
  },
  {
    name: '中锚双翼顶齐',
    slots: [
      large(1), medium(0, 0), medium(3, 0),
      small(0, 2), small(3, 2), small(0, 3), small(1, 3), small(2, 3), small(3, 3),
    ],
  },
  {
    name: '中锚双翼下沉',
    slots: [
      large(1), medium(0, 1), medium(3, 1),
      small(0, 0), small(3, 0), small(0, 3), small(1, 3), small(2, 3), small(3, 3),
    ],
  },
  {
    name: '右锚并排',
    slots: [
      large(2), medium(0, 0), medium(1, 0),
      small(0, 2), small(1, 2), small(0, 3), small(1, 3), small(2, 3), small(3, 3),
    ],
  },
  {
    name: '右锚纵叠',
    slots: [
      large(2), medium(1, 0), medium(1, 2),
      small(0, 0), small(0, 1), small(0, 2), small(0, 3), small(2, 3), small(3, 3),
    ],
  },
]

// The number is the suffix of the Figma master, e.g. MAN_L3 → 3, DEP_S1 → 1.
export const reference: Record<Card, number> = {
  maneuver: 3, rot: 3, speed: 1, depth: 1, wind: 2, heading: 1, route: 1, time: 2, position: 2,
}

// The native joint strategy swaps exactly MAN_L3, ROT_M3, WND_S2 and TIM_S2.
export const joint: Record<Card, number> = {
  ...reference, maneuver: 2, rot: 2, wind: 1, time: 1,
}

export type Panel = Card | 'motion'
// v07 D-B: 46927:2005. Only the left-anchored arrangement is the authored base.
export const wideCards: Panel[] = [
  'maneuver', 'rot', 'heading', 'speed', 'route', 'depth', 'time', 'wind', 'motion', 'position',
]
export const wideLayouts = ['左锚原稿', '中主锚', '右主锚'].map((name, i) => ({
  name,
  slots: [
    { col: i, row: 0, cs: 2, rs: 2 },
    medium(i === 0 ? 2 : i === 1 ? 0 : 1, 0), medium(i === 2 ? 0 : 3, 0),
    small(0, 2), small(1, 2), small(2, 2), small(3, 2),
    small(0, 3), { col: 1, row: 3, cs: 2, rs: 1 }, small(3, 3),
  ],
}))
