import { cards, joint, reference, wideCards, layouts, wideLayouts, type Panel } from './docking'
import { guidance, panelNames, type Settings, type Scene, type Template } from './studio'
import {origins} from './provenance.json'
import models from './models.json'

export type Size = 'L'|'M'|'S'|'wide'|'strip'
export type Form = '图形型'|'并重型'|'数字型'
type Layout = typeof layouts[number]
type Slot = Layout['slots'][number]
export interface Cell {
  card: Panel
  slot: Slot
  size: Size
  key: string
  preferred: string
  form: Form
  native?: string
  dimensions: [number,number]
}

export const families: Record<Panel, string> = {
  maneuver:'Maneuvering',rot:'ROT',heading:'Heading',speed:'Speed',route:'Route',depth:'Depth',
  time:'Time',wind:'Wind',motion:'Local Motion',position:'Position',
}
const nav: Panel[] = ['heading','speed','route','rot','maneuver','wind','depth','time','position']
const port: Panel[] = ['speed','rot','heading','route','maneuver','depth','wind','time','position']
const genericPort: Panel[] = ['heading','rot','speed','wind','route','depth','maneuver','time','position']
const names = ['主区靠左','主区居中','主区靠右']
export const sizes = { L:'大号', M:'中号', S:'小号', wide:'宽版', strip:'横条' }
export const defaultKeys: Record<Scene, Partial<Record<Panel,string>>> = {
  docking: origins,
  navigation: {
    heading:'Heading_L2', speed:'Speed_M2', route:'Route_M1', rot:'ROT_S1', maneuver:'Maneuvering_S2',
    wind:'Wind_S1', depth:'Depth_S1', time:'Time_S1', position:'Position_S2',
  },
  harbor: {
    speed:'Speed_M1', rot:'ROT_M2', heading:'Heading_S1', route:'Route_S1', maneuver:'Maneuvering_S1',
    depth:'Depth_S1', wind:'Wind_S1', time:'Time_S1', position:'Position_S2',
  },
}

export const recommended = (s: Settings) => s.template==='scene' || s.template==='sample'
export const wide = (s: Settings) => s.scene==='docking' && recommended(s)
export const harbor = (s: Settings) => s.scene==='harbor' && recommended(s)
export const templatesFor = (scene: Scene): Template[] => scene==='docking'
  ? ['scene','joint','graphic','slim','sample'] : ['scene','joint','graphic']

// 8 half-columns allow the two port instruments to share 3/4 of the stage equally.
const portLayouts: Layout[] = names.map((_,i) => {
  const col = i === 2 ? 0 : 6
  return {name:['航速靠左','航速居中','航速靠右'][i],slots:[
    {col:[0,3,5][i],row:0,cs:3,rs:3}, {col:[3,0,2][i],row:0,cs:3,rs:3},
    ...[0,1,2].map(row=>({col,row,cs:2,rs:1})),
    ...[0,2,4,6].map(col=>({col,row:3,cs:2,rs:1})),
  ]}
})
const standardLayouts = wideLayouts.map((l,i)=>({...l,name:names[i]}))
const gridLayouts = layouts.map((l,i)=>({...l,name:['左侧并排','左侧纵叠','居中对齐','居中错落','右侧并排','右侧纵叠'][i]}))
export function arrangements(s: Settings) { return wide(s)?standardLayouts:harbor(s)?portLayouts:gridLayouts }

