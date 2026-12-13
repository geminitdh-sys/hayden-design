import { useEffect, useLayoutEffect, useRef, useReducer, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft, AudioLines, Box, Check, CircleHelp, Crosshair, History, House, LockKeyhole,
  Orbit, Pause, Play, RotateCcw, Settings2, TriangleAlert, Wifi, X, BatteryCharging, ShieldCheck,
} from 'lucide-react'
import { MODES, STATES, SIM } from './config'
import { battery, initialState, telemetry, transition } from './simulator'
import { Robot } from './Robot'
import { LeftPanel, Perimeter } from './Readouts'
import { LanguageProvider, useLocale } from './language'
import './style.css'
import './scene.css'
import './glass.css'
import './silicolife.css'
import './alcove.css'
import './responsive.css'
import './portfolio.css'

const icons = [Orbit, AudioLines, Box, TriangleAlert, BatteryCharging]
const labels = ['待机巡航', '交互聆听', '任务执行', '系统不稳定', '休眠充能']
const signals = ['冰蓝 · 缓慢呼吸', '琥珀黄 · 分段旋转', '青蓝 · 匀速流动', '黄转红 · 不规则脉冲', '浅青白 · 渐亮呼吸']
const panes = { settings: '显示设置', events: '运行记录', guide: '模拟模式' }
const formatTime = time => new Date(time).toTimeString().slice(0, 8)
const defaults = { pins: true, parallax: true, motion: true }
const stopKey = 'silicolife.stopped.v2'
const settingsKey = 'silicolife.settings.v2'

function startSimulation() {
  const state = initialState()
  try {
    if (sessionStorage.getItem(stopKey) === '1') return transition(state, { type: 'stop' })
  } catch { /* Storage can be disabled for local files. */ }
  return state
}

function Logo() {
  return <div className="brand" aria-label="Silicolife">
    <svg viewBox="0 0 40 36" fill="currentColor" aria-hidden="true">
      <path d="M19 1 2 31h6L22 6zM24 9l-3 5 8 14H12l-3 5h29z"/>
      <path d="m19 17-5 8h10z" fill="#318dec"/>
    </svg>Silicolife
  </div>
}

