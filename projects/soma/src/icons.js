// The three field signatures are line drawings, generated at native SVG resolution.
export const svg = (body, size = 24) =>
  `<svg aria-hidden="true" viewBox="0 0 ${size} ${size}" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const path = (d) => `<path d="${d}"/>`
export const brand = svg(
  `<g stroke-width="1.55">${repeat(7, (i) => `<ellipse cx="24" cy="24" rx="12" ry="21.4" transform="rotate(${i * 18 - 44} 24 24)"/>`)}</g>`,
  48,
)

export const symbols = [
  svg(
    `<g stroke-width="1.24">${repeat(9, (i) => {
      const y = 14 + i * 3
      return path(
        `M ${5 + 0.27 * Math.pow(i - 4, 2)} ${y} C 23 ${y + 8 - i * 2} 24 ${y - 19 + i} ${47 - 0.27 * Math.pow(i - 4, 2)} ${y - 1.5}`,
      )
    })}</g>`,
    52,
  ),
  svg(
    `<g stroke-width="1.1">${repeat(8, (i) => `<ellipse cx="26" cy="26" rx="10.8" ry="21" transform="rotate(${i * 22.5} 26 26)"/>`)}</g>`,
    52,
  ),
  svg(
    `<g stroke-width="1.23">${repeat(3, (i) => `<g transform="rotate(${i * 60 - 30} 26 26)"><ellipse cx="26" cy="26" rx="21.7" ry="10.8"/><circle cx="47.7" cy="26" r="1.95" stroke="none" fill="currentColor"/></g>`)}<circle cx="26" cy="26" r="1.6" fill="currentColor"/></g>`,
    52,
  ),
]
export const cameras = [
  svg(path('m12 2.2 9 5.1v9.6l-9 5-9-5V7.3z M3 7.3l9 5 9-5 M12 12.3v9.6')),
  svg(
    path('M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4m0 6v4q0 2-2 2h-4m-6 0H5q-2 0-2-2v-4') +
      '<circle cx="12" cy="12" r="4.2"/>',
  ),
  svg(path('m2 8 10-5.5L22 8l-10 5.5z M2 12l10 5.5L22 12M2 16l10 5.5L22 16')),
  svg(path('M2 17 7 6h10l5 11z M12 13V2m-3 3 3-3 3 3 M4 21h16')),
]
export const icons = {
  sound: svg(path('M2 10v4m4-7v10m4-14v18m4-14v10m4-12v14m4-9v4')),
  muted: svg(path('M2 10v4m4-7v10m4-8v11m0-16v1m4 8v4m0-10v2m4-4v8m4-3v4M3 3l18 18')),
  full: svg(
    path('M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5m0 6v5a1 1 0 0 1-1 1h-5m-6 0H4a1 1 0 0 1-1-1v-5'),
  ),
  exit: svg(path('M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3')),
  help: svg(
    '<circle cx="12" cy="12" r="9.35"/>' +
      path('M9.32 9a2.73 2.73 0 1 1 4.06 2.39C12.32 12.02 12 12.4 12 13.77') +
      '<circle cx="12" cy="17" r=".88" fill="currentColor" stroke="none"/>',
  ),
  close: svg(path('M5 5l14 14M5 19L19 5')),
}
export const dayIcons = [
  svg(path('M3 12h18M5 16h12M7 20h14M6 9a6 6 0 0 1 12 0')),
  svg(path('M2 16h20M5 20h14M6.6 13a5.5 5.5 0 0 1 10.8 0M12 2v4m7 0-2 2M5 6l2 2M2 11l2 .7m18-.7-2 .7')),
  svg(path('M19.7 15.4A9 9 0 0 1 8.5 4.2 9 9 0 1 0 19.7 15.4z M17 3v5m-2.5-2.5h5M21 9v2m-1-1h2')),
]
export const actionIcons = {
  open: svg(path('M2 16 6 7h2m8 0h2l4 9H2m2 4h16M12 12V2M8.5 5.5 12 2l3.5 3.5')),
  close: svg(path('M2 16 6 7h2m8 0h2l4 9H2m2 4h16M12 2v10m-3.5-3.5L12 12l3.5-3.5')),
  glass: svg(path('M4 3h16v18H4zM12 3v18m-8-7 8-8M4 9l6-6M4 19l8-8M7 21l5-5')),
  clear: svg(path('M3 4h18v16H3zM12 4v16M5.5 11l3-3M15 16l3-3')),
  fleet: svg(
    '<g transform="translate(12 12)"><ellipse rx="10" ry="4.6" transform="rotate(-34)"/><circle r="2.35"/><circle cx="-6.7" cy="-6" r="1.65"/><circle cx="6.7" cy="6" r="1.65"/></g>',
  ),
  down: svg(path('m6 9 6 6 6-6')),
}
