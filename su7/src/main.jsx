import { Component, useCallback, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import Scene3D from './scene/Scene3D'
import HudOverlay from './ui/HudOverlay'
import ControlPanel from './ui/ControlPanel'
import Dock from './ui/Dock'
import useEarcon from './useEarcon'
import { caseUrl, english } from './portfolio'
import { assetUrl } from '../../src/lib/assetUrl'
import './styles.css'

// Leave a working route to the walkthrough if WebGL or the model fails.
class CockpitBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <main className="scene-message" lang={english ? 'en' : 'zh-CN'}>
      <img src={assetUrl('/su7/park.webp')} alt="SU7 HMI" />
      <p role="alert">{english ? 'The 3D scene could not load. It requires WebGL 2.' : '3D 场景未能载入。实时演示需要 WebGL 2 支持。'}</p>
      <a href={caseUrl + '#tasks'}>{english ? 'Explore the four scenarios →' : '查看四种场景的交互图解 →'}</a>
    </main>
  }
}

function App() {
  const [mode, setMode] = useState('park')
  const [view, setView] = useState('overview')
  const [revision, setRevision] = useState(0)
  const [low, setLow] = useState(false)
  const [lights, setLights] = useState(true)
  const [alert, setAlert] = useState(false)
  const [muted, setMuted] = useState(false)
  const speedRef = useRef(0)
  const earcon = useEarcon()
  const drive = mode !== 'park'
  const zen = mode === 'zen'

  // Spatial markers inspect a part. Only labelled controls change its setting.
  const inspect = useCallback((part) => {
    setView(part)
    setRevision(n => n + 1)
  }, [])
  function onAction(part) {
    inspect(part)
    if (part === 'ride') setLow(x => !x)
    if (part === 'lights') setLights(x => !x)
  }
  function onMode(next) {
    if (next === 'park') {
      earcon.stop()
      setAlert(false)
      inspect('overview')
    } else if (!drive || next === mode) {
      setRevision(n => n + 1)
    }
    setMode(next)
  }
  function toggleAlert() {
    if (alert || muted) earcon.stop()
    else earcon.start()
    setAlert(!alert)
    if (!alert) setRevision(n => n + 1)
  }
  function toggleMute() {
    if (muted) earcon.start()
    else earcon.stop()
    setMuted(!muted)
  }
  return (
    <main className={`hmi relative overflow-hidden tabular-nums ${drive ? 'driving' : ''} ${zen ? 'night' : ''} ${alert ? 'warning' : ''}`}>
      <Scene3D {...{ drive, zen, alert, view, revision, low, lights, speedRef }} onInspect={inspect} />
      <div className="vignette absolute inset-0 pointer-events-none" />
      <ControlPanel {...{ drive, view, low, lights, onAction, setLow, setLights }} onReset={() => inspect('overview')} />
      <HudOverlay {...{ mode, drive, zen, alert, muted, onMode, toggleAlert, toggleMute, speedRef }} />
      <Dock hidden={zen || alert} />
    </main>
  )
}

createRoot(document.getElementById('root')).render(<CockpitBoundary><App /></CockpitBoundary>)
