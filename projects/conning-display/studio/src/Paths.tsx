import { useEffect, useState, type RefObject } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Settings, Phase } from './studio'

interface PathProps extends Pick<Settings, 'layout' | 'gap' | 'scan'> {
  stage: RefObject<HTMLDivElement | null>
  pair: [string,string]
  positions: string
  phase: Phase
}

interface Curve { path: string; x: number; y: number }

function getGeometry(stage: HTMLElement, start: string, end: string) {
  const bounds = stage.getBoundingClientRect()
  const rect = (key: string) => {
    const r = stage.querySelector('[data-card="' + key + '"]')!.getBoundingClientRect()
    return {
      x: (n: number) => r.left - bounds.left - stage.clientLeft + r.width * n,
      y: (n: number) => r.top - bounds.top - stage.clientTop + r.height * n,
    }
  }
  const l = rect(start), r = rect(end), d = rect('depth')
  const flipped = l.x(.5)>r.x(.5)
  const scale = Math.max(.82, Math.min(bounds.width / 930, 1.22))
  const stacked = l.y(1)<=r.y(0)+1 || r.y(1)<=l.y(0)+1
  let link: Curve, back: Curve
  if (stacked) {
    const above = l.y(.5) < r.y(.5)
    const x1 = l.x(.48), x2 = r.x(.62), y1 = l.y(above ? .947 : .08), y2 = r.y(above ? .08 : .92)
    link = {
      path: `M${x1} ${y1} Q${x1} ${y2} ${x2} ${y2}`,
      x: (x1+x2)/2, y: (y1 + y2) / 2,
    }
  } else {
    const x1 = l.x(flipped ? .06 : .94)
    const x2 = r.x(flipped ? .94 : .06)
    const long = Math.abs(x1 - x2) > bounds.width * .2
    const y = Math.max(l.y(0),r.y(0)) + (Math.min(l.y(1),r.y(1))-Math.max(l.y(0),r.y(0)))*(long ? .14 : .435)
    const mid = (x1 + x2) / 2, lift = (long ? 11 : 18) * scale
    link = {
      path: `M${x1} ${y} Q${mid} ${y - lift * 2} ${x2} ${y}`,
      x: mid, y: y - lift - 15 * scale,
    }
  }
  // Depth can be underneath, above, or on the far side of ROT.
  if (d.y(0) < r.y(1) - 2 && d.y(1) > r.y(0) + 2) {
    const right = d.x(.5) > r.x(.5)
    const x1 = r.x(right ? .92 : .08), x2 = d.x(right ? .08 : .92)
    const y = d.y(.60)
    back = {path: `M${x1} ${y} Q${(x1+x2)/2} ${y-32*scale} ${x2} ${y}`,
      x:(x1+x2)/2, y:y-30*scale}
  } else {
    const below = d.y(.5) > r.y(.5)
    const sx = r.x(.69), sy = r.y(below ? .90 : .10)
    const ex = d.x(.49), ey = d.y(below ? .12 : .88)
    const cy = (r.y(below ? 1 : 0) + d.y(below ? 0 : 1)) / 2
    const mx = (sx + ex) / 2
    back = {
      path: `M${sx} ${sy} C${sx} ${cy} ${mx} ${cy} ${mx} ${cy} S${ex} ${cy} ${ex} ${ey}`,
      x: mx, y: cy,
    }
  }
  const separation = (r.x(.5) - l.x(.5)) * (flipped ? -1 : 1)
  // Suppress the overlay briefly while the anchors pass through one another.
  const visibility = stacked ? 1 : Math.min(1, Math.max(0, separation / bounds.width * 12 - 1))
  return { link, back, scale, visibility }
}

function Label({ at, scale, text }: { at: Curve; scale: number; text: string }) {
  const width = text.length * 13 + 19
  return (
    <g transform={`translate(${at.x} ${at.y}) scale(${scale})`}>
      <rect x={-width / 2} y="-13" width={width} height="26" rx="13" fill="#f5fbff" stroke="#c7e1f9" />
      <text y="4.5" fontSize="12.5" fontWeight="550" textAnchor="middle" fill="#1976d2">{text}</text>
    </g>
  )
}

export default function Paths({ stage, gap, layout, positions, pair:[start,end], scan, phase }: PathProps) {
  const [geo, setGeo] = useState<ReturnType<typeof getGeometry>>()
  const reduce = useReducedMotion()
  useEffect(() => {
    const root = stage.current!
    let frame = 0
    const measure = () => {
      const next = getGeometry(root,start,end)
      setGeo(prev => prev?.link.path === next.link.path && prev.back.path === next.back.path
        && prev.visibility === next.visibility ? prev : next)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    // Motion animates via transforms, which do not trigger ResizeObserver.
    const until = performance.now() + (reduce ? 0 : 780)
    function track() {
      measure()
      if (performance.now() < until) frame = requestAnimationFrame(track)
    }
    track()
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  }, [stage, layout, gap, start, end, positions, reduce])

  if (!geo) return null
  const { link, back, scale } = geo
  const idle = phase === 'idle'
  const target = idle || phase === 'target'
  return (
    <motion.svg className="paths pointer-events-none absolute inset-0 h-full w-full" aria-label="注意力路径"
      initial={{ opacity: 0 }} animate={{ opacity: geo.visibility }} exit={{ opacity: 0 }}>
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" orient="auto-start-reverse"
          markerWidth="5" markerHeight="5">
          <path d="M2 1L8 5 2 9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" fill="none" />
        </marker>
      </defs>
      <motion.g animate={{ opacity: phase === 'scan' ? .22 : phase === 'start' ? 0 : 1 }}>
        <motion.path d={link.path} fill="none" stroke="currentColor" strokeWidth={2.3 * scale}
          markerStart={idle ? 'url(#arrow)' : undefined} markerEnd={target ? 'url(#arrow)' : undefined}
          initial={false} animate={{ pathLength: phase === 'start' ? 0 : 1 }}
          transition={{ duration: reduce ? 0 : .55, ease: 'easeInOut' }} />
        <Label at={link} scale={scale} text="联读路径" />
      </motion.g>
      <AnimatePresence initial={false}>
        {scan && (idle || phase === 'scan') && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <path d={back.path} fill="none" stroke="currentColor" strokeDasharray="5 5" strokeLinecap="round"
              strokeWidth={1.85 * scale} markerEnd="url(#arrow)" opacity=".77" />
            {phase === 'scan' && !reduce &&
              <motion.circle r={3.6 * scale} fill="currentColor" style={{ offsetPath: `path("${back.path}")` }}
                initial={{ offsetDistance: '0%' }} animate={{ offsetDistance: '100%' }}
                transition={{ duration: .49, ease: 'easeInOut' }} />}
            <Label at={back} scale={scale} text="提交后回扫" />
          </motion.g>
        )}
      </AnimatePresence>
    </motion.svg>
  )
}
