import { categories, defaults, basePrice, money, price, views, spots, t, switchLanguage } from './catalog'
import { icon, cameraIcon, rimIcon } from './icons'
import { createViewer } from './viewer'

const $ = selector => document.querySelector(selector)
const storageKey = 'porsche.911gt3.configuration.v1'
const app = $('#app')
const summary = $('#summary')
let saved
try {
  const raw = JSON.parse(localStorage.getItem(storageKey))
  if (raw && categories.every(c => Number.isInteger(raw[c.key]) && c.options[raw[c.key]])) saved = raw
} catch { /* Private browsing can disable local storage. */ }

const state = {
  ...defaults, dark: false, lights: false, pins: true,
  view: 0, spot: -1, tab: 0,
}
if (saved) for (const c of categories) state[c.key] = saved[c.key]
let viewer, toastTimer
function toast(msg) {
  clearTimeout(toastTimer)
  $('#toast').textContent = msg
  $('#toast').classList.add('show')
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2300)
}
function tool(parent, id, svg, title, handler) {
  const el = document.createElement('button')
  el.id = id
  el.className = 'tool'
  el.innerHTML = icon(svg)
  el.setAttribute('aria-label', title)
  el.dataset.tip = title
  el.onclick = handler
  $(parent).append(el)
  return el
}

const lights = tool('.toolbar', 'lamps', 'lamp', t('开启车灯', 'Turn lights on'), () => {
  state.lights = !state.lights
  refreshStudio()
})
const studio = tool('.toolbar', 'studio', 'moon', t('切换暗棚', 'Dark studio'), () => {
  state.dark = !state.dark
  state.lights = state.dark
  refreshStudio()
})
const toggler = tool('.toolbar', 'toggle-pins', 'spot', t('隐藏热点', 'Hide hotspots'), () => {
  state.pins = !state.pins
  if (state.spot >= 0) closeSpot()
  refreshStudio()
})
tool('.toolbar', 'reset', 'reset', t('重置视角', 'Reset view'), () => goto(0))
const full = tool('.display-tools', 'fullscreen', 'expand', t('全屏展示', 'Full screen'), async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (app.requestFullscreen) await app.requestFullscreen()
    else setFull(!app.classList.contains('full'))
  } catch { setFull(!app.classList.contains('full')) }
})
document.addEventListener('fullscreenchange', () => setFull(!!document.fullscreenElement))
function setFull(value) {
  app.classList.toggle('full', value)
  setTool(full, value, t('全屏展示', 'Full screen'), t('退出全屏', 'Exit full screen'), 'expand', 'collapse')
}
function setTool(el, active, offTitle, onTitle, offIcon, onIcon) {
  el.setAttribute('aria-pressed', active)
  el.dataset.tip = active ? onTitle : offTitle
  el.setAttribute('aria-label', el.dataset.tip)
  if (offIcon) el.innerHTML = icon(active ? onIcon : offIcon)
}
function refreshStudio() {
  document.documentElement.classList.toggle('dark', state.dark)
  $('#pins').hidden = !state.pins
  setTool(lights, state.lights, t('开启车灯', 'Turn lights on'), t('关闭车灯', 'Turn lights off'))
  setTool(studio, state.dark, t('切换暗棚', 'Dark studio'), t('切换白棚', 'Light studio'), 'moon', 'sun')
  setTool(toggler, state.pins, t('显示热点', 'Show hotspots'), t('隐藏热点', 'Hide hotspots'), 'spotOff', 'spot')
  viewer?.updateMaterials()
}
function updateViews() {
  Array.from($('#cameras').children).forEach((btn,i) => {
    btn.setAttribute('aria-pressed', state.view === i && state.spot < 0)
  })
  $('#details').hidden = state.spot < 0
  app.classList.toggle('detail', state.spot >= 0)
}
function goto(index) {
  state.spot = -1
  state.view = index
  updateViews()
  viewer?.go(index)
}
views.forEach(({title},i) => {
  const btn = document.createElement('button')
  btn.innerHTML = cameraIcon(i) + '<span>'+title+'</span>'
  btn.onclick = () => goto(i)
  $('#cameras').append(btn)
})
const pins = spots.map(({name},i) => {
  const btn = tool('#pins','pin-'+i,'plus',name, () => showSpot(i))
  btn.hidden = true
  btn.className = 'pin'
  btn.style.setProperty('--delay', -i*.6+'s')
  return btn
})