function Clock() {
  const [time, setTime] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setTime(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return <time className="clock">{formatTime(time)}</time>
}

function Home() {
  const { t } = useLocale()
  const label = t('返回作品集', 'Back to projects')
  return <a className="home" href={import.meta.env.BASE_URL + '#projects'} title={label} aria-label={label}><ArrowLeft/></a>
}

function Language() {
  const { en, toggleLanguage } = useLocale()
  const label = en ? '切换为中文' : 'Switch to English'
  return <button className="round" id="language" title={label} aria-label={label} onClick={toggleLanguage}>
    <b>{en ? '中' : 'EN'}</b>
  </button>
}

function Header({ openPanel, mode }) {
  const { t } = useLocale()
  const status = { instability: '等待介入', charging: '已接入充能坞', paused: '已暂停', returning: '归位中' }
  return <header>
    <Home/>
    <Logo/>
    <span className="separator"/>
    <div className="model">SL-01</div>
    <div className="online" role="status"><i/>{t(status[mode] || '系统在线')}</div>
    <div className="header-right">
      <span className="signal"><Wifi size={18}/>12 ms</span>
      <span className="separator"/>
      <Clock/>
      <div className="tools">
        <Language/>
        <button className="round" title={t(panes.events)} aria-label={t(panes.events)} onClick={() => openPanel('events')}><History/></button>
        <button className="round" title={t(panes.settings)} aria-label={t(panes.settings)} onClick={() => openPanel('settings')}><Settings2/></button>
      </div>
    </div>
  </header>
}

function Controls({ mode, docked, dispatch }) {
  const { t, en } = useLocale()
  const paused = mode === 'paused'
  const returning = mode === 'returning'
  return <section className="controls" aria-label={t('安全控制', 'Safety controls')}>
    {mode === 'instability' ?
      <button className="physical intervene" data-action="confirm" title={t('取消冲突指令并返回待机', 'Cancel command and return to standby')}
        onClick={() => dispatch({ type: 'confirm' })}><ShieldCheck/>{t('确认介入', 'Cancel')}</button> :
    <button className="physical" data-action="pause" disabled={returning}
      onClick={() => dispatch({ type: 'pause' })}>
      {paused ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
      {paused ? t(docked ? '继续充能' : '继续动作', 'Resume') : t(docked ? '暂停充能' : '暂停动作', 'Pause')}
    </button>}
    <button className="physical" disabled={returning} data-action="return"
      onClick={() => dispatch({ type: 'return' })}>
      <House/>{returning ? t('归位中') : t('安全归位', 'Safe pose')}
    </button>
    <button className="physical e-stop" data-action="stop" onClick={() => dispatch({ type: 'stop' })}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" fill="none"/>
        <rect x="8" y="8" width="8" height="8" rx="1.3" fill="currentColor"/>
      </svg>{t('紧急制动', 'E-STOP')}{!en && <span>E-STOP</span>}
    </button>
  </section>
}

function Switch({ checked, onChange, children, className = '' }) {
  return <button role="switch" aria-checked={checked} className={'toggle ' + className} onClick={onChange}>
    {children}<span className="switch"/>
  </button>
}

function Dock({ current, dispatch, prefs, toggle, openPanel }) {
  const { t } = useLocale()
  const { mode, pausedFrom } = current
  const index = MODES.indexOf(pausedFrom || mode)
  return <footer>
    <Switch checked={prefs.pins} className="show-pins" onChange={() => toggle('pins')}>
      <Crosshair/>{t('部位热区', 'Pins')}
    </Switch>
    <div className="dock" role="group" aria-label={t('状态模拟器', 'Simulate a mode')} style={{ '--selected': Math.max(0, index), '--count': MODES.length }}>
      {index >= 0 && <div className="selection"/>}
      {MODES.map((id, i) => {
        const Icon = icons[i]
        return <button key={id} data-state={id} aria-pressed={index === i} title={t(labels[i]) + ' · ' + t(signals[i])}
          disabled={mode === 'returning'} onClick={() => dispatch({ type: 'switch', mode: id })}>
          <Icon/>{t(labels[i])}
        </button>
      })}
    </div>
    <button className="guide" title={t('查看光环图例与模拟说明', 'Light key and simulator guide')} onClick={() => openPanel('guide')}>{t('模拟模式')} <CircleHelp/></button>
  </footer>
}

function Drawer({ pane, close, events, prefs, toggle }) {
  const { t } = useLocale()
  const ref = useRef(null)
  useEffect(() => {
    const node = ref.current
    const dismiss = e => { if (!node.contains(e.target) && !e.target.closest('.tools,.guide')) close() }
    const escape = e => { if (e.key === 'Escape') close() }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    node.querySelector('button').focus({ preventScroll: true })
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  return <aside className={'drawer ' + pane} ref={ref} aria-label={t(panes[pane])}>
    <h2>{t(panes[pane])}<button aria-label={t('关闭面板', 'Close panel')} onClick={close}><X/></button></h2>
    {pane === 'events' && <ol>{events.map(({ at, text, mode }, i) =>
      <li key={at + '-' + i} className={mode}><time>{formatTime(at)}</time>{t(text)}</li>)}</ol>}
    {pane === 'settings' && <>
      {Object.entries({ pins: t('显示部位热区','Show diagnostic pins'), parallax: t('鼠标视差','Pointer parallax'), motion: t('呼吸与扫描动效','Light and scan effects') }).map(([key, label]) =>
        <Switch key={key} checked={prefs[key]} onChange={() => toggle(key)}>{label}</Switch>)}
      <p>{t('关闭热区后仍会显示太阳穴状态环。系统不稳定时，可以点击光环查看冲突详情。', 'The temple ring stays visible even with pins hidden. During instability, select the ring for details.')}</p>
    </>}
    {pane === 'guide' && <>
      <p>{t('SL-01 的太阳穴光环随场景变化。开启部位热区后，悬停查看诊断，点击固定，按 Esc 收起。', 'The temple ring shows the current mode. Hover over a pin for diagnostics, select to keep it open or press Esc to close.')}</p>
      <ul className="signal-key">{MODES.map((id, i) =>
        <li key={id}><i className={id}/><strong>{t(labels[i])}</strong>{t(signals[i])}</li>)}</ul>
      <p>{t('「确认介入」会取消冲突指令。安全归位后回到待机。紧急制动需手动复位。', 'Cancel dismisses a conflicting command. Safe pose returns SL-01 to standby. E-STOP requires a manual reset.')}</p>
      <p>{t('所有数据与控制均为本地模拟，未接入实体机器人或麦克风。', 'All controls and readings are simulated locally. No robot or microphone is connected.')}</p>
    </>}
  </aside>
}

function Locked({ reset }) {
  const { t } = useLocale()
  const ref = useRef(null)
  useEffect(() => { ref.current.focus({ preventScroll: true }) }, [])
  return <section className="lock-panel" role="alertdialog" aria-modal="true" aria-labelledby="locked-title" aria-describedby="locked-desc">
    <div className="lock-nav"><Home/><Language/></div>
    <div className="kicker"><LockKeyhole/>E-STOP</div>
    <h1 id="locked-title">{t('紧急制动')}</h1>
    <p id="locked-desc">{t(STATES.stopped.intent)}</p>
    <button className="physical" data-action="reset" ref={ref} onClick={reset}><RotateCcw/>{t('确认安全并复位', 'Confirm safety and reset')}</button>
    <small>{t('模拟模式 · 动作已锁定', 'Simulation · Motion locked')}</small>
  </section>
}

function App() {
  const { t } = useLocale()
  const [current, dispatch] = useReducer(transition, undefined, startSimulation)
  const { mode, pausedFrom, message } = current
  const [sample, tick] = useReducer(x => x + 1, 0)
  const [pane, setPane] = useState(null)
  const [prefs, setPrefs] = useState(() => {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(settingsKey)) } }
    catch { return defaults }
  })
  const locked = mode === 'stopped'
  const unstable = mode === 'instability'
  const docked = mode === 'charging' || pausedFrom === 'charging'
  const data = telemetry(mode, sample, unstable, battery(current))
  const toggle = key => {
    const next = { ...prefs, [key]: !prefs[key] }
    setPrefs(next)
    try { localStorage.setItem(settingsKey, JSON.stringify(next)) } catch { /* file / private browsing */ }
  }
  const openPanel = key => setPane(pane === key ? null : key)

  useLayoutEffect(() => {
    document.documentElement.dataset.mode = mode
    try {
      if (locked) sessionStorage.setItem(stopKey, '1')
      else sessionStorage.removeItem(stopKey)
    } catch { /* The in-memory interlock still applies. */ }
  }, [mode, locked])

  useEffect(() => {
    if (locked) {
      setPane(null)
      return
    }
    const interval = setInterval(tick, SIM.sampleMs)
    let timer
    if (mode === 'executing') timer = setInterval(() => dispatch({ type: 'progress' }), SIM.stepMs)
    if (mode === 'returning') timer = setTimeout(() => dispatch({ type: 'returned' }), SIM.returnMs)
    return () => { clearInterval(interval); clearInterval(timer) }
  }, [mode])
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => dispatch({ type: 'clearMessage' }), 3000)
    return () => clearTimeout(timer)
  }, [message])

  return <div className={'console' + (prefs.motion ? '' : ' reduce')} data-mode={mode} data-docked={docked}>
    <Robot mode={mode} unstable={unstable} data={data} pins={prefs.pins} parallax={prefs.parallax}/>
    {locked ? <Locked reset={() => dispatch({ type: 'reset' })}/> :
      <>
        <Header openPanel={openPanel} mode={mode}/>
        <main>
          <LeftPanel key={mode} {...current} data={data} unstable={unstable} docked={docked} sample={sample}/>
          <div className="right-panel">
            <Perimeter unstable={unstable}/>
            <Controls mode={mode} docked={docked} dispatch={dispatch}/>
          </div>
        </main>
        <Dock {...{ current, dispatch, prefs, toggle, openPanel }}/>
        {message && <div role="status" className="toast"><Check/>{t(message)}</div>}
        {pane && <Drawer key={pane} {...{ pane, prefs, toggle }} events={current.events} close={() => setPane(null)}/>}
      </>}
  </div>
}

createRoot(document.getElementById('root')).render(<LanguageProvider><App/></LanguageProvider>)
