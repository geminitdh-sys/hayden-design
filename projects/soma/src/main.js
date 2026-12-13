import { createWorld } from './scene.js'
import { intents, levels, level, views, readout, createModel, localizeModel } from './model.js'
import { brand, symbols, cameras, icons, svg } from './icons.js'
import { guidance, createConcierge } from './concierge.js'
import { ambience } from './sound.js'
import { showFallback } from './fallback.js'
import { t, switchLanguage } from './language.js'
import './language.css'

const $ = (s) => document.querySelector(s)
const model = createModel()
const audio = ambience()
const tool = (name, label, icon) =>
  `<button id="${name}" aria-label="${label}" title="${label}">${icon}</button>`
const barTicks = Array.from({ length: 61 }, (_, i) => `<i style="--i:${i}"></i>`).join('')
$('#ui').innerHTML = `
<header>
  <a class="logo" href="${import.meta.env.BASE_URL}#projects">${svg('<path d="M20 12H4m7-7-7 7 7 7"/>')}${brand}<span>SOMA</span></a>
  <nav class="views" aria-label="预设视角">${views
    .map(
      (label, i) => `
    <button aria-label="${label}" title="${label} · ${i + 1}" data-view="${i}">${cameras[i]}<span>${label}</span></button>`,
    )
    .join('')}
  </nav>
  <div class="tools">
    ${tool('language', 'Switch to English', 'EN')}
    ${tool('sound', '开启空间音景', icons.muted)}
    ${tool('guide', '交互指南', icons.help)}
    ${tool('full', '进入全屏', icons.full)}
  </div>
</header>
${guidance}
<footer>
  <section class="now" aria-live="polite">
    <h1 lang="en"></h1>
    <div class="status"><i></i><span></span></div>
  </section>
  <nav class="intents" aria-label="空间意图">${intents
    .map(
      (itm, i) => `
    <button data-intent="${i}" aria-label="${itm.label}" title="${itm.name}"><span>${symbols[i]}</span>${itm.label}</button>`,
    )
    .join('')}
  </nav>
  <section class="agency" aria-label="自主权限">
    <div class="scaleTitle"><label for="agency">自主权限</label><output for="agency"></output></div>
    <div class="tuner"><div class="ticks" aria-hidden="true">${barTicks}<b></b></div>
      <input id="agency" type="range" min="0" max="100" step="1" value="50" aria-label="自主权限">
    </div>
    <div class="stops">${levels.map((s, i) => `<button data-value="${50 * i}">${s}</button>`).join('')}</div>
  </section>
</footer>
<dialog aria-labelledby="guideTitle">
  <form method="dialog">${tool('close', '关闭', icons.close)}</form>
  <div class="logo">${brand}<span>SOMA</span></div>
  <h2 id="guideTitle" data-en="Living with SOMA">与空间相处</h2>
  <dl>
    <dt data-en="SOMA">管家</dt><dd data-en="Hover over the floating form and tap to wake SOMA. You can also open the roof, change the sky, frost the glass or summon the drones directly.">靠近悬浮体，点击唤醒指令。你也可以直接开启天穹、切换天色、雾化玻璃或召唤微机群。</dd>
    <dt data-en="Sky">观景</dt><dd data-en="Tap the time of day to cycle through skies or use the arrow to choose one. Open the roof during Polar night to see the Milky Way.">点击天色名称切换到下一时段，用旁边的箭头选择任意时段。在极夜开启天穹，就能仰望银河。</dd>
    <dt data-en="Intent">意图</dt><dd data-en="Sanctuary quiets notifications. Synthesis maps your ideas in space. Care reveals room scans and the paths of the cleaning drones.">选择静谧修复，让外界信息安静下来。深度共创展开思维拓扑，自主维护则显现扫描层与微型机器人的清扫轨迹。</dd>
    <dt data-en="Autonomy">权限</dt><dd data-en="Drag the scale to choose how much SOMA can do. Observer allows inspections only. In Co-pilot, drones work together. At full autonomy, they patrol more often.">拖动刻度，连续改变空间的介入程度。静默观察保留基础巡检，协同让机器人结队，完全自主时它们会更主动地巡检。</dd>
    <dt data-en="Camera">视角</dt><dd data-en="Drag to orbit, scroll or pinch to zoom. Select a view above or press 1–4. Select it again to reset. Overhead reveals patrol paths. Press H to hide or restore controls.">拖动环绕，滚轮或双指缩放。用顶部机位或数字键 1–4 切换视角，重复选择可复位。俯瞰时能看见后台巡检路径。按 H 隐藏或恢复界面。</dd>
  </dl>
  <p data-en="Temperature, wind filtering, humidity and drone activity are simulated. The drop in entropy represents the share of airborne particles captured.">室外温度、风噪过滤、湿度和机器人活动均为模拟。环境熵的降幅表示已回收的分散微粒比例。</p>
</dialog>`

const choose = (key, value) =>
  document
    .querySelectorAll('[data-' + key + ']')
    .forEach((button) => button.setAttribute('aria-pressed', String(+button.dataset[key] === value)))
let touching = false,
  lastDrop = -1,
  engine