function renderDetail(index) {
  const s = spots[index]
  $('#details').innerHTML = `
    <div class="eyebrow">${s.label}</div>
    <button class="tool dismiss" aria-label="${t('关闭特写', 'Close detail')}">${icon('close')}</button>
    <h2>${s.name}</h2>
    <div class="figure">${s.metric} <small>${s.unit}</small></div>
    <p>${s.text}</p>
    <div class="steps"><span>0${index+1} <i>/</i> 04</span>
      <button class="tool" aria-label="${t('上一个热点', 'Previous hotspot')}">${icon('prev')}</button>
      <button class="tool" aria-label="${t('下一个热点', 'Next hotspot')}">${icon('next')}</button>
    </div>`
  $('#details .dismiss').onclick = closeSpot
  $('#details .steps button:first-of-type').onclick = () => showSpot((index+spots.length-1)%spots.length)
  $('#details .steps button:last-child').onclick = () => showSpot((index+1)%spots.length)
}

function showSpot(index) {
  state.spot = index
  renderDetail(index)
  viewer.focus(index)
  updateViews()
  $('#details .dismiss').focus({ preventScroll: true })
}
function closeSpot() {
  const id = state.spot
  state.spot = -1
  updateViews()
  viewer.back()
  if (id >= 0) $('#car').focus({preventScroll:true})
}

function renderGroups() {
  $('.groups').replaceChildren()
  categories.forEach(({key, title, options}, i) => {
    const group = document.createElement('div')
    group.className = 'group ' + key
    group.innerHTML = `
      <button class="tab"><b>${title}</b><span></span></button>
      <div class="swatches" role="group" aria-label="${title}">
        ${options.map((o,j) => `<button data-tip="${t(o.name + ' · ' + o.en, o.en)}" aria-label="${t(o.name + ' ' + o.en, o.en)}" style="--color:${o.hex}">
          ${key === 'rims' ? rimIcon(j) : '<i></i>'}
        </button>`).join('')}
      </div>`
    $('.groups').append(group)
    group.querySelector('.tab').onclick = () => {
      state.tab = i
      updateDock()
    }
    group.querySelectorAll('.swatches button').forEach((btn,j) => {
      btn.onclick = () => {
        state[key] = j
        updateDock()
        viewer?.updateMaterials()
      }
    })
  })
}
function updateDock() {
  categories.forEach(({key, options},i) => {
    const group = $('.'+key)
    group.classList.toggle('selected', i === state.tab)
    group.querySelector('.tab').setAttribute('aria-pressed', i===state.tab)
    const option = options[state[key]]
    group.querySelector('.tab span').textContent = t(option.name, option.en)
    group.querySelectorAll('.swatches button').forEach((btn,j) => btn.setAttribute('aria-pressed', j === state[key]))
  })
  $('#price strong').textContent = money(price(state))
  const matches = saved && categories.every(c => state[c.key] === saved[c.key])
  $('#save').innerHTML = matches ? icon('saved')+t('已保存', 'Saved') : icon('save')+t('保存配置', 'Save build')
}

