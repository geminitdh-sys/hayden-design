import { ArrowUpRight, Bluetooth, CloudSun, CornerUpRight, Maximize, Minimize, Moon, ShieldCheck, Signal, Volume2, VolumeX, Wifi } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { WheelIcon } from './Icons'
import { caseUrl, iconUrl } from '../portfolio'

const modes = [
  ['park', 'P', '驻车车控'],
  ['drive', 'D', '智驾巡航'],
  ['zen', null, '夜间专注'],
]

function Clock() {
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  return <time>{time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })}</time>
}

function StatusBar({ mode, onMode }) {
  const [full, setFull] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  const Full = full ? Minimize : Maximize
  function toggleFullscreen() {
    const action = full ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    action.catch(() => setFull(!!document.fullscreenElement))
  }
  return (
    <header className="status-bar absolute flex items-center justify-between">
      <div className="status-left flex items-center">
        {mode === 'park' ?
          <a className="design-link flex items-center" href={caseUrl} title="回到作品集查看设计过程">
            <img src={iconUrl} alt="" />设计手记<ArrowUpRight />
          </a> :
          <img className="inview" src={iconUrl} alt="视线之内" />}
        <span className="line" />
        <Clock />
        <div className="weather flex items-center"><CloudSun />24°C</div>
      </div>
      <nav className="modes glass flex" aria-label="场景切换">
        {modes.map(([id, gear, label]) => (
          <button className="flex items-center justify-center" key={id} onClick={() => onMode(id)}
            aria-pressed={mode === id}>
            {gear ? <b>{gear}</b> : <Moon />}{label}
          </button>
        ))}
      </nav>
      <div className="status-right flex items-center">
        <ShieldCheck /><Bluetooth /><Wifi />
        <span className="signal inline-flex items-center">5G<Signal /></span>
        {document.fullscreenEnabled && <><span className="line" />
          <button className="flex items-center justify-end" aria-label={full ? '退出全屏' : '进入全屏'} onClick={toggleFullscreen}><Full /></button>
        </>}
      </div>
    </header>
  )
}

function Speed({ drive, speedRef }) {
  const value = useRef(null)
  useEffect(() => {
    if (!drive) {
      value.current.textContent = '0'
      speedRef.current = 0
      return
    }
    let frame
    const start = performance.now()
    const tick = now => {
      const t = Math.min(1, Math.max(0, (now - start) / 6200))
      speedRef.current = 112 * t * (2 - t)
      const text = String(Math.round(speedRef.current))
      if (value.current.textContent !== text) value.current.textContent = text
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [drive, speedRef])
  return (
    <div className="speed-panel absolute">
      <div className="drive-meta flex items-center"><b>D</b><span className="noa flex items-center"><WheelIcon />NOA</span></div>
      <div className="speed flex items-baseline tabular-nums"><span ref={value}>0</span><span>km/h</span></div>
      <div className="drive-secondary">
        <div className="limit flex items-center justify-center">120</div>
        <div className="navigation glass inline-flex items-center">
          <CornerUpRight />
          <div><p>2.6 <small>km</small></p><p>向右驶入京承高速</p></div>
        </div>
      </div>
    </div>
  )
}

export default function HudOverlay({ mode, drive, zen, alert, muted, onMode, toggleAlert, toggleMute, speedRef }) {
  const Sound = muted ? VolumeX : Volume2
  return (
    <>
      <StatusBar {...{ mode, onMode }} />
      <section className="drive-ui" inert={!drive} aria-label="智能驾驶">
        <Speed {...{ drive, speedRef }} />
        <div className="triggers absolute flex items-center">
          <button className="glass flex items-center" aria-pressed={zen}
            onClick={() => onMode(zen ? 'drive' : 'zen')} title="夜间视觉降噪">
            <Moon />{zen ? '退出专注' : '夜间降噪'}
          </button>
          <button className="glass flex items-center" aria-pressed={alert}
            onClick={toggleAlert} title="模拟突发接管预警">
            <WheelIcon />{alert ? '解除预警' : '模拟接管'}
          </button>
        </div>
      </section>
      {alert && <>
        <div className="alert-edge absolute inset-0 pointer-events-none" />
        <div className="alert-card absolute flex items-center" role="alert">
          <WheelIcon />
          <strong>请立即接管方向盘</strong>
          <button aria-label={muted ? '开启提示音' : '关闭提示音'} onClick={toggleMute}><Sound /></button>
        </div>
      </>}
    </>
  )
}
