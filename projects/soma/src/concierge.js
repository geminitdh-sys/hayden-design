import { t } from './language.js'
import { actionIcons, dayIcons } from './icons.js'
import { times, fleetSize } from './model.js'

export const guidance = `
<section id="guidance" aria-label="SOMA 空间指令">
  <div class="whisper">
    <span class="voice" aria-hidden="true">${'<i></i>'.repeat(7)}</span>
    <span id="message" role="status"></span>
  </div>
  <div class="commands">
    <button id="roof"></button>
    <div class="day">
      <button id="time"></button>
      <button id="selectTime" title="时序光影" aria-label="时序光影" aria-expanded="false" aria-controls="periods">${actionIcons.down}</button>
      <div id="periods" role="group" aria-label="选择时序光影" hidden>
        ${times.map((label, i) => `<button data-period="${i}">${dayIcons[i]}${label}</button>`).join('')}
      </div>
    </div>
    <button id="frost"></button>
    <button id="summon"></button>
  </div>
</section>
<div id="hint" aria-hidden="true">点击唤醒空间指令</div>
`

export function createConcierge(model, world, setIntent, audio) {
  const get = (id) => document.getElementById(id)
  const section = get('guidance')
  const portrait = matchMedia('(orientation: portrait)')
  let previous = 0,
    action = 'welcome',
    lastText = '',
    focusedUntil = 0
  const label = (id, icon, text, pressed) => {
    const el = get(id)
    el.innerHTML = icon + '<span>' + text + '</span>'
    if (pressed != null) el.setAttribute('aria-pressed', String(pressed))
  }
  function updateButtons() {
    label(
      'roof',
      model.roof ? actionIcons.close : actionIcons.open,
      model.roof ? t('闭合天穹', 'Close roof') : t('开启天穹', 'Open roof'),
      model.roof,
    )
    const next = (model.period + 1) % 3
    label('time', dayIcons[next], times[next])
    get('time').title = t(`当前为${times[model.period]}，切换至${times[next]}`, `Now ${times[model.period]}. Switch to ${times[next]}.`)
    document
      .querySelectorAll('[data-period]')
      .forEach((el, i) => el.setAttribute('aria-pressed', String(i === model.period)))
    label(
      'frost',
      model.privacy ? actionIcons.clear : actionIcons.glass,
      model.privacy ? t('恢复通透', 'Clear glass') : t('隐私雾化', 'Frost glass'),
      model.privacy,
    )
    label(
      'summon',
      actionIcons.fleet,
      model.intent === 2 ? t('召回微机群', 'Recall drones') : t('召唤微机群', 'Call drones'),
      model.intent === 2,
    )
  }
  function announce(what) {
    action = what
    focusedUntil = 0
    section.classList.remove('listen')
    updateButtons()
    feedback()
  }
  function whisper() {
    const { period, travel, roof, privacy, frost, autonomy, careTime } = model
    switch (action) {
      case 'roof':
        if (roof) {
          if (travel < 0.14) return t('正在解锁天穹，顶棚面板已依次抬升。', 'The roof is unlocking. Each panel lifts in turn.')
          if (travel < 1) return t('正在收起顶棚，湖风会从上方吹进来。', 'The roof is sliding back to let the lake breeze in.')
          return period === 2
            ? t('天穹已开启。我调暗了室内灯光，抬头就能看到银河。', 'I’ve dimmed the lights. Look up to see the Milky Way.')
            : t('天穹已开启 · 室外 19°C · 已为你滤去强风噪音', 'Roof open · 19°C outside · Wind noise filtered')
        }
        return travel > 0 ? t('正在闭合天穹，我会慢慢减弱室内的气流。', 'The roof is closing. The breeze will ease.') : t('天穹已闭合，室内已恢复静风。', 'The roof is closed. The air is still again.')
      case 'frost':
        if (privacy)
          return frost < 0.99
            ? t('玻璃正从下方逐渐雾化，我会为你保留自然光。', 'The glass is frosting from below to keep the daylight in.')
            : t('外部视线已隔开，我为你留了一室柔光。', 'The room is private, with soft light still coming through.')
        return frost > 0.01 ? t('正在恢复玻璃通透度。', 'The glass is clearing.') : t('视野已打开，山湖就在眼前。', 'The lake and mountains are back in view.')
      case 'time':
        if (model.weatherProgress < 0.9)
          return t(`正在切换至${times[period]}，室内光线会随天色变化。`, `The light indoors is shifting with the sky to ${times[period].toLowerCase()}.`)
        if (privacy) return t(`${times[period]}光线已就绪，玻璃仍为你保留隐私。`, `${times[period]} is here. The glass stays frosted for privacy.`)
        return [
          t('晨雾回到湖面，我调柔了室内的光线。', 'Mist settles on the lake. I’ve softened the light inside.'),
          t('落日正洒向湖面，我为你留了一盏暖灯。', 'Sunset spills across the lake. I’ve left a warm light on.'),
          roof ? t('星河已在头顶。天穹会为你保持开启。', 'The Milky Way is overhead. I’ll leave the roof open.') : t('夜色已至。需要我打开天穹，陪你看星星吗？', 'Night has fallen. Shall I open the roof for stargazing?'),
        ][period]
      case 'fleet':
        if (careTime < 0.55) return t('正在打开窗边的微机舱。', 'I’m opening the drone bay by the window.')
        if (careTime < 2.55) return t(`${fleetSize(autonomy)} 台微型机器人正从窗边出舱。`, `${fleetSize(autonomy)} drones are leaving the bay by the window.`)
        if (!autonomy) return t('机器人正在巡检。未经授权，我不会主动净化。', 'The drones are observing. Filtration is paused.')
        if (careTime < 5.1) return t('正在检查橄榄树的叶面湿度，同时回收空气微粒。', 'I’m checking the olive leaves for moisture and filtering the air.')
        return t('叶面湿度适宜。微机群会继续为你净化空气。', 'Leaf moisture is healthy. The drones will keep cleaning the air.')
      case 'recall':
        return model.docked
          ? t('微机群已归舱，巡检记录已更新。', 'Drones docked. The inspection log is up to date.')
          : t('正在召回微机群，我会等它们归舱再关闭舱门。', 'The drones are returning. I’ll close the bay once they dock.')
      case 'sanctuary':
        return t('我已为你静默外界信息，留一点安静的时间。', 'I’ve muted notifications so you can enjoy the quiet.')
      case 'synthesis':
        return t('思维拓扑已展开，我会在这里和你一起梳理灵感。', 'Your thought map is open. Let’s connect your ideas.')
      case 'permissions':
        return !autonomy
          ? t('我会保持观察，等你下达指令。', 'I’ll observe and wait for your permission.')
          : autonomy >= 0.75
            ? t('我会主动协调空间里的巡检和维护。', 'I’ll coordinate inspections and maintenance for you.')
            : t('我们一起照看这里，你随时可以调整我的权限。', 'We’ll care for this space together. You can adjust my role anytime.')
      case 'wake':
        return t('我在。想让湖风吹进来，还是为你换一片星空？', 'I’m here. Would you like a lake breeze or a starry sky?')
      case 'look':
        if (travel !== Number(roof))
          return roof ? t('顶棚正在收起，湖风会从上方吹进来。', 'The roof is sliding back to let the lake breeze in.') : t('正在闭合天穹，我会慢慢减弱室内的气流。', 'The roof is closing. The breeze will ease.')
        return roof
          ? t('天穹已敞开。一起看看头顶的' + (period === 2 ? '银河。' : '流云。'), period === 2 ? 'The roof is open. Look up at the Milky Way.' : 'The roof is open. Watch the clouds drift by.')
          : t('这是可以收起的天穹。要我为你打开它吗？', 'The roof retracts. Shall I open it for you?')
      default:
        return portrait.matches
          ? t('我是 SOMA，你的空间管家。\n湖风微凉，要我打开天穹吗？', 'I’m SOMA, your home companion.\nShall I open the roof for a breeze?')
          : t('我是 SOMA，你的空间管家。湖风微凉，要我为你打开天穹吗？', 'I’m SOMA, your home companion. Shall I open the roof for a lake breeze?')
    }
  }
  function feedback() {
    const text = whisper()
    if (text !== lastText) {
      lastText = text
      const el = get('message')
      el.textContent = text
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        el.animate(
          [
            { opacity: 0.18, transform: 'translateY(3px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 455 },
        )
    }
    if (focusedUntil && performance.now() > focusedUntil) {
      focusedUntil = 0
      section.classList.remove('listen')
    }
  }
  function wake() {
    get('ui').inert = false
    announce('wake')
    focusedUntil = performance.now() + 3700
    section.classList.add('listen')
  }
  function routeIntent(i) {
    if (model.view === 3) world().view(0)
    if (model.intent !== 2) previous = model.intent
    if (i === 2 && model.intent !== 2) {
      model.careTime = 0
      if (model.view !== 0 && model.view !== 2) world().view(0)
    }
    setIntent(i)
    announce(['sanctuary', 'synthesis', 'fleet'][i])
  }
  function showTime(open) {
    get('periods').hidden = !open
    get('selectTime').setAttribute('aria-expanded', String(open))
  }
  function changeTime(i) {
    if (model.period !== i) model.weatherProgress = 0
    model.period = i
    showTime(false)
    if (i === 2 && model.roof) world().view(3)
    else if (model.view === 1 || (model.view === 3 && (!model.roof || model.travel === 1)))
      world().view(0)
    announce('time')
  }
  get('roof').onclick = () => {
    model.roof = !model.roof
    audio.breeze(model.roof)
    world().demonstrateRoof()
    announce('roof')
  }
  get('time').onclick = () => changeTime((model.period + 1) % 3)
  get('selectTime').onclick = () => showTime(get('periods').hidden)
  document.querySelectorAll('[data-period]').forEach((btn, i) => (btn.onclick = () => changeTime(i)))
  for (const event of ['pointerdown', 'focusin'])
    document.addEventListener(event, (e) => {
      if (!get('periods').hidden && !e.target.closest('.day')) showTime(false)
    })
  document.addEventListener('keydown', (e) => {
    if (get('periods').hidden || !['Escape', 'h', 'H'].includes(e.key)) return
    if (e.key === 'Escape') get('selectTime').focus()
    showTime(false)
  })
  get('frost').onclick = () => {
    model.privacy = !model.privacy
    if (model.view !== 0) world().view(0)
    announce('frost')
  }
  get('summon').onclick = () => {
    if (model.intent !== 2) routeIntent(2)
    else {
      if (model.view === 2) world().view(0)
      setIntent(previous)
      announce('recall')
    }
  }
  function localize() {
    section.setAttribute('aria-label', t('SOMA 空间指令', 'SOMA commands'))
    get('hint').textContent = t('点击唤醒空间指令', 'Tap to wake SOMA')
    get('selectTime').title = t('时序光影', 'Time of day')
    get('selectTime').setAttribute('aria-label', get('selectTime').title)
    get('periods').setAttribute('aria-label', t('选择时序光影', 'Choose a time of day'))
    document.querySelectorAll('[data-period]').forEach((el, i) => {
      el.lastChild.nodeValue = times[i]
    })
    updateButtons()
    feedback()
  }
  return { routeIntent, feedback, announce, wake, localize }
}
