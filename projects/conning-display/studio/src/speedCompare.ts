import harbor from './harbor/speed.svg?raw'
import navigation from './navigation/speed.svg?raw'

type Form = '数字型' | '并重型' | '图形型'

// Both exports draw each value twice for contrast. Read one bound value per
// field, even when SOG and STW are identical, and keep its decimal precision.
function readings(svg: string) {
  const values = svg.matchAll(/<g id="value-actual(?:_2)?">\s*<text [^>]*data-bound-value="(\d+(?:\.\d+)?)"/g)
  return Array.from(values, match => match[1])
}

// The original 0–20 kn scales both sweep clockwise from 135° through 270°.
// Only reuse their dial layers, never the other scene's readings or sources.
const small = harbor.slice(harbor.indexOf('<g id="Speedometer M">'), harbor.indexOf('<g id="Frame 2200">'))
  .replace(/ clip-path="url\(#clip3_46927_799\)"/, '')
const large = navigation.slice(navigation.indexOf('<g id="radial-bar-component">'), navigation.indexOf('<g id="container-data">'))
const originalSog = Number(readings(harbor)[0])

function arc(sweep: number, x: number, y: number, radius: number, width: number) {
  const radians = sweep * Math.PI / 180
  return `<path id="bar-shape" transform="translate(${x} ${y}) rotate(135)"
    d="M${radius} 0 A${radius} ${radius} 0 ${sweep > 180 ? 1 : 0} 1 ${radius * Math.cos(radians)} ${radius * Math.sin(radians)}"
    stroke="#2768ED" stroke-width="${width}" fill="none"/>`
}

function dial(form: Form, sog: number) {
  const sweep = Math.min(20, sog) * 13.5
  if (form === '并重型') {
    const face = large.replace(/<g id="bar">[\s\S]*?(?=<g id="alert-zones">)/, arc(sweep, 249, 371, 155.4, 21.3))
    return `<g transform="translate(-24 -88)">${face}</g>`
  }

  const graphic = form === '图形型'
  const face = graphic
    ? small.replace(/<g id="current"[\s\S]*?<\/g>\s*<\/g>\s*<\/g>/, '')
        .replace('<g id="alert-zones">', arc(sweep, 367.5, 374.017, 135.5, 17.2) + '$&')
        .replace('id="Frame 2194"', 'id="Frame 2194" transform="translate(0 -24.407)"')
    // Calibrate against the exported arrow's actual rotation and pivot.
    : small.replace(/id="current" transform="rotate\(([\d.]+)/, (_, angle) =>
        `id="current" transform="rotate(${Number(angle) + sweep - originalSog * 13.5}`)
  return `${graphic ? '<rect x="97" y="59" width="256" height="256" rx="44" fill="#F5F5F5"/>' : ''}
    <g transform="translate(225 187) scale(${472 / 720}) translate(-367.5 -374.017)">${face}</g>`
}

export function speedCompare(raw: string, form: Form): string {
  const enlarged = raw.includes('id="AOI / Speed_M1"')
  if (form === (enlarged ? '数字型' : '并重型')) return raw

  const start = raw.indexOf('<g id="Frame 2300"')
  const values = readings(raw)
  const sources = Array.from(raw.matchAll(/<text id="text-source(?:_2)?"[^>]*><tspan [^>]*>([^<]+)<\/tspan>/g), m => m[1])
  if (start < 0 || values.length !== 2 || sources.length !== 2) return raw

  // Use the 450 × 472 master coordinates shared with the SOG focus boxes.
  const balanced = form === '并重型'
  const numeric = form === '数字型'
  const middle = balanced ? 283 : 385
  const scale = enlarged ? `scale(${687 / 450} ${720 / 472})` : ''
  const header = raw.slice(0, start).replace(/AOI \/ Speed_M[12]/, 'AOI / Speed_M' + (numeric ? 1 : balanced ? 2 : 3))
  return header + `
    <g transform="translate(24 88) ${scale}" font-family="Inter" style="font-variant-numeric:tabular-nums">
      ${dial(form, Number(values[0]))}
      <g transform="translate(0 ${middle})" font-size="16" fill="#666">
        ${form === '图形型' ? '' : `<rect x="${numeric ? 64 : 113}" y="-58" width="${numeric ? 322 : 224}" height="116" rx="24" fill="white"/>`}
        <path d="M113 0H337" stroke="#C2C2C2" stroke-width="2"/>
        ${values.map((value, i) => `
          <g transform="translate(0 ${i ? 29 : -29})">
            <text x="198" y="12" text-anchor="end" font-weight="600" font-size="${numeric ? 32 : 36}"
              fill="#1D1E1F" data-bound-value="${value}">${value}</text>
            <text x="210" y="-3">${i ? 'STW' : 'SOG'}</text>
            <text x="210" y="13" font-size="12">kn</text>
            <path d="M268 -14V14" stroke="black" stroke-opacity=".08"/>
            <text x="281" y="6">${sources[i]}</text>
          </g>`).join('')}
      </g>
    </g></g></svg>`
}
