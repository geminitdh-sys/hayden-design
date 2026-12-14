import formalShip from './experiment/maneuver.svg?raw'
import sampleShip from './v07/maneuver.svg?raw'

const stations = [
  { name: 'BOW', axis: 'transverse', caption: 'Bow measurement point', arrows: [[8, 0], [9, 180]] },
  { name: 'LONG', axis: 'longitudinal', caption: 'Longitudinal component', arrows: [[12, -90], [13, 90]] },
  { name: 'STERN', axis: 'transverse', caption: 'Stern measurement point', arrows: [[10, 0], [11, 180]] },
] as const

// The ribbon carries no directional metadata. Read the highlighted arrows on
// the matching ship, including the v07 sample whose numbers are unsigned.
function direction(ship: string, index: number) {
  return stations[index].arrows.find(([id]) =>
    new RegExp(`<path id="Arrow_${id}"[^>]*fill="#166CE4"`).test(ship)
  )?.[1]
}

function arrow(x: number, y: number, angle: number, large = false) {
  // All directions have equal length. Magnitude is encoded only by the value.
  return `<path d="M-20 -7 H1 V-17 L21 0 1 17 V7 H-20 Z"
    transform="translate(${x} ${y}) rotate(${angle}) scale(${large ? 1.52 : 1})"
    stroke="#166CE4" stroke-width="${large ? 2.6 : 1.5}" stroke-linejoin="round"
    fill="${large ? '#F6FAFE' : '#166CE4'}"/>`
}

function row(index: number, value: string, angle: number, balanced: boolean) {
  const y = 183 + index * 78
  return `<g transform="translate(0 ${y})">
    ${index ? '<path d="M594 -39H886" stroke="#BFCBD2"/>' : ''}
    <text x="596" y="7" font-size="20" font-weight="500">${stations[index].name}</text>
    ${balanced ? arrow(720, 0, angle) : ''}
    <text x="849" y="${balanced ? 12 : 16}" text-anchor="end"
      fill="#1D1E1F" font-size="${balanced ? 34 : 46}" font-weight="600">${value}</text>
    <text x="859" y="7" font-size="18">kn</text>
  </g>`
}

function column(index: number, value: string, angle: number, balanced: boolean) {
  const { name, axis, caption } = stations[index]
  return `<g transform="translate(${298 + index * 236} 0)" text-anchor="middle">
    <text y="40" font-size="16" font-weight="500">${name} · ${axis}</text>
    ${balanced ? arrow(-75, 100, angle) : arrow(0, 88, angle, true)}
    <text x="${balanced ? 26 : 0}" y="${balanced ? 112 : 155}" fill="#1C292F"
      font-size="${balanced ? 36 : 28}" font-weight="600">${value}<tspan dx="7" font-size="18" font-weight="500">kn</tspan></text>
    <text y="${balanced ? 165 : 188}" font-size="15">${caption}</text>
  </g>`
}

/** Alternate P3 encodings within the two original D-B frames. */
export function wideVariant(
  raw: string, card: 'maneuver' | 'motion', form: '数字型' | '并重型' | '图形型', sample: boolean,
): string {
  const main = card === 'maneuver'
  if (form === (main ? '图形型' : '数字型')) return raw

  // Keep the original definitions, clip paths, title, separators and other
  // instrument groups intact. The final closing group belongs to the frame.
  const start = raw.indexOf(main ? '<g id="Existing local-motion ship' : '<g id="BOW ')
  const end = main ? raw.indexOf('<path id="Vector 7"', start) : raw.lastIndexOf('</g>')
  if (start < 0 || end <= start) return raw

  const spans = raw.slice(start, end).matchAll(/<tspan\b[^>]*>([+-]?\d+(?:\.\d+)?)(?: kn)?<\/tspan>/g)
  // The ship uses two text layers per value (foreground and shadow).
  const values = Array.from(spans, m => m[1]).filter((_, i) => !main || i % 2 === 0)
  if (values.length !== stations.length) return raw

  const ship = main ? raw : sample ? sampleShip : formalShip
  const render = main ? row : column
  const parts: string[] = []
  for (const [i, value] of values.entries()) {
    const angle = direction(ship, i)
    if (angle === undefined) return raw
    parts.push(render(i, value, angle, form === '并重型'))
  }
  const group = `<g transform="translate(${main ? '24 88' : '498 832'})" fill="#52626C"
    font-family="Inter" style="font-variant-numeric:tabular-nums">${parts.join('')}</g>`
  return raw.slice(0, start) + group + raw.slice(end)
}
