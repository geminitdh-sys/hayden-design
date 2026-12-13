import { t } from './language.js'

export let intents, views, times, levels
export function localizeModel() {
  intents = [
    { name: 'Sanctuary', label: t('静谧修复', 'Sanctuary'), status: t('低耗巡航 · 外界信息已静默', 'Low power · Notifications muted') },
    { name: 'Synthesis', label: t('深度共创', 'Synthesis'), status: t('空间算力已接入，思维拓扑已展开', 'Shared workspace · Thought map active') },
    { name: 'Autonomous Care', label: t('自主维护', 'Care'), status: t('空气微粒重构中', 'Filtering airborne particles') },
  ]
  views = t(['空间全景', '材质微距', '协作俯瞰', '仰望天穹'], ['Room', 'Macro', 'Overhead', 'Skyward'])
  times = t(['晨雾', '黄金落日', '极夜星空'], ['Morning mist', 'Golden hour', 'Polar night'])
  levels = t(['静默观察', '协同', '完全自主'], ['Observer', 'Co-pilot', 'Autonomous'])
}
localizeModel()
export const createModel = () => ({
  intent: 0,
  autonomy: 0.5,
  order: 0,
  overview: false,
  view: 0,
  roof: false,
  period: 0,
  privacy: false,
  travel: 0,
  aperture: 0,
  frost: 0,
  weatherProgress: 1,
  careTime: 0,
  docked: true,
})
// A reversible motor. Easing is applied to the synchronized mechanisms in roof.js.
export function advanceRoof(position, open, dt) {
  return Math.max(0, Math.min(1, position + ((open ? 1 : -1) * dt) / 4.25))
}
export const level = (n) => levels[Math.round(n * 2)]
export const fleetSize = (n) => (n >= 0.5 ? 3 : 2)
// Normalized proxy for the fraction of dispersed particles already captured.
// Replenishment continues during cleaning. It is not a physical entropy reading.
export function nextOrder(order, dt, intent, autonomy) {
  const capture = intent === 2 ? 0.17 * autonomy : 0
  const rate = capture + 0.061
  const steady = capture / rate
  return steady + (order - steady) * Math.exp(-rate * dt)
}
export function readout(model, touching) {
  const { intent, autonomy } = model
  if (touching) return t('已感知靠近，表面正在响应', 'Presence sensed · Surface responding')
  const count = fleetSize(autonomy)
  if (intent === 2) {
    if (!autonomy) return t('仅观察 · 2 台巡检中，微粒重构已暂停', '2 drones observing · Filtration paused')
    const drop = Math.round((model.order ?? 0) * 100)
    return t(`${count} 台协作 · 空气微粒重构 · 环境熵 −${drop}%`, `${count} drones filtering · Entropy −${drop}%`)
  }
  if (model.overview) return t(`${count} 台微型机器人 · 巡检路径已显现`, `${count} drones · Patrol paths visible`)
  return intents[intent].status
}
