import { createViewer } from './viewer.js'
import { showFallback } from './fallback.js'

const get = selector => document.querySelector(selector)
const views = [...document.querySelectorAll('[data-view]')]
const modes = [...document.querySelectorAll('[data-light]')]
const slider = get('#focus')
const status = get('#status')
const guide = get('#guide')
const scan = get('#scan')
const fullscreen = get('#fullscreen')
const wave = [...document.querySelectorAll('#wave path')]
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const canvas = get('#stage')
const message = get('#loading')
const language = get('#language')
let english = new URLSearchParams(location.search).get('lang') === 'en'
const t = (zh, en) => english ? en : zh

// Keep both languages on the same controls so switching preserves the camera and focus.
const copy = Array.from(document.querySelectorAll('[data-en]'), el => [el, el.textContent, el.dataset.en])
const labels = Object.entries({
  '#viewer': 'Aeris One interactive 3D viewer',
  '#stage': 'Drag to rotate, scroll or pinch to zoom, and point at the visor to move the focus',
  '.brand': 'Back to the project gallery',
  '#replay': 'Replay intro',
  '#help': 'Guide',
  '.panel': 'Interaction controls',
  '.modes': 'Lighting',
  'nav': 'Camera angles',
  '#reset': 'Reset view',
  '#close': 'Close'
}).map(([selector, en]) => {
  const el = get(selector)
  return [el, el.getAttribute('aria-label'), en]
})

function syncStatus() {
  const value = slider.valueAsNumber
  const state = value <= 14 ? t('待机中', 'Idle') : value < 60 ? t('感知中', 'Sensing') : t('聚焦中', 'Focused')
  if (status.textContent !== state) status.textContent = state
  status.classList.toggle('idle', value <= 14)
}

function syncPause() {
  pauseButton.setAttribute('aria-label', isPaused ? t('继续佩戴展示', 'Resume fit preview') : t('暂停佩戴展示', 'Pause fit preview'))
}

function syncMessage() {
  message.textContent = contextLost
    ? t('图形渲染已暂停，等待恢复', 'Rendering paused. Waiting to reconnect…')
    : t('正在加载光学模型', 'Loading the headset…')
}

function localize() {
  document.documentElement.lang = t('zh-CN', 'en')
  for (const [el, zh, en] of copy) el.textContent = t(zh, en)
  for (const [el, zh, en] of labels) {
    el.setAttribute('aria-label', t(zh, en))
    if (el.hasAttribute('title')) el.title = t(zh, en)
  }
  views[0].title = t('45° 透视', '45° perspective')
  language.textContent = t('EN', '中文')
  language.lang = t('en', 'zh-CN')
  language.setAttribute('aria-label', t('Switch to English', '切换到中文'))
  syncPause()
  syncStatus()
  syncFullscreen()
  syncMessage()
  document.dispatchEvent(new Event('aeris-language'))
}

language.onclick = () => {
  english = !english
  const url = new URL(location.href)
  if (english) url.searchParams.set('lang', 'en')
  else url.searchParams.delete('lang')
  history.replaceState(history.state, '', url)
  localize()
}

function showSelection(buttons, selected) {
  buttons.forEach((button,i) => button.setAttribute('aria-pressed', i === selected))
}

function traceWave(t) {
  const amplitude = 1.5 + slider.valueAsNumber * .235
  for (let j = 0; j < wave.length; j++) {
    let d = 'M'
    for (let i = 0; i <= 158; i++) {
      const x = i / 158
      const phase = x * 34 - t * 2.4 + j * 1.34
      const signal = Math.sin(phase) * .7 + Math.sin(phase * 1.91 + t) * .3
      const env = .27 + .74 * Math.exp(-((x - .5) ** 2) * 27)
      d += i + ' ' + (23 + signal * env * amplitude).toFixed(1) + ' '
    }
    wave[j].setAttribute('d', d)
  }
}

