import type { Form } from './composition'

// Reuse the scene's ROT value at the same scale and sign convention as the
// two alternative Figma masters. No change is made to the original ring dial.
function arc(deg: number) {
  const a=deg*Math.PI/180
  return [225+180*Math.sin(a),332-180*Math.cos(a)].join(' ')
}
function curved(value:number) {
  const band=(a:number,b:number,color:string) =>
    `<path d="M${arc(a)} A180 180 0 0 ${a<b?1:0} ${arc(b)}" fill="none" stroke="${color}" stroke-width="31"/>`
  return band(-60,0,'#DDC9D2')+band(0,60,'#CCDCD9')+band(0,value,'#2768ed')+
    [-60,-30,0,30,60].map(v=>`
      <g transform="rotate(${v} 225 332)">
        <path d="M225 133v-9" stroke="#666"/>
        <text x="225" y="110" transform="rotate(${-v} 225 104)" font-size="16">${v}</text>
      </g>`).join('')
}
function straight(value:number) {
  const delta=value*390/120
  return `<defs><clipPath id="strip"><rect x="30" y="160" width="390" height="84" rx="10"/></clipPath></defs>
  <g clip-path="url(#strip)">
    <rect x="30" y="160" width="390" height="84" fill="#fff"/>
    <path fill="#DDC9D2" d="M30 188h195v56H30z"/><path fill="#CCDCD9" d="M225 188h195v56H225z"/>
    <rect x="${225+Math.min(0,delta)}" y="188" width="${Math.abs(delta)}" height="56" fill="#9fbff1"/>
    <rect x="${221+delta}" y="188" width="8" height="56" rx="4" fill="#2768ed"/>
  </g>
  <rect x="30" y="160" width="390" height="84" rx="10" stroke="#B4BEC6" fill="none"/>`+
    Array.from({length:41},(_,i)=>{
      const x=30+i*9.75
      return i%10===0?`<text x="${x}" y="150" font-size="13">${i*3-60}</text><path d="M${x} 161v25" stroke="#666"/>`:
        `<path d="M${x} 184v-${i%2===0?11:5}" stroke="#777"/>`
    }).join('')
}
export function rotationCompare(raw:string,form:Form) {
  if(form==='并重型') return raw
  const value=raw.match(/data-bound-value="([+\d.\-]+)"/)?.[1]
  const start=raw.indexOf('<g id="AOI / ROT_M2"')
  const box=raw.match(/viewBox="(.*?)"/)?.[1].split(' ').map(Number)
  if(!value || !box || start<0) return raw
  const [x,y,w,h]=box
  const numeric=form==='数字型'
  return raw.slice(0,start)+`
    <g transform="translate(${x} ${y}) scale(${w/450} ${h/472})" font-family="Inter" fill="#596369">
      <rect width="450" height="472" rx="13" fill="#E4EEF3" stroke="#CBD5DB"/>
      <text x="17" y="28" font-size="16" font-weight="bold" letter-spacing="1.3">ROT</text>
      <g text-anchor="middle">
        ${numeric?curved(+value):straight(+value)}
        <g transform="translate(${numeric?'225 280':'169 301'})">
          <rect x="${numeric?-88:-75}" y="${numeric?-38:-23}" rx="9" width="${numeric?176:150}" height="${numeric?83:46}" fill="#f7f7f7"/>
          <text x="-19" y="12" font-size="34" font-weight="600" data-bound-value="${value}" fill="#1D1E1F">${value}</text>
          <text x="49" y="6" font-size="13">°/min</text>
          <g transform="translate(${numeric?'0 53':'130 0'})">
            <rect x="${numeric?-88:-55}" y="-18" width="${numeric?176:110}" height="36" rx="6" fill="#D9D9D9"/>
            <text font-size="17" y="6" x="-7">ROT 1</text><path d="M26 -4h13l-6 8z"/>
          </g>
        </g>
      </g>
      <text x="17" y="459" font-size="12">PORT (−)　|　(+) STBD</text>
    </g></svg>`
}