function download(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

const fileName = () => '911-GT3-' + categories[0].options[state.paint].en.replaceAll(' ','-')
$('#capture').innerHTML = icon('camera')
$('#capture').disabled = true
$('#capture').onclick = async () => {
  $('#capture').disabled = true
  try {
    const image = await viewer.capture()
    if (!image) throw Error('PNG 编码失败')
    download(image, fileName()+'.png')
    toast(t('已导出当前视图 · PNG', 'View exported · PNG'))
  } catch { toast(t('截图失败，请重试', 'Export failed. Try again.')) }
  finally { $('#capture').disabled = false }
}

function exportConfig() {
  const data = {
    model: '911 GT3', asset: 'Porsche 911 GT3 RS · kjxws, CC BY 4.0',
    source: 'https://sketchfab.com/3d-models/porsche-911-gt3-rs-3fa74d902b694f64abe90e8f9ec0fb58',
    license: 'https://creativecommons.org/licenses/by/4.0/',
    estimatedCNY: price(state), note: t('选配演示价格，非官方报价', 'Illustrative prices in CNY'),
  }
  for (const c of categories) {
    const o = c.options[state[c.key]]
    data[c.key] = { name:t(o.name, o.en), finish:o.en, extraCNY:o.extra }
  }
  download(new Blob([JSON.stringify(data,null,2)], {type: 'application/json'}), fileName()+'.json')
}
function showSummary(savedNow) {
  summary.innerHTML = `
    <button class="tool dismiss" aria-label="${t('关闭配置摘要', 'Close summary')}">${icon('close')}</button>
    <div class="eyebrow">PORSCHE &nbsp; / &nbsp; 911 GT3</div>
    <h2 id="dialog-title">${savedNow ? t('配置已保存', 'Build saved') : t('配置明细', 'Build summary')}</h2>
    ${savedNow ? t('<p>重新打开此页面时，将自动恢复本次选配。</p>', '<p>Your build will be restored next time you visit in this browser.</p>') : ''}
    <dl class="receipt">
      <div><dt>911 GT3</dt><dd>${money(basePrice)}</dd></div>
      ${categories.map(c => {
        const o = c.options[state[c.key]]
        return `<div><dt>${c.title} <b>${t(o.name, o.en)}</b>${t('<small>'+o.en+'</small>', '')}</dt><dd>${o.extra ? '+ '+money(o.extra) : t('标准配置', 'Included')}</dd></div>`
      }).join('')}
      <div class="total"><dt>${t('预估参考价', 'Estimate (CNY)')}</dt><dd>${money(price(state))}</dd></div>
    </dl>
    <p class="fine">${t('价格仅供选配演示，非官方报价。性能数据对应 911 GT3（PDK）。展示模型为 911 GT3 RS，已调整涂装、轮组及灯具。', 'Prices are illustrative. Performance figures refer to the 911 GT3 with PDK. The 911 GT3 RS model has modified finishes, wheels and lights.')}</p>
    <p class="credit">${t('模型', 'Model')} <a href="https://sketchfab.com/3d-models/porsche-911-gt3-rs-3fa74d902b694f64abe90e8f9ec0fb58" target="_blank" rel="noopener">kjxws</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>
    <button class="primary">${icon('download')}${t('下载配置文件', 'Download configuration')}</button>`
  $('#summary .dismiss').onclick = () => summary.close()
  $('#summary .primary').onclick = exportConfig
  summary.showModal()
}
$('#price').onclick = () => showSummary(false)
$('#save').onclick = () => {
  const data = { paint: state.paint, rims: state.rims, calipers: state.calipers }
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
    saved = data
    updateDock()
    showSummary(true)
  } catch {
    exportConfig()
    toast(t('浏览器存储不可用，已下载配置文件', 'Storage unavailable. Build downloaded.'))
  }
}
summary.addEventListener('click', e => {
  if (e.target === summary) {
    const box = summary.getBoundingClientRect()
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) summary.close()
  }
})
document.addEventListener('keydown', e => {
  if (summary.open || e.ctrlKey || e.altKey || e.metaKey) return
  if (e.key === 'Escape') {
    if (state.spot >= 0) closeSpot()
    else if (app.classList.contains('full') && !document.fullscreenElement) setFull(false)
  }
  if (/^[1-4]$/.test(e.key)) goto(+e.key-1)
})
const loading = $('#loading')
const language = $('#language')
const label = (el, value) => el.setAttribute('aria-label', value)
function relabel(el, value) {
  label(el, value)
  el.dataset.tip = value
}