const stage = get('#viewer')
const opening = get('#opening')
const pauseButton = get('#pause')
const elapsed = get('#elapsed')
let inOpening = false
let isPaused = false

function showOpening(progress, paused) {
  const active = progress !== null
  if (active !== inOpening) {
    inOpening = active
    stage.classList.toggle('intro',active)
    opening.hidden = !active
    get('#replay').hidden = active
  }
  if (isPaused !== paused) {
    isPaused = paused
    pauseButton.classList.toggle('paused', paused)
    syncPause()
  }
  if (active) elapsed.style.strokeDashoffset = 1 - progress
}

function setup(viewer) {
  get('#replay').onclick = viewer.play
  pauseButton.onclick = viewer.pause
  get('#enter').onclick = viewer.finish
  document.addEventListener('keydown', e => {
    if (!inOpening || guide.open) return
    if (e.key === 'Escape') viewer.finish()
    if (e.code === 'Space' && e.target === document.body) {
      e.preventDefault()
      viewer.pause()
    }
  })
  let resume = false
  guide.addEventListener('close', () => {
    if (resume) viewer.pause()
    resume = false
  })
  get('#help').onclick = () => {
    resume = inOpening && !isPaused
    if (resume) viewer.pause()
    guide.showModal()
  }
  views.forEach((button, i) => button.onclick = () => viewer.view(i))
  get('#reset').onclick = () => viewer.reset()
  modes.forEach((button, i) => button.onclick = () => {
    showSelection(modes, i)
    document.documentElement.classList.toggle('night', !!i)
    get('meta[name="theme-color"]').content = i ? '#0a111e' : '#f6f8fa'
    viewer.light(i)
  })
  function updateFocus() {
    const value = slider.valueAsNumber
    get('#level').textContent = value
    slider.style.setProperty('--percent', value+'%')
    slider.setAttribute('aria-valuetext', value+'%')
    syncStatus()
    viewer.focus(value)
    traceWave(performance.now()/1000)
  }
  slider.oninput = updateFocus
  updateFocus()

  function setScan(enabled) {
    scan.setAttribute('aria-checked', enabled)
    viewer.scan(enabled)
  }
  setScan(!reducedMotion.matches)
  scan.onclick = () => setScan(scan.getAttribute('aria-checked') !== 'true')
  let previous = 0
  function animate(time) {
    if (!reducedMotion.matches && time-previous > 43 && wave[0].getClientRects().length) {
      traceWave(time/1000)
      previous = time
    }
    requestAnimationFrame(animate)
  }
  requestAnimationFrame(animate)
}

get('#close').onclick = () => guide.close()
guide.addEventListener('click', e => {
  if (e.target !== guide) return
  const r = guide.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) guide.close()
})

if (!document.fullscreenEnabled) {
  fullscreen.hidden = true
  get('.divider').hidden = true
}
fullscreen.onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
function syncFullscreen() {
  const full = !!document.fullscreenElement
  fullscreen.title = full ? t('退出全屏', 'Exit fullscreen') : t('全屏展示', 'Enter fullscreen')
  fullscreen.setAttribute('aria-label', fullscreen.title)
  get('#fullscreen use').setAttribute('href', full ? '#i-collapse' : '#i-expand')
}
document.addEventListener('fullscreenchange', syncFullscreen)

let contextLost = false
canvas.addEventListener('webglcontextlost', () => {
  contextLost = true
  syncMessage()
  message.hidden = false
})
canvas.addEventListener('webglcontextrestored', () => {
  contextLost = false
  message.hidden = true
})

async function start() {
  localize()
  try {
    const viewer = await createViewer(canvas, get('.panel'), id => {
      showSelection(views, id)
      get('.heading').classList.toggle('explore', id < 0)
    }, showOpening)
    setup(viewer)
    message.hidden = !contextLost
  } catch (error) {
    console.warn('Aeris One 3D viewer unavailable', error)
    showFallback()
  }
}
start()
