import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BrainCircuit, Cpu, Hand, Footprints, X } from 'lucide-react'
import { ROBOT } from './config'
import { useLocale } from './language'
import { diagnosis } from './simulator'
import { silhouette } from './silhouette'
import { Alcove, DockSurface } from './Alcove'
import robotImage from './assets/robot.png'

const pinIcons = { head: BrainCircuit, core: Cpu, arm: Hand, leg: Footprints }
const location = ({ top, left }) => ({ top: top + '%', left: left + '%' })
const wave = [0.17, 0.29, 0.41, 0.25, 0.61, 0.81, 0.45, 1, 0.67, 0.4, 0.82, 0.53, 0.32, 0.55, 0.32, 0.22, 0.14]

function Light({ name, config, listening }) {
  return <span className={'light ' + name} style={{
    ...location(config), width: config.width + '%', height: config.height + '%',
    transform: 'translate(-50%, -50%) rotate(' + config.rotate + 'deg)',
  }}>
    <span className="inlay" />
    <span className="glow" />
    {listening && name === 'visor' && <span className="voice-strip">
      {wave.map((amplitude, i) => <i key={i} style={{
        height: amplitude * 100 + '%', animationDelay: -i * 0.177 + 's', animationDuration: 0.38 + 0.07 * (i % 5) + 's',
      }}/>)}
    </span>}
  </span>
}

function TempleRing() {
  const { width, height, rotate, stroke } = ROBOT.temple
  const w = width * ROBOT.width / 100
  const h = height * ROBOT.height / 100
  const ellipse = { cx: w/2, cy: h/2, rx: w/2, ry: h/2, pathLength: 100 }
  return <svg className="temple-led" viewBox={'0 0 ' + w + ' ' + h} fill="none" aria-hidden="true"
    style={{ ...location(ROBOT.temple), width: width+'%', height: height+'%',
      transform: 'translate(-50%, -50%) rotate('+ rotate +'deg)' }}>
    <ellipse {...ellipse} className="led-track" strokeWidth={stroke+2.5}/>
    <ellipse {...ellipse} className="led-base" strokeWidth={stroke}/>
    <ellipse {...ellipse} className="led-beam" strokeWidth={stroke} strokeLinecap="round"/>
    <ellipse {...ellipse} className="led-specular" strokeWidth={stroke * .43}/>
  </svg>
}

function Diagnostic({ pin, mode, data, unstable, close }) {
  const { t } = useLocale()
  const info = ROBOT.pins[pin]
  const Icon = pinIcons[pin]
  const panel = useRef(null)
  useLayoutEffect(() => {
    const card = panel.current
    const position = () => {
      const p = card.parentElement.getBoundingClientRect()
      const small = matchMedia('(max-width: 820px)').matches
      const maxX = document.documentElement.clientWidth - card.offsetWidth - 12
      const controls = document.querySelector('.controls')?.getBoundingClientRect()
      const ceiling = (document.querySelector('header')?.getBoundingClientRect().bottom ?? 0) + 14
      const floor = (document.querySelector('.dock')?.getBoundingClientRect().top ?? innerHeight) - 16
      const offset = Math.max(34, Math.min(88, innerWidth * 0.045))
      const right = pin === 'head' || (pin === 'leg' && p.x + offset + card.offsetWidth < controls?.left - 10)
      let x = small ? -card.offsetWidth / 2 : right ? offset : -offset - card.offsetWidth
      x = Math.min(maxX - p.x, Math.max(12 - p.x, x))
      const y = small ? (pin === 'leg' ? -card.offsetHeight - 36 : 36)
        : Math.max(ceiling - p.y, Math.min(-card.offsetHeight / 2, floor - p.y - card.offsetHeight))
      const lineX = small ? 0 : (right ? x : x + card.offsetWidth)
      const lineY = small ? (pin === 'leg' ? -36 : 36) : 0
      card.style.left = x + 'px'
      card.style.top = y + 'px'
      card.style.setProperty('--wire-width', Math.hypot(lineX, lineY) + 'px')
      card.style.setProperty('--wire-rotate', Math.atan2(lineY, lineX) + 'rad')
      card.style.setProperty('--wire-left', -x + 'px')
      card.style.setProperty('--wire-top', -y + 'px')
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(card)
    observer.observe(card.closest('.rig'))
    window.addEventListener('resize', position)
    return () => { window.removeEventListener('resize', position); observer.disconnect() }
  }, [pin])
  return <aside className="diagnostic" ref={panel} data-diagnostic id={'diagnostic-' + pin} aria-label={t(info.title)}>
    <div className="wire"/>
    <div className="diagnostic-body">
      <h3><Icon size={18} />{t(info.title)}<button aria-label={t('关闭诊断', 'Close diagnostics')} onClick={close}><X size={16}/></button></h3>
      <dl>{diagnosis(pin, mode, data, unstable).map(([label, value, warn]) =>
        <div key={label}><dt>{t(label)}</dt><dd className={warn ? 'warning' : ''}>{warn ? t(value, data.stability + '% · Conflict') : t(value)}</dd></div>)}</dl>
    </div>
  </aside>
}

function Hotspots({ mode, data, unstable, visible }) {
  const { t } = useLocale()
  const [pinned, setPinned] = useState(null)
  const [hover, setHover] = useState(null)
  const delay = useRef(null)
  const active = pinned || hover
  function close() {
    clearTimeout(delay.current)
    setPinned(null)
    setHover(null)
  }
  useEffect(() => {
    function outside(e) { if (!e.target.closest('.pin-slot')) close() }
    function onKey(e) { if (e.key === 'Escape') close() }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(delay.current)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', onKey)
    }
  }, [])
  return Object.entries(ROBOT.pins).map(([pin, config], index) => {
    const warn = unstable && pin === 'head'
    if (!visible && !warn) return null
    const opened = active === pin
    return <div key={pin} className={'pin-slot' + (warn ? ' alert' : '') + (opened ? ' open' : '')}
      style={{ ...location(config), '--delay': -index * 0.51 + 's' }}
      onPointerEnter={e => {
        if (e.pointerType === 'touch') return
        clearTimeout(delay.current)
        setHover(pin)
      }}
      onPointerLeave={() => { delay.current = setTimeout(() => setHover(null), 180) }}>
      <button className="pin" data-pin={pin} aria-label={t(config.region) + t('诊断 · ', ' · ') + t(config.title)}
        aria-expanded={opened} aria-controls={opened ? 'diagnostic-' + pin : undefined}
        onClick={() => {
          if (pinned === pin) close()
          else { setPinned(pin); setHover(null) }
        }}>
        {pin !== 'head' && <span/>}
      </button>
      {opened && <Diagnostic {...{ pin, mode, data, unstable, close }} />}
    </div>
  })
}

