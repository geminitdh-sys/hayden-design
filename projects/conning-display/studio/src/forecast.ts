import { assemble, emphasis, nameOf, type Cell } from './composition'
import { guidance, initial, relation, type Scene, type Settings, type Task } from './studio'
import type { Panel } from './docking'
import { contrasts } from './evidence'

export const scanDuration = 1000

// Restore the scene's studied layout. Cue granularity and post-answer guidance
// are design recommendations, not the result of a joint optimization.
export function recommendation(scene: Scene, task: Task): Settings {
  return {
    ...initial(scene), task, order: undefined, changedCard: undefined,
    hint: task === '读取航速' || task === '依次读取' ? '字段' : '面板',
    scan: true,
  }
}

type Direction = 'up' | 'flat' | 'down'
type Trend = { direction: Direction; label: string; note?: string; detail?: string }
export type Forecast = ReturnType<typeof evaluate>

function trend(direction: Direction, label: string, note?: string, detail?: string): Trend {
  return { direction, label, note, detail }
}

// Compare logical slots, independent of browser zoom, gap, or animation phase.
// Corner contact alone does not constitute adjacency.
function neighbors(a: Cell['slot'], b: Cell['slot']) {
  const x = Math.min(a.col+a.cs,b.col+b.cs)-Math.max(a.col,b.col)
  const y = Math.min(a.row+a.rs,b.row+b.rs)-Math.max(a.row,b.row)
  return (x === 0 && y > 0) || (x > 0 && y === 0)
}

const relationSubjects = {
  navigation: '航向与航速', harbor: '左舷主机与转向率', docking: '局部运动与转向率',
}