export function choices(size:Size): Form[] {
  return size==='S'?['数字型','图形型']:['数字型','并重型','图形型']
}
export function formOf(key:string): Form {
  if(key===origins.maneuver) return '图形型'
  if(key===origins.motion) return '数字型'
  // Component dictionary, representation_type_by_size. Small slots have no third master.
  return key.endsWith('1')?'数字型':key.endsWith('3')||key.endsWith('S2')?'图形型':'并重型'
}
export function modelLabel(card:Panel,form:Form) { return families[card]+'_'+form }
export function masterFor(card:Panel,size:Size,form:Form) {
  if(size==='wide'||size==='strip')return origins[card]
  return families[card]+'_'+size+(choices(size).indexOf(form)+1)
}
export function explanation(cell:Cell, form:Form) {
  if (cell.size==='wide' && form!=='图形型') return form==='数字型'?'三个测点分行，用大数字比较速度':'并排显示方向箭头与各测点速度'
  if (cell.size==='strip' && form!=='数字型') return form==='图形型'?'放大各测点的方向箭头，保留速度':'并列方向和读数，逐点比较局部运动'
  if (cell.native==='experiment/heading' && form==='并重型') return '两组读数居中，外围保留方向箭头和刻度'
  if (cell.native?.endsWith('/depth') && form==='数字型')return '左侧水深线标示当前深度，右侧显示读数'
  return models[masterFor(cell.card,cell.size,form) as keyof typeof models]
}
export const extended = (cell:Cell,form:Form) => (cell.size==='wide'||cell.size==='strip') && form!==formOf(cell.preferred)
export function sameValues(cell:Cell) {
  return cell.size==='wide'||cell.size==='strip'||[
    'navigation/heading','experiment/heading','experiment/rot','harbor/rot','harbor/speed','navigation/speed',
  ].includes(cell.native??'')
}
export function assemble(s:Settings): Cell[] {
  const scene = s.scene
  const slotList = arrangements(s)[s.layout].slots
  const order = s.order ?? (wide(s)? wideCards : harbor(s)?port : scene==='navigation'?nav : scene==='harbor'?genericPort:cards)
  return order.map((card,i) => {
    const slot = slotList[i]
    const size:Size = card==='motion'?'strip':wide(s)&&card==='maneuver'?'wide':
      slot.rs===3&&!harbor(s)?'L':slot.rs>=2?'M':'S'
    const dimensions: [number,number] = size==='wide'?[924,472]:size==='strip'?[924,224]:size==='L'?[924,720]:
      size==='M'?harbor(s)?[687,720]:[450,472]:[450,224]
    const base = defaultKeys[scene][card]
    let preferred = base!
    if (size!=='wide'&&size!=='strip'&&card!=='motion') {
      if(!recommended(s)&&scene==='docking'){
        const suffix=(s.template==='graphic'?reference:joint)[card]
        preferred=masterFor(card,size,choices(size)[suffix-1]??choices(size)[0])
      } else if(s.template==='graphic') preferred=masterFor(card,size,'图形型')
      else if(!base?.includes('_'+size))preferred=masterFor(card,size,size==='S'?'数字型':'并重型')
    }
    const selected = s.models[card] as Form|undefined
    const form = selected && choices(size).includes(selected) ? selected : formOf(preferred)
    const key = masterFor(card,size,form)
    const native = (recommended(s) && preferred===base)
      ? (scene==='docking' ? (s.template==='sample'?'v07':'experiment') : scene)+'/'+card : undefined
    return {card,slot,size,key,preferred,form,native,dimensions}
  })
}
export function canExchange(a:Cell,b:Cell,s:Settings) {
  if (a.card===b.card || !['L','M','S'].includes(a.size) || !['L','M','S'].includes(b.size)) return false
  const fits=(cell:Cell,size:Size) => {
    if (s.scene==='docking' && cell.card==='maneuver' && size==='S')return false
    return masterFor(cell.card,size,'数字型') in models
  }
  return fits(a,b.size)&&fits(b,a.size)
}
export function primary(s:Settings, cells:Cell[]) {
  return cells.find(c=>c.card===s.changedCard) ?? cells.find(c=>c.card===guidance[s.scene].pair[0])!
}
export function emphasis(cell:Cell,s:Settings) {
  return s.level==='任务区' ? guidance[s.scene].pair.some(c=>c===cell.card) :
    s.level==='主次区' ? cell.size!=='S'&&cell.size!=='strip' :
    s.level==='主区' ? cell.size==='wide'||cell.size==='L'||(harbor(s)&&cell.slot===arrangements(s)[s.layout].slots[0]) : false
}
export const nameOf = (c:Cell) => c.card==='maneuver'&&c.size==='S'?'主机':panelNames[c.card]