export function Robot({ mode, data, unstable, pins, parallax }) {
  const { t } = useLocale()
  const rig = useRef(null)
  const locked = mode === 'stopped'
  const listening = mode === 'listening'
  useEffect(() => {
    const node = rig.current
    if (!parallax || locked || mode === 'paused') return
    function move(e) {
      if (e.pointerType !== 'mouse') return
      node.style.setProperty('--dx', ((e.clientX / innerWidth - 0.5) * 9).toFixed(1) + 'px')
      node.style.setProperty('--dy', ((e.clientY / innerHeight - 0.5) * 5).toFixed(1) + 'px')
      node.closest('.console').style.setProperty('--shine', (e.clientX / innerWidth * 80 + 10).toFixed(1) + '%')
    }
    function reset() {
      node.style.removeProperty('--dx')
      node.style.removeProperty('--dy')
      node.closest('.console')?.style.removeProperty('--shine')
    }
    document.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', reset)
    return () => {
      reset()
      document.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', reset)
    }
  }, [parallax, locked, mode === 'paused'])

  return <section className="scene" aria-label={t('机器人与部位诊断','Robot diagnostics')}>
    <div className="stage-grid" aria-hidden="true">
      {[0,1,2,3].map(index => <svg key={index} viewBox="0 0 19 19" fill="none">
        <path d="M1 15V1H15M5 5h4L5 9Z" stroke="currentColor" strokeWidth=".95"/>
      </svg>)}
    </div>
    <div className="rig" ref={rig} style={{ aspectRatio: ROBOT.width + '/' + ROBOT.height }}>
      <div className="breath">
        {!locked && <Alcove/>}
        <svg className="defs" aria-hidden="true" width="0" height="0">
          <defs><clipPath id="robot-profile" clipPathUnits="objectBoundingBox">
            <path transform={'scale(' + 1 / ROBOT.width + ' ' + 1 / ROBOT.height + ')'} d={silhouette} clipRule="evenodd"/>
          </clipPath></defs>
        </svg>
        {listening && <div className="sound-rings" aria-hidden="true"><i/><i/><i/></div>}
        <div className={'portrait' + (ROBOT.useSilhouette ? ' clipped' : ' feathered')}>
          <img src={robotImage} draggable="false" alt={t('Silicolife SL-01 人形机器人','Silicolife SL-01 humanoid robot')} width={ROBOT.width} height={ROBOT.height}/>
          {!locked && <TempleRing/>}
          {Object.entries(ROBOT.lights).map(([name, config]) =>
            <Light key={name} {...{ name, config, listening }} />)}
        </div>
        {!locked && <DockSurface/>}
        {!locked && <Hotspots key={mode + pins} mode={mode} data={data} unstable={unstable} visible={pins}/>}
      </div>
    </div>
  </section>
}
