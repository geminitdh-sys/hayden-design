const paths = {
  lamp: '<path d="M11 6.2c4.9-1.3 10.8.6 10.8 5.8s-5.9 7.1-10.8 5.8C9 15.2 9 8.8 11 6.2Z"/><path d="m2 9 5-2m-5 6 5-2m-5 6 5-2"/>',
  moon: '<path d="M20.9 14.5A9.15 9.15 0 0 1 9.5 3.1a9.15 9.15 0 1 0 11.4 11.4Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  spot: '<circle cx="12" cy="12" r="8.9"/><path d="M8.25 12h7.5M12 8.25v7.5"/>',
  spotOff: '<circle cx="12" cy="12" r="8.9"/><path d="M8.25 12h7.5"/>',
  reset: '<path d="M3.6 9.3a8.6 8.6 0 1 1 .45 6.6M3.55 3.9v5.6h5.6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11.1v5.1m0-9v.5"/>',
  plus: '<path d="M5 12h14M12 5v14"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m4.5 12 5 5 10-10"/>',
  camera: '<path d="M4 6.9h3l1.9-3h6.2l1.9 3h3a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13.1" r="3.95"/>',
  save: '<path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4.15L6 21Z"/>',
  saved: '<path fill="currentColor" d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4.15L6 21Z"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  collapse: '<path d="M9 4v5H4m11-5v5h5M9 20v-5H4m11 5h5v5"/>',
  drag: '<path d="M8.5 16.75c-4-.52-6.5-2-6.5-3.88 0-2.45 4.48-4.36 10-4.36s10 1.91 10 4.36c0 1.83-3.07 3.4-7.45 3.98m2.1-2.8-2.68 2.9 2.99 2.4"/>',
  next: '<path d="m9 5 7 7-7 7"/>', prev: '<path d="m15 5-7 7 7 7"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
}

export function icon(name) {
  return '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>'
}

// Small, hand-drawn viewfinder illustrations share the car's silhouettes.
const views = [
  '<path d="m2 14 1-4 8-2 4-3h6l5 4v4l-2 1m-4 .5-5 1-11-1"/><path d="m4 10 9 1 6-2 6-1M11 8l7 1 3-4M5 12l2 .25m3 .35 1.5.15"/><ellipse cx="14" cy="14" rx="1.6" ry="2.55"/><ellipse cx="22.4" cy="12" rx="1.65" ry="2.55"/>',
  '<path d="M4 14H1.5l1-3.5L9 8.8 13 6h5l5 2.9 3.4 1.1v4H24M9 14h10M23 6.7h4m-2.5 0v2.6"/><circle cx="6.5" cy="13.5" r="2.25"/><circle cx="21.5" cy="13.5" r="2.25"/>',
  '<path d="M5 14.5v-5l2-2L10 4h8l3 3.5 2 2v5H5Zm-1-8h20M8 10h12m-8 2.4h4M6 15v1h3v-1m10 0v1h3v-1"/>',
  '<path d="M4.5 14.5V10L7 8l2.8-4h8.4L21 8l2.5 2v4.5h-19ZM7 8h14m-15 7v1h3v-1m10 0v1h3v-1M5 8 3 7m20 1 2-1m-14 5h6"/><circle cx="8" cy="11" r="1.25"/><circle cx="20" cy="11" r="1.25"/>',
]
export function cameraIcon(i) {
  return '<svg aria-hidden="true" width="28" height="20" viewBox="0 0 28 20" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">'+views[i]+'</svg>'
}

export function rimIcon(i) {
  const [high, mid, low] = [
    ['#86878a','#37383c','#121215'], ['#f6f7f7','#b9bcbf','#595a5e'], ['#e4ccaa','#bc9a6b','#594224'],
  ][i]
  const spokes = Array.from({length:10}, (_, n) =>
    '<path transform="rotate('+n*36+' 32 32)" stroke="'+low+'" stroke-width=".9" d="M30 28 23 7 27 6 32 20 37 6 41 7 34 28Z"/>').join('')
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs>
    <linearGradient id="spoke${i}" x2="0.28" y2="1"><stop stop-color="${high}"/><stop offset=".36" stop-color="${mid}"/><stop offset=".65" stop-color="${high}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
  </defs><circle cx="32" cy="32" r="31.8" fill="#17171a"/>
  <circle cx="32" cy="32" r="25" fill="#37373a" stroke="${low}" stroke-width="4"/>
  <circle cx="32" cy="32" r="19" fill="#111215" stroke="#555658" stroke-width="6"/>
  <g fill="url(#spoke${i})">${spokes}
    <circle cx="32" cy="32" r="9"/><circle cx="32" cy="32" r="28" stroke="url(#spoke${i})" stroke-width="3.2" fill="none"/>
  </g><circle cx="32" cy="32" r="5" fill="#202124" stroke="${low}" stroke-width="2"/>
  <circle cx="32" cy="32" r="2.2" fill="${mid}"/></svg>`
}