function refreshLanguage() {
  document.documentElement.lang = t('zh-CN', 'en')
  document.title = 'Porsche 911 GT3 · 3D ' + t('选配器', 'Configurator') + ' — Hayden Design'
  language.textContent = t('EN', '中')
  relabel(language, t('Switch to English', '切换为中文'))
  const back = t('返回作品集', 'Back to projects')
  label($('.home'), back)
  $('.home').title = back
  label($('#stage'), t('911 GT3 三维摄影棚', '911 GT3 studio'))
  if (app.classList.contains('failed')) {
    const video = $('#film video')
    label(video, t('911 GT3 选配演示', '911 GT3 configurator demo'))
    $('#film p').textContent = video.error
      ? t('演示暂时无法播放，请查看设计记录。', 'The demo is unavailable. See the project notes below.')
      : t('当前无法载入实时 3D，点按播放可观看选配演示。', 'Live 3D is unavailable. Press play for a short demo.')
    $('#film button').textContent = t('重新载入', 'Retry')
    $('#film a').textContent = t('查看设计记录 ↗', 'Project notes ↗')
    return
  }
  label($('#car'), t('3D 车辆。拖动旋转，滚轮缩放，数字键 1 至 4 切换视角', 'Drag to rotate, scroll to zoom, and press 1–4 to change views.'))
  label($('.stats'), t('核心性能', 'Performance'))
  $('.stats div:first-child dt').textContent = t('最大功率', 'Max power')
  $('.stats div:last-child dt').textContent = t('最高转速', 'Max engine speed')
  loading.querySelector('span').textContent = t('正在载入 3D 模型', 'Loading 3D model')
  label($('#dock'), t('外观选配', 'Exterior options'))
  label($('#cameras'), t('镜头视角', 'Camera views'))
  label($('#price'), t('查看预估参考价明细及车型说明', 'View price breakdown and model details'))
  $('#price span').innerHTML = t('预估参考价', 'Estimate (CNY)') + icon('info')
  relabel($('#capture'), t('导出当前视图', 'Export view'))
  relabel($('#reset'), t('重置视角', 'Reset view'))
  $('#gesture').innerHTML = icon('drag') + '<span>' + t('拖动旋转 <i>·</i> 滚轮缩放', 'Drag to rotate <i>·</i> Scroll to zoom') + '</span>'
  views.forEach((v,i) => { $('#cameras').children[i].querySelector('span').textContent = v.title })
  spots.forEach((s,i) => relabel(pins[i], s.name))
  if (state.spot >= 0) renderDetail(state.spot)
  setFull(app.classList.contains('full'))
  renderGroups()
  updateDock()
  refreshStudio()
  updateViews()
}
language.onclick = () => {
  switchLanguage()
  refreshLanguage()
}
refreshLanguage()
if (saved && categories.some(c => saved[c.key] !== defaults[c.key])) $('#poster').hidden = true
createViewer($('#car'),pins,state,{
  progress: value => { $('#loading i').style.transform = 'scaleX('+Math.min(.93, .1+value*.83)+')' },
  onOrbit: () => { state.view = -1; updateViews() },
}).then(loaded => {
  viewer = loaded
  viewer.updateMaterials(true)
  if (state.view > 0) viewer.go(state.view)
  app.dataset.ready = ''
  setTimeout(() => $('#poster')?.remove(), 500)
  $('#capture').disabled = false
  loading.hidden = true
}).catch(err => {
  console.warn('3D preview unavailable', err)
  app.classList.add('failed')
  const root = import.meta.env.BASE_URL
  $('#stage').insertAdjacentHTML('beforeend', `
    <div id="film">
      <video controls playsinline muted preload="none" poster="${root}porsche/cover.webp" src="${root}porsche/finishes.mp4"></video>
      <p role="status"></p>
      <div><button class="outline"></button><a href="${root}projects.html#case/porsche"></a></div>
    </div>`)
  $('#film button').onclick = () => location.reload()
  $('#film video').addEventListener('error', refreshLanguage)
  refreshLanguage()
})
