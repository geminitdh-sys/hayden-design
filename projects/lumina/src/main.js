import { initGallery } from './gallery.js'

let english = new URLSearchParams(location.search).get('lang') === 'en'
const t = (zh, en) => english ? en : zh
const catalogue = [
  {
    name: 'Vesper',
    idea: ['海浪在回卷的一瞬凝固，暖光沿着瓷面的弧线漫开。', 'A wave holds its curl as light spills along the porcelain.'],
    materials: [['clay','哑光陶瓷','Matte ceramic'], ['glass','乳白玻璃','Opal glass']]
  },
  {
    name: 'Vein',
    idea: ['一片叶垂向地面，纤细的金属叶脉把光分成细流。', 'Fine bronze veins divide the glow of a drooping leaf.'],
    materials: [['gold','香槟铜','Bronze'], ['glass','磨砂玻璃','Frosted glass']]
  },
  {
    name: 'Nacre',
    idea: ['光从层叠的孔隙里渗出，像潮水穿过一枚海螺。', 'Light filters through the shell like the tide through a conch.'],
    materials: [['pearl','珠光釉瓷','Pearl glaze'], ['gold','香槟铜','Bronze']]
  }
]
const photoUrl = index => import.meta.env.BASE_URL + 'lumina/' + catalogue[index].name.toLowerCase() + '.webp'
const icons = {
  power: '<path d="M12 2.7V12M6.25 5.9a8.7 8.7 0 1 0 11.5 0"/>',
  moon: '<path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 1.6v2.1m0 16.6v2.1M1.6 12h2.1m16.6 0h2.1M4.6 4.6l1.5 1.5m11.8 11.8 1.5 1.5m0-14.8-1.5 1.5M6.1 17.9l-1.5 1.5"/>',
  expand: '<path d="M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5m0 6v5a1 1 0 0 1-1 1h-5m-6 0H4a1 1 0 0 1-1-1v-5"/>',
  collapse: '<path d="M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6"/>',
  left: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  right: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  pulse: '<path d="M1.5 12h3m2.2-4v8m3-12v16m3.1-13v10m3-12v14m3-10v6m2.7-3h1"/>',
  reset: '<path d="M3 4v5h5M3 9a9 9 0 1 1 .45 7"/>',
  orbit: '<path d="M8 8c-3.7.7-6.7 2.15-6.7 4s4.9 4.3 10.7 4.3S22.7 14 22.7 12 20 8.7 16 8M9 13.6l3 2.7L9 19"/><path d="M7.1 12V9.3a4.9 4.9 0 1 1 9.8 0V12"/>'
}
const root = document.querySelector('#lumina')
const $ = s => root.querySelector(s)
const $$ = s => [...root.querySelectorAll(s)]
const pressed = (el, value) => el.setAttribute('aria-pressed',String(value))
const drawIcon = (el, name) => {
  el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>'
}
$$('[data-icon]').forEach(el => drawIcon(el, el.dataset.icon))
const state = { index: 0, power: true, brightness: 80, kelvin: 3000, breathe: false, day: false }
let gallery, lastNonzero = state.brightness
const thumbs = catalogue.map(({name}, i) => {
  const button = document.createElement('button')
  button.setAttribute('aria-label', '0' + (i+1) + ' ' + name)
  button.innerHTML = '<canvas width="196" height="236" aria-hidden="true"></canvas>'
  button.onclick = () => select(i)
  $('.rail').append(button)
  return button.firstElementChild
})

