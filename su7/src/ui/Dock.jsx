import { useEffect, useState } from 'react'
import { Fan, Minus, Pause, Play, Plus, SkipBack, SkipForward } from 'lucide-react'
import cover from './cover.svg'

const tracks = [
  ['Midnight City', 'M83', 244],
  ['A Moment Apart', 'ODESZA', 234],
  ['Sunset Lover', 'Petit Biscuit', 237],
]

function Music() {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [elapsed, setElapsed] = useState(68)
  const [title, artist, duration] = tracks[index]
  function skip(step) {
    setIndex(i => (i + step + tracks.length) % tracks.length)
    setElapsed(0)
  }
  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setElapsed(t => t + 1), 1000)
    return () => clearInterval(timer)
  }, [playing])
  useEffect(() => { if (elapsed >= duration) skip(1) }, [elapsed, duration])
  const Toggle = playing ? Pause : Play
  return (
    <div className="music flex items-center">
      <img className="art" alt="" src={cover} style={{ filter: `hue-rotate(${index * 87}deg)` }} />
      <div className="song min-w-0">
        <p className="truncate">{title}</p>
        <p className="artist">{artist}</p>
        <input aria-label="音乐进度" type="range" className="scrub" value={elapsed} max={duration}
          style={{ '--played': `${elapsed * 100 / duration}%` }} onChange={e => setElapsed(+e.target.value)} />
      </div>
      <div className="transport flex items-center">
        <button aria-label="上一首" onClick={() => skip(-1)}><SkipBack /></button>
        <button className="play" aria-label={playing ? '暂停' : '播放'} onClick={() => setPlaying(!playing)}><Toggle /></button>
        <button aria-label="下一首" onClick={() => skip(1)}><SkipForward /></button>
      </div>
    </div>
  )
}

function Climate() {
  const [temp, setTemp] = useState(22)
  const [active, setActive] = useState(true)
  const adjust = delta => {
    setActive(true)
    setTemp(t => Math.min(32, Math.max(16, t + delta)))
  }
  return (
    <div className="climate flex items-center justify-center">
      <button className="fan" aria-pressed={active} aria-label="空调" onClick={() => setActive(!active)}><Fan /></button>
      <button aria-label="降低温度" onClick={() => adjust(-0.5)}><Minus /></button>
      <output>{active ? <>{temp.toFixed(1)}°</> : 'OFF'}</output>
      <button aria-label="升高温度" onClick={() => adjust(0.5)}><Plus /></button>
    </div>
  )
}

export default function Dock({ hidden }) {
  return (
    <footer className="dock glass absolute grid items-center tabular-nums" inert={hidden}>
      <Climate />
      <Music />
      <div className="energy flex items-center justify-center">
        <span className="battery" aria-label="电量"><i /></span>
        <span>86<span className="unit">%</span></span>
        <span className="range">645 <span className="unit">km</span></span>
        <span className="cltc">CLTC</span>
      </div>
    </footer>
  )
}