function cameraPreset(i) {
  engine.view(i)
  if (i === 3) concierge.announce('look')
  else concierge.announce(['sanctuary', 'synthesis', 'fleet'][model.intent])
}
function status() {
  const label = readout(model, touching)
  if ($('.status span').textContent !== label) $('.status span').textContent = label
}
function intent(i) {
  model.intent = i
  choose('intent', i)
  $('h1').textContent = intents[i].name
  $('h1').classList.toggle('long', i === 2)
  audio.tune(i)
  status()
}
function tune(n) {
  model.autonomy = n / 100
  $('#agency').value = n
  $('#agency').setAttribute('aria-valuetext', level(model.autonomy) + ' ' + n + '%')
  $('output').textContent = n + '%'
  $('.ticks').style.setProperty('--pct', n + '%')
  document.querySelectorAll('.ticks i').forEach((bar, i) => bar.classList.toggle('on', i <= n * 0.6))
  document
    .querySelectorAll('.stops button')
    .forEach((el, i) => el.classList.toggle('selected', levels[i] === level(model.autonomy)))
  status()
}
function press(selector, fn) {
  document
    .querySelectorAll('[data-' + selector + ']')
    .forEach((el) => (el.onclick = () => fn(+el.dataset[selector])))
}
function setTool(btn, title, icon) {
  btn.innerHTML = icon
  btn.setAttribute('aria-label', title)
  btn.title = title
}
const concierge = createConcierge(model, () => engine, intent, audio)
press('view', cameraPreset)
press('intent', concierge.routeIntent)
function changePermissions(n) {
  tune(n)
  concierge.announce(model.intent === 2 ? 'fleet' : 'permissions')
}
press('value', changePermissions)
$('#agency').oninput = (e) => changePermissions(e.target.valueAsNumber)
$('#guide').onclick = () => $('dialog').showModal()
$('dialog').addEventListener('click', (event) => {
  if (event.target !== $('dialog')) return
  const r = $('dialog').getBoundingClientRect()
  if (
    event.clientX < r.left ||
    event.clientX > r.right ||
    event.clientY < r.top ||
    event.clientY > r.bottom
  )
    $('dialog').close()
})
$('#sound').onclick = async (e) => {
  const btn = e.currentTarget
  const playing = await audio.toggle(model.intent)
  btn.setAttribute('aria-pressed', String(playing))
  syncTools()
}
if (!document.fullscreenEnabled) $('#full').hidden = true
$('#full').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
function syncTools() {
  const full = document.fullscreenElement
  const playing = $('#sound').getAttribute('aria-pressed') === 'true'
  setTool($('#full'), full ? t('退出全屏', 'Exit fullscreen') : t('进入全屏', 'Enter fullscreen'), full ? icons.exit : icons.full)
  setTool($('#sound'), playing ? t('关闭空间音景', 'Mute soundscape') : t('开启空间音景', 'Play soundscape'), playing ? icons.sound : icons.muted)
}
document.addEventListener('fullscreenchange', syncTools)

// Relabel existing controls rather than replacing the scene or input elements.
const guideText = Array.from(document.querySelectorAll('dialog [data-en]'), el => [el, el.textContent])
function localize() {
  document.documentElement.lang = t('zh-CN', 'en')
  document.title = t('SOMA · 空间智能住宅', 'SOMA · Spatial Home') + ' — Hayden Design'
  const label = (selector, title) => $(selector).setAttribute('aria-label', title)
  label('#space', t('可自由环绕的智能起居室，指向中央悬浮体唤醒表面', 'Orbit the living room and point at the floating form to wake its surface'))
  const back = t('返回作品画廊', 'Back to the project gallery')
  label('header a.logo', back)
  $('header a.logo').title = back
  label('.views', t('预设视角', 'Camera views'))
  label('.intents', t('空间意图', 'Spatial intent'))
  const agency = t('自主权限', 'Autonomy')
  label('.agency', agency)
  label('#agency', agency)
  $('.scaleTitle label').textContent = agency
  for (const [el, zh] of guideText) el.textContent = t(zh, el.dataset.en)
  document.querySelectorAll('[data-view]').forEach((el, i) => {
    el.querySelector('span').textContent = views[i]
    el.title = views[i] + ' · ' + (i+1)
    el.setAttribute('aria-label', views[i])
  })
  document.querySelectorAll('[data-intent]').forEach((el, i) => {
    el.lastChild.nodeValue = intents[i].label
    el.setAttribute('aria-label', t(intents[i].label, intents[i].name))
  })
  document.querySelectorAll('[data-value]').forEach((el, i) => { el.textContent = levels[i] })
  setTool($('#language'), t('Switch to English', '切换到中文'), t('EN', '中文'))
  $('#language').lang = t('en', 'zh-CN')
  setTool($('#guide'), t('交互指南', 'Interaction guide'), icons.help)
  setTool($('#close'), t('关闭', 'Close'), icons.close)
  syncTools()
  tune($('#agency').valueAsNumber)
  concierge.localize()
  document.dispatchEvent(new Event('soma-language'))
}
$('#language').onclick = () => {
  switchLanguage()
  localizeModel()
  localize()
}
document.addEventListener('keydown', (e) => {
  if (!engine || $('dialog').open || e.ctrlKey || e.altKey || e.metaKey) return
  if (['1', '2', '3', '4'].includes(e.key)) cameraPreset(+e.key - 1)
  if (e.key.toLowerCase() === 'h' && !e.repeat) {
    $('#ui').inert = !$('#ui').inert
  }
  if (e.key === 'Escape' || e.key === '?') $('#ui').inert = false
  if (e.key === '?') $('dialog').showModal()
})
intent(0)
localize()
async function start() {
  const loading = $('#loading')
  try {
    engine = await createWorld(
      $('#space'),
      model,
      (v) => {
        model.view = v
        model.overview = v === 2
        choose('view', v)
        status()
      },
      (active) => {
        concierge.feedback()
        const drop = Math.round(model.order * 100)
        if (touching === active && lastDrop === drop) return
        lastDrop = drop
        touching = active
        $('.status').classList.toggle('active', active)
        status()
      },
      concierge.wake,
    )
    requestAnimationFrame(() => loading.classList.add('ready'))
  } catch (err) {
    console.warn('SOMA WebGL', err)
    showFallback()
  }
}
start()
