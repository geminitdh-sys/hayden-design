import { tracks } from './sound.js'
import { icons } from './icons.js'
import './music.css'

const svg = (paths) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
const note = svg(
  '<path d="M9 17V5l11-2v12M9 9l11-2"/><ellipse cx="6" cy="17.6" rx="3" ry="2.4"/><ellipse cx="17" cy="15.6" rx="3" ry="2.4"/>',
)
const start = svg('<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>')
const pause = svg('<path d="M9 6v12m6-12v12" stroke-width="3"/>')
const speaker = svg('<path d="M3 9v6h4l5 4V5L7 9zM16 9a5 5 0 010 6m3-9a9 9 0 010 12"/>')
const muted = svg('<path d="M3 9v6h4l5 4V5L7 9zm13 1 5 5m0-5-5 5"/>')
const marks = [
  svg('<path d="M3 14C9 1 15 23 21 10M3 18C9 5 15 27 21 14M3 10C9-3 15 19 21 6"/>'),
  svg('<path d="M2 13h20M7 10a5 5 0 0110 0M5 16h14M8 19h8"/>'),
  svg('<path d="M17.5 14.5A8 8 0 019 4a8.2 8.2 0 1011 11zM17 3v6m-3-3h6"/>'),
]

export function musicPicker(audio) {
  const trigger = document.querySelector('#sound')
  const panel = document.createElement('section')
  panel.id = 'music'
  panel.hidden = true
  panel.setAttribute('aria-labelledby', 'musicTitle')
  panel.innerHTML = `
    <div class="musicHeading"><strong id="musicTitle"></strong>
      <button type="button" id="closeMusic">${icons.close}</button>
    </div>
    <div class="pieces">
      ${tracks
        .map(
          ({ id, duration }, i) => `
      <button type="button" data-track="${id}">
        <span class="musicMark">${marks[i]}</span>
        <span class="record"><b></b><small></small></span>
        <span class="length">${duration}</span>
        <span class="musicBars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
      </button>`,
        )
        .join('')}
    </div>
    <div class="musicControls">
      <button type="button" id="playMusic"></button>
      <span class="levelMark"></span>
      <input id="musicVolume" type="range" min="0" max="100" step="1">
      <span class="levelValue"></span>
    </div>
    <div class="musicNotice" role="status"></div>`
  document.querySelector('#ui header').append(panel)
  trigger.setAttribute('aria-controls', 'music')
  trigger.setAttribute('aria-expanded', 'false')
  const find = (selector) => panel.querySelector(selector)
  const play = find('#playMusic')
  const volume = find('#musicVolume')
  const rows = [...panel.querySelectorAll('[data-track]')]
  const { state } = audio
  const label = (el, title) => {
    el.setAttribute('aria-label', title)
    el.title = title
  }

  function renderVolume() {
    volume.value = state.volume
    volume.style.setProperty('--gain', state.volume + '%')
    volume.setAttribute('aria-valuetext', state.volume + '%')
    find('.levelValue').textContent = state.volume + '%'
    find('.levelMark').innerHTML = state.volume ? speaker : muted
    trigger.dataset.muted = String(state.volume === 0)
  }

  function render() {
    const en = document.documentElement.lang === 'en'
    const i = en ? 1 : 0
    const caption = en ? 'Spatial music' : '空间音乐'
    const title = tracks.find((t) => t.id === state.id).name[i]
    const status = state.loading
      ? en
        ? 'Loading'
        : '加载中'
      : state.playing
        ? en
          ? 'Pause'
          : '暂停'
        : en
          ? 'Play'
          : '播放'
    const isPlaying = state.playing && !state.loading
    panel.dataset.playing = String(isPlaying)
    trigger.dataset.playing = String(state.playing)
    label(trigger, caption + (state.playing ? ' · ' + title : ''))
    trigger.innerHTML =
      (state.playing ? icons.sound : note) + '<span>' + (en ? 'Music' : '音乐') + '</span>'
    find('#musicTitle').textContent = caption
    label(find('#closeMusic'), en ? 'Close music panel' : '收起音乐面板')
    rows.forEach((row, index) => {
      const track = tracks[index]
      row.querySelector('b').textContent = track.name[i]
      row.querySelector('small').textContent = track.tone[i]
      row.setAttribute('aria-pressed', String(track.id === state.id))
      row.setAttribute('aria-busy', String(track.id === state.id && state.loading))
    })
    play.innerHTML = state.loading ? '<i class="musicWait"></i>' : state.playing ? pause : start
    play.setAttribute('aria-pressed', String(isPlaying))
    label(play, state.loading ? (en ? 'Cancel loading' : '取消加载') : status + ' · ' + title)
    label(volume, en ? 'Volume' : '音量')
    renderVolume()
    find('.musicNotice').textContent = state.failed
      ? en
        ? 'Couldn’t play this track. Tap to retry.'
        : '乐曲加载失败，请重新选择。'
      : ''
  }

  function expand(open, restoreFocus = false) {
    panel.hidden = !open
    trigger.setAttribute('aria-expanded', String(open))
    if (restoreFocus) trigger.focus({ preventScroll: true })
  }
  trigger.onclick = (event) => {
    expand(panel.hidden)
    if (!panel.hidden && event.detail === 0) find('[aria-pressed=true]').focus({ preventScroll: true })
  }
  find('#closeMusic').onclick = () => expand(false, true)
  play.onclick = audio.toggle
  volume.oninput = () => audio.setVolume(volume.valueAsNumber)
  rows.forEach((row) => {
    row.onclick = () => audio.play(row.dataset.track)
    row.onkeydown = (e) => {
      if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return
      e.preventDefault()
      const offset = e.key === 'ArrowDown' ? 1 : -1
      rows[(rows.indexOf(row) + offset + rows.length) % rows.length].focus()
    }
  })
  document.addEventListener('keydown', (e) => {
    if (panel.hidden) return
    if (e.key === 'Escape') expand(false, true)
    if (['h', 'H', '?'].includes(e.key)) expand(false)
  })
  for (const event of ['pointerdown', 'focusin'])
    document.addEventListener(event, (e) => {
      if (!panel.hidden && !panel.contains(e.target) && !trigger.contains(e.target)) expand(false)
    })
  audio.onChange((reason) => (reason === 'volume' ? renderVolume() : render()))
  document.addEventListener('soma-language', render)
  render()
}
