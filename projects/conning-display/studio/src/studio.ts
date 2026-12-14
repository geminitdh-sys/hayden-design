import type { Panel } from './docking'

export const scenes = ['navigation', 'harbor', 'docking'] as const
export type Scene = typeof scenes[number]
export const sceneName = { navigation: '航行', harbor: '进港', docking: '靠泊' }
export const tasks = ['读取航速', '对照读数', '依次读取', '监测水深'] as const
export const hints = ['关闭', '面板', '字段'] as const
export const levels = ['等重', '主区', '主次区', '任务区'] as const
export const spacing = ['8px', '16px', '24px'] as const
export const angles = { '8px': '0.18°', '16px': '0.36°', '24px': '0.54°' }
export const templates = {
  scene: '情景推荐', joint: '三栏联读', graphic: '图形优先', slim: '精简仪表', sample: '通用示例',
} as const
export type Template = keyof typeof templates
export type Task = typeof tasks[number]
export interface Settings {
  scene: Scene
  template: Template
  task: Task
  layout: number
  gap: typeof spacing[number]
  level: typeof levels[number]
  hint: typeof hints[number]
  scan: boolean
  models: Partial<Record<Panel,string>>
  order?: Panel[]
  changedCard?: Panel
}
export type Update = (patch: Partial<Settings>) => void
export type Sheet = Panel | 'catalog' | 'layouts' | 'evidence'
export type Phase = 'idle' | 'start' | 'move' | 'target' | 'scan'
export const duration = 3000
export function initial(scene: Scene, template: Template = 'scene'): Settings {
  const custom = ['graphic','slim','joint'].includes(template)
  return {
    scene, template, layout: custom || scene === 'navigation' ? 2 : 0, task: '对照读数',
    gap: custom ? '16px' : '24px', hint: template === 'sample' ? '关闭' : '面板',
    level: custom ? '主次区' : '任务区', scan: true, models:{},
  }
}

export const guidance = {
  docking: {
    lead:'让操纵与转向率相邻，在底部横条复核三个测点的速度。',
    pair:['maneuver','rot'], related:'测点与转向', sequence:'纵向 → 船艏', steps:['LONG','BOW'],
  },
  navigation: {
    lead:'将罗盘与航速相邻放置，方便核对两种角度与两种速度。',
    pair:['heading','speed'], related:'航向与航速', sequence:'艏向 → 航迹向', steps:['HDG','COG'],
  },
  harbor: {
    lead:'并排放大航速和转向率，留出邻近位置查看左舷主机转速。',
    pair:['speed','rot'], related:'主机与转向', sequence:'转速 → 设定值', steps:['RPM','SET'],
  },
} as const
export function relation(scene: Scene): readonly [Panel,Panel] {
  return scene === 'harbor' ? ['maneuver','rot'] : guidance[scene].pair
}
export function taskLabels(scene: Scene) {
  return [tasks[0],guidance[scene].related,guidance[scene].sequence,tasks[3]]
}
export const panelNames: Record<Panel,string> = {
  maneuver:'操纵与推进', rot:'转向率', speed:'航速', heading:'航向', route:'航线与自动舵',
  depth:'水深', wind:'风速与风向', time:'时间', position:'船位', motion:'局部运动',
}