export function evaluate(s: Settings, cells: Cell[]) {
  const { scene, task, hint, scan, level, gap } = s
  const plan = recommendation(scene,task)
  const reference = assemble(plan)
  const find = (card: Panel) => cells.find(c => c.card === card)!
  const [from,to] = relation(scene)
  const adjacent = neighbors(find(from).slot,find(to).slot)
  const sequential = task === '依次读取'
  const single = task === '读取航速'
  const reading = task === '对照读数'
  const monitoring = task === '监测水深'
  const target = single ? 'speed' : monitoring ? 'depth' : from
  const cues = hint !== '关闭'
  const panel = hint === '面板'
  const compact = gap !== '24px'
  const tunnel = cues && !scan
  const lost = sequential && panel
  const rotRisk = scene === 'docking' && !adjacent && !emphasis(find('rot'),s)
  const accelerated = cues || level === '任务区' || level === '主次区' || emphasis(find(target),s)
  const early = single && panel && scene !== 'docking'
    ? trend('up','加速定位','首击耗时 −26.4%',contrasts.click)
    : accelerated ? trend('up','加速定位') : trend('flat','依赖空间记忆')

  function coverage(): Trend {
    if (lost) return scene === 'docking'
      ? trend('down','易发顺序迷失','覆盖 −20.6 个百分点',contrasts.sequence)
      : trend('down','易发顺序迷失')
    if (sequential) return cues ? trend('up','步骤清晰推进',guidance[scene].steps.join(' → ')) : trend('flat','需记忆步骤')
    if (reading) {
      if (!adjacent) return trend('down','跨区联读费力')
      if (panel) return trend('up',compact ? '联读覆盖增强' : '联读定位增强','正确率 +15.7 个百分点',contrasts.relation)
      return cues ? trend('flat','逐项核对') : trend('flat','自主联读')
    }
    return trend('flat',single ? '单字段读取' : '独立监测')
  }

  const depth = scan
    ? trend('up','回扫受保护',monitoring ? '持续关注水深' : '主答后 1 s 引导')
    : tunnel
      ? trend('down','注意隧道风险',panel ? '命中率 −12.9 个百分点' : undefined,panel ? contrasts.depth : undefined)
      : trend('flat','自主回扫')

  const sameLayout = reference.length === cells.length && reference.every(({card,slot}) => {
    const actual = find(card).slot
    return slot.col === actual.col && slot.row === actual.row && slot.cs === actual.cs && slot.rs === actual.rs
  })
  const targetSize = find(target).size === reference.find(c => c.card === target)!.size
  const mismatches = cells.filter(c => c.form !== reference.find(r => r.card === c.card)?.form)
  const changed = mismatches.find(c => c.card === target || (reading && c.card === to)) ?? mismatches[0]
  const sameLevel = cells.every(c => emphasis(c,s) === emphasis(c,plan))
  // Equal-weight, transparent checklist. Risks take precedence over the count.
  const checks: [string,boolean][] = [
    ['情景布局',sameLayout], reading ? ['联读组件相邻',adjacent] : ['目标组件尺寸',targetSize],
    ['实验间距',gap === plan.gap], ['组件表征',!changed], ['任务区突出',sameLevel],
    ['注意提示开启',cues], ['提示粒度',hint === plan.hint], ['水深回扫',scan],
  ]
  const matched = checks.filter(([,ok]) => ok).length
  const score = Math.round(100*matched/checks.length)
  const risk = lost || tunnel || (reading && rotRisk)
  const grade = risk ? '存在漏看风险' :
    matched < 7 || hint !== plan.hint || (reading && !adjacent) ? '存在权衡' : '高适配'
  const subject = relationSubjects[scene]
  const steps = guidance[scene].steps.join(' → ')

  function diagnose() {
    if (lost && tunnel) return '面板未标明先后，主答后也容易漏看水深，建议切换为【字段】并开启水深回扫。'
    if (lost) return '面板只标出区域，无法区分 ' + steps + ' 的先后，建议改用【字段】提示。'
    if (tunnel) return '主任务提示可能诱发注意隧道，延迟发现水深变化，建议开启【提交后水深回扫】。'
    if (reading && rotRisk) return '转向率远离操纵区且未突出，早期容易漏看，建议将两者相邻放置并突出【任务区】。'
    if (!cues) return (accelerated ? '层级能引导视线，但仍需自行查找读数' : '缺少定位线索，查找读数依赖空间记忆') +
      '，建议开启【' + plan.hint + '】提示' + (scan ? '。' : '并恢复水深回扫。')
    if (reading && !adjacent) return subject + '分隔较远，往返核对需要跨区搜索，建议让两者相邻。'
    if (hint !== plan.hint) {
      if (single) return '面板能引向航速区，但容易混淆对地与对水速度，建议用【字段】直接标出 SOG。'
      if (reading) return '逐项提示容易把联读拆成两步，建议用【面板】提示同时关注' + subject + '。'
      return '监测水深要兼看读数与变化，建议用【面板】提示保留整个水深区。'
    }
    if (!sameLayout) return '组件换位后需要重新定位' + (reading ? subject : nameOf(find(target))) + '，建议恢复情景布局，保持回看位置稳定。'
    if (changed) {
      const focus = { 图形型:'突出图形线索', 并重型:'兼顾图形与数值', 数字型:'突出精确读数' }[changed.form]
      const preferred = reference.find(c => c.card === changed.card)!.form
      const action = reading ? '能否快速交叉核对' : sequential ? '能否按顺序读完两项' : '能否快速找到目标读数'
      return nameOf(changed) + focus + '，建议与推荐的' + preferred + '对比，检查' + action + '。'
    }
    if (!sameLevel) return level === '等重'
      ? '仪表等重时，提示撤去后缺少视觉锚点，建议突出【任务区】以便回看。'
      : '当前层级与情景重点不完全一致，建议突出【任务区】，减少次要读数对视线的牵引。'
    if (compact) return (gap === '8px' ? '8 px 间距压缩了留白' : '16 px 间距让组件更紧凑') +
      (reading ? '，便于联读，但要留意相邻刻度是否容易混淆。' : '，若相邻读数容易混淆，建议回到 24 px。')
    if (sequential) return '字段提示按 ' + steps + ' 逐步引导，读完后提醒回看水深，减少遗漏。'
    if (single) return '字段提示直接标出对地速度 SOG，减少与对水速度的混淆，读完后引导回看水深。'
    if (monitoring) return '面板提示突出整个水深区，便于同时关注读数和变化，建议保留当前提示。'
    return subject + '相邻，面板提示有助于快速定位和交叉核对，主答后引导回看水深。'
  }

  return { trends: { early, coverage: coverage(), depth }, score, grade, checks, matched,
    diagnosis: diagnose(), risks: { depth: tunnel, rot: rotRisk } }
}