function select(next) {
  state.index = (next + catalogue.length) % catalogue.length
  const { name, idea, materials } = catalogue[state.index]
  $('#number').textContent = '0' + (state.index+1)
  $('h1').textContent = name
  $('#idea').textContent = t(...idea)
  $('#materials').innerHTML = materials.map(([finish, zh, en]) =>
    '<li><i class="' + finish + '"></i>' + t(zh, en) + '</li>').join('')
  if (root.classList.contains('photos')) {
    $('#photo').src = photoUrl(state.index)
    $('#photo').alt = name
  }
  $$('.rail button').forEach((btn,i) => pressed(btn, state.index === i))
  if (gallery && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    $('.details').animate([{opacity:.15, transform:'translateY(7px)'}, {opacity:1,transform:'none'}],
      { duration: 510, easing:'cubic-bezier(.22,.7,.3,1)' })
  }
  gallery?.update()
}
function refresh() {
  pressed($('#power'), state.power)
  pressed($('#breathe'), state.breathe)
  pressed($('#day'), state.day)
  pressed($('#night'), !state.day)
  $('#power').dataset.tip = state.power ? t('关闭灯光','Light off') : t('开启灯光','Light on')
  $('#breathe').dataset.tip = state.breathe ? t('关闭呼吸光','Stop pulsing') : t('开启呼吸光','Breathing light')
  root.classList.toggle('day', state.day)
  root.classList.toggle('off', !state.power)
  $('#brightness').value = state.brightness
  $('#brightness').style.setProperty('--level', state.brightness + '%')
  $('output').textContent = state.brightness + '%'
  $$('.temps button').forEach(el => pressed(el,Number(el.dataset.k) === state.kelvin))
  gallery?.update()
}
function power(on) {
  state.power = on
  if (on && !state.brightness) state.brightness = lastNonzero
}
$('#prev').onclick = () => select(state.index-1)
$('#next').onclick = () => select(state.index+1)
$('#power').onclick = () => { power(!state.power); refresh() }
$('#breathe').onclick = () => {
  state.breathe = !state.breathe
  if (state.breathe) power(true)
  refresh()
}
$('#brightness').oninput = event => {
  state.brightness = Number(event.target.value)
  if (state.brightness) lastNonzero = state.brightness
  power(state.brightness > 0)
  refresh()
}
for (const el of $$('.temps button')) el.onclick = () => {
  state.kelvin = Number(el.dataset.k)
  power(true)
  refresh()
}
$('#day').onclick = () => { state.day = true; refresh() }
$('#night').onclick = () => { state.day = false; refresh() }
$('#reset').onclick = () => gallery?.reset()
document.addEventListener('keydown', event => {
  if (event.altKey || event.metaKey || event.ctrlKey || event.target.matches('input')) return
  if (event.key === 'ArrowLeft') select(state.index-1)
  if (event.key === 'ArrowRight') select(state.index+1)
  if (event.key === ' ' && !event.target.closest('button, a') && gallery) {
    event.preventDefault()
    if (!event.repeat) $('#power').click()
  }
  if (event.key === 'Home') gallery?.reset()
})
const fullscreen = $('#fullscreen')
fullscreen.hidden = !document.fullscreenEnabled
fullscreen.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await root.requestFullscreen()
  } catch { fullscreen.hidden = true }
}
function syncFullscreen() {
  const full = !!document.fullscreenElement
  drawIcon(fullscreen, full ? 'collapse' : 'expand')
  fullscreen.dataset.tip = full ? t('退出全屏','Exit full screen') : t('全屏','Full screen')
  fullscreen.setAttribute('aria-label', fullscreen.dataset.tip)
}
document.addEventListener('fullscreenchange', syncFullscreen)

// Localize the room in place to retain the viewing angle and the light settings.
const labels = {
  '#lumina':'Lumina light sculptures', '#stage':'3D lamp. Drag to rotate, scroll or pinch to zoom.',
  '.brand':'Back to the gallery', '.mode':'Room lighting', '#day':'Day', '#night':'Night',
  '.plaque':'About the work', '#materials':'Materials', '#prev':'Previous lamp', '#next':'Next lamp',
  '.rail':'Select a lamp', '.controls':'Light controls', '#power':'Power', '#brightness':'Brightness',
  '.temps':'Color temperature', '#breathe':'Breathing light', '#reset':'Reset view'
}
const translated = Object.entries(labels).map(([selector, en]) => {
  const el = document.querySelector(selector)
  return [el, el.getAttribute('aria-label'), en]
})
function localize() {
  document.documentElement.lang = t('zh-CN','en')
  document.title = 'LUMINA · ' + t('光之雕塑','Light Sculptures') + ' — Hayden Design'
  for (const [el,zh,en] of translated) el.setAttribute('aria-label',t(zh,en))
  $('.brand').title = $('.brand').getAttribute('aria-label')
  $('#language').textContent = t('EN','中文')
  $('#language').setAttribute('aria-label', t('Switch to English','切换到中文'))
  $('#day').dataset.tip = t('日间','Day')
  $('#night').dataset.tip = t('夜间','Night')
  const names = [t('暖琥珀','Amber'), t('暖白','Warm white'), t('冷白','Cool white')]
  $$('.temps button').forEach((el,i) => {
    el.dataset.tip = names[i]
    el.setAttribute('aria-label', names[i] + ' ' + el.dataset.k + ' K')
  })
  $('#rotate').textContent = t('拖动旋转','Drag to orbit')
  $('#zoom').textContent = matchMedia('(pointer:coarse)').matches ? t('双指缩放','Pinch to zoom') : t('滚轮缩放','Scroll to zoom')
  $('#reset span:last-child').textContent = t('重置视角','Reset view')
  if (root.classList.contains('photos')) {
    $('.status').textContent = t('当前为静态预览。启用 WebGL 2 可旋转灯具、调节灯光。','Still preview. Enable WebGL 2 to rotate the lamps and adjust the light.')
  }
  syncFullscreen()
  select(state.index)
  refresh()
}
$('#language').onclick = () => {
  english = !english
  const url = new URL(location.href)
  if (english) url.searchParams.set('lang','en')
  else url.searchParams.delete('lang')
  history.replaceState(null,'',url)
  localize()
}
localize()
try {
  if (!$('#stage').getContext('webgl2', {powerPreference:'high-performance'})) throw Error('WebGL 2 unavailable')
  gallery = initGallery(root, state, thumbs)
  root.classList.add('ready')
  window.addEventListener('pagehide', e => { if (!e.persisted) gallery.dispose() })
} catch (err) {
  console.warn('Lumina · showing still renders', err)
  root.classList.add('photos')
  $('#photo').hidden = false
  thumbs.forEach((thumb, i) => { thumb.style.backgroundImage = 'url("' + photoUrl(i) + '")' })
  localize()
}
