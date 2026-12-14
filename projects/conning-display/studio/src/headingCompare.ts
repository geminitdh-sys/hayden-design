type Form = '数字型' | '并重型' | '图形型'

// The C04 dial, tick marks, setpoint and both needles share this pivot in
// the 1920 × 1080 artwork. Keep all original rotations inside one transform.
const centerDial = 'translate(-1671 -387.441)'

function readout(value: string, x: number, y: number, size: number) {
  return `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}"
    font-weight="600" fill="#1D1E1F" data-bound-value="${value}">${value}<tspan
    dx="2" dy="-${Math.round(size * .39)}" fill="#666" font-size="${Math.max(14, Math.round(size / 3))}">°</tspan></text>`
}

// The upper portion of each block matches the field bounds in variants.ts.
// Source labels sit below the field, outside its attention cue.
function largeField(value: string, name: 'HDG' | 'COG', side: boolean) {
  const second = name === 'COG'
  const x = side ? 585 : second ? 606 : 39
  const y = side ? second ? 388 : 169 : 67
  const width = side ? 271 : 279
  const height = side ? second ? 118 : 124 : 117
  const source = second ? 'GPS 1' : 'GYRO 1'
  const cx = width / 2
  return `<g transform="translate(${x} ${y})">
    ${side
      ? `<rect width="${width}" height="${height + 67}" rx="30" fill="none" stroke="#BFBFBF" stroke-width="2"/>`
      : `<rect width="${width}" height="${height + 51}" rx="26" fill="#F6F6F6"/>`}
    ${readout(value, cx - 27, height / 2 + 19, side ? 54 : 58)}
    <text x="${cx + 67}" y="${height / 2 + 16}" font-size="21" fill="#666">${name}</text>
    <g transform="translate(${cx} ${height + 26})">
      <rect x="${side ? -65 : -cx}" y="-26" width="${side ? 130 : width}"
        height="52" rx="${side ? 6 : 0}" fill="#DADADA"/>
      <text x="-9" y="7" font-size="19" text-anchor="middle" fill="#666">${source}</text>
      <path d="M33 -4H47L40 5Z" fill="#888"/>
    </g>
  </g>`
}

/** Navigation C04. Relocate the native large dial without rebinding it. */
export function largeHeadingCompare(raw: string, form: Form): string {
  if (form === '并重型') return raw
  const start = raw.indexOf('<g id="Frame 2222"')
  const dial = raw.indexOf('<g id="Heading  L">', start)
  const end = raw.indexOf('<g id="container-data_6">', dial)
  if (start < 0 || dial <= start || end <= dial) return raw

  // The native L2 foreground and shadow repeat each bound angle twice.
  const values = Array.from(raw.slice(end).matchAll(/data-bound-value="([\d.]+)"/g), m => m[1])
  if (values.length !== 4) return raw
  const [hdg, , cog] = values
  const side = form === '图形型'
  const center = side ? '296 365' : '462 438'
  // L2 hides the shafts under its numeric disc. Extend the arrows to the
  // center for the two open-face layouts, keeping the original arrowheads.
  const compass = raw.slice(dial, end).replace('<g id="Heading_2">', `
    <g stroke="#2768ED">
      <path d="M960 680V465" stroke-width="2" transform="rotate(${hdg} 960 465)"/>
      <path d="M960 465V297" stroke-width="4" transform="rotate(${hdg} 960 465)"/>
      <path d="M960 465V297" stroke-width="4" transform="rotate(${cog} 960 465)"/>
    </g>
    <g id="Heading_2">`)
  return raw.slice(0, start) + `
    <g transform="translate(498 88)" font-family="Inter" style="font-variant-numeric:tabular-nums">
      ${side ? '<rect x="31" y="100" width="530" height="530" rx="56" fill="#FFF"/>' : ''}
      <g transform="translate(${center}) scale(.82) translate(-960 -465)">${compass}</g>
      ${largeField(hdg, 'HDG', side)}
      ${largeField(cog, 'COG', side)}
    </g>
  </g></svg>`
}

export function headingCompare(raw: string, form: Form): string {
  if (form === '数字型') return raw

  const start = raw.indexOf('<g id="container-content">')
  const dial = raw.indexOf('<g id="Heading  M">', start)
  const footer = raw.indexOf('<g id="Frame 9_2">', dial)
  if (start < 0 || dial <= start || footer <= dial) return raw

  // Text layer names still identify the Figma placeholders. Only the bound
  // values are authoritative, including the trailing zero in 285.0.
  const values = Array.from(raw.slice(start, dial).matchAll(/data-bound-value="([\d.]+)"/g), m => m[1])
  if (values.length !== 2) return raw
  const [hdg, cog] = values
  const compass = raw.slice(dial, footer)
  const sources = raw.slice(footer)
  const prefix = raw.slice(0, start) +
    '<g transform="translate(1446 88)" font-family="Inter" style="font-variant-numeric:tabular-nums">'

  if (form === '并重型') {
    // Clip the HDG tail in needle-local coordinates, before rotation. Only
    // the two directional tips should appear around the central readout.
    const tips = compass.replace('id="HDG_3"', 'id="HDG_3" clip-path="url(#heading-tip)"')
    return prefix + `
      <defs><clipPath id="heading-tip"><rect x="1500" y="225" width="342" height="162.441"/></clipPath></defs>
      <g transform="translate(225 258) scale(1.2) ${centerDial}">${tips}</g>
      <circle cx="225" cy="258" r="92" fill="#FFF" stroke="#CDD1D4"/>
      <path d="M161 258H289" stroke="#E2E4E5"/>
      ${readout(hdg, 225, 224, 36)}
      ${readout(cog, 225, 297, 36)}
      <g text-anchor="middle" font-size="16" fill="#666">
        <text x="225" y="249">HDG</text>
        <text x="225" y="322">COG</text>
      </g>
    </g>` + sources
  }

  // Move the original data-source controls to the edges of the bottom strip.
  const controls = sources
    .replace('id="Frame 2227"', 'id="Frame 2227" transform="translate(-12 -17)"')
    .replace('id="Frame 2228"', 'id="Frame 2228" transform="translate(14 -17)"')
  return prefix + `
    <rect x="74" y="46" width="302" height="302" rx="52" fill="#F5F5F5"/>
    <g transform="translate(225 197) ${centerDial}">${compass}</g>
    <path d="M225 364V442" stroke="#C2C2C2" stroke-width="1.5"/>
    ${readout(hdg, 168, 416, 31)}
    ${readout(cog, 286, 416, 31)}
  </g>` + controls
}
