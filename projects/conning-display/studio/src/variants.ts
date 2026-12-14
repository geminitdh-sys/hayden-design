import type { Cell, Form } from './composition'
import { formOf, masterFor, sameValues } from './composition'
import { wideVariant } from './wideVariants'
import { headingCompare, largeHeadingCompare } from './headingCompare'
import { rotationCompare } from './rotationCompare'
import { speedCompare } from './speedCompare'
import instrumentStyle from './assets/instrument-style.txt?raw'

const png = import.meta.glob<string>('./figma/*.png', { eager: true, import: 'default' })
const images = import.meta.glob<string>(['./experiment/*.svg','./v07/*.svg','./navigation/*.svg','./harbor/*.svg'], {
  eager: true, query: '?raw', import: 'default',
})
const cache = new Map<string,string>()

export function asset(cell:Cell, form:Form=cell.form, clear=false) {
  const {native,card,size}=cell
  const key = masterFor(card,size,form)
  if(!native || (form!==formOf(cell.preferred) && !sameValues(cell))) {
    return png['./figma/'+key+'.png']
  }
  const tag = [native,form,clear].join('-')
  if (!cache.has(tag)) {
    // SVG images are isolated documents. Each needs its own copy of the same
    // embedded typeface and license, but the browser only downloads it once.
    const source = images['./'+native+'.svg']
    let svg = source.replace(/^<svg[^>]*>/, tag => tag + instrumentStyle)
    if ((size==='wide'||size==='strip') && (card==='maneuver'||card==='motion')) {
      svg = wideVariant(svg,card,form,native.startsWith('v07/'))
    } else if (sameValues(cell)) {
      if(card==='heading')svg=size==='L'?largeHeadingCompare(svg,form):headingCompare(svg,form)
      if(card==='rot')svg=rotationCompare(svg,form)
      if(card==='speed')svg=speedCompare(svg,form)
    }
    // Leave the ROT track, scales and pointers untouched.
    if (clear) svg = svg.replace(/(<rect\b[^>]*\bfill=")#(?:E4EEF3|EAEAEA)"/, '$1none"')
    cache.set(tag, 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg))
  }
  return cache.get(tag)!
}

type Box = [number,number,number,number]
type Fields = Record<string,Box>
const fields: Record<string, Fields> = {
  Maneuvering_M3_Wide: { LOCAL:[574,62,331,362], BOW:[687,149,224,68], LONG:[687,227,224,68] },
  Maneuvering_M1: {BOW:[159,63,86,84],LONG:[245,63,84,84],RPM:[16,190,98,42],SET:[23,229,180,30]},
  Maneuvering_M2: {BOW:[160,49,87,111],LONG:[246,49,86,111],RPM:[21,200,65,65],SET:[83,206,132,42]},
  Maneuvering_M3: {BOW:[324,141,104,64],LONG:[324,209,104,64],RPM:[20,229,86,61],SET:[87,146,40,50]},
  Maneuvering_S1: {RPM:[22,72,107,36],SET:[22,108,183,26]},
  Maneuvering_S2: {RPM:[74,75,66,61],SET:[135,52,54,35]},
  Heading_L1: { HDG:[39,67,279,117], COG:[606,67,279,117] },
  Heading_L2: { HDG:[337,301,236,78],COG:[337,407,236,78] },
  Heading_L3: { HDG:[585,169,271,124], COG:[585,388,271,118] },
  Heading_M1: {HDG:[86,54,135,78],COG:[224,54,135,78]},
  Heading_M2: {HDG:[155,181,140,74],COG:[155,260,140,70]},
  Heading_M3: {HDG:[115,379,110,65],COG:[226,379,110,65]},
  Heading_S1: {HDG:[190,53,113,61],COG:[190,120,113,61]},
  Heading_S2: {HDG:[193,64,87,54],COG:[193,120,87,54]},
  Maneuvering_L1: { BOW: [316, 283, 92, 72], LONG: [414, 283, 92, 72] },
  Maneuvering_L2: { BOW: [742, 344, 106, 72], LONG: [742, 257, 106, 72] },
  Maneuvering_L3: { BOW: [565, 95, 292, 124], LONG: [565, 313, 292, 124] },
  Speed_M1: { SOG: [120, 328, 142, 52] },
  Speed_M2: { SOG: [120, 224, 142, 56] },
  Speed_M3: { SOG: [120, 325, 142, 57] },
  Speed_S1: { SOG: [144, 59, 114, 54] },
  Speed_S2: { SOG: [122, 86, 82, 65] },
}

export function locations(cell:Cell) {
  const map = fields[cell.key] ?? {}
  // The enlarged harbor dials keep the proportions of their medium-size masters.
  const width=cell.dimensions[0]===687 ? 450 : cell.dimensions[0]
  const height=cell.dimensions[0]===687 ? 472 : cell.dimensions[1]
  return {map,width,height}
}
