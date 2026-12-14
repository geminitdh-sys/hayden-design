import { ArrowDown, ArrowLeft, ArrowRight, Clock3, Compass, Gauge, MapPin, RotateCw, Route, Ship, Waves, Wind } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import Vessel from './Vessel'

const motionFields = [
  { label: 'BOW', value: '+0.10', Icon: ArrowRight, step: 2 },
  { label: 'LONG', value: '-0.30', Icon: ArrowDown, step: 1 },
  { label: 'STERN', value: '-0.20', Icon: ArrowLeft, step: 0 },
]

export function Maneuver({ focus, detailed }: { focus: number[]; detailed: boolean }) {
  const reduce = useReducedMotion()
  return (
    <>
      <h2><Ship />Maneuvering &amp; Propulsion</h2>
      <div className="maneuver-body">
        <div className="plot" aria-hidden>
          <div className="plot-rings" />
          <div className="vessel"><Vessel /></div>
        </div>
        <div className="fields flex flex-col justify-around">
          {motionFields.map(({ label, value, Icon, step }) => {
            const selected = focus.includes(step)
            return (
              <div key={label} className="field relative" data-field={label} data-focused={selected}>
                <motion.div initial={false} className="field-border absolute inset-0"
                  animate={{ opacity: selected ? 1 : 0, backgroundColor: detailed ? '#cfe7ff' : '#f6fbff94' }}>
                  {step > 0 && <span>{step}</span>}
                  {selected && !reduce && <motion.div className="breath absolute inset-0"
                    animate={{ opacity: [.2, .85, .2] }} transition={{ repeat: Infinity, duration: 2.2 }} />}
                </motion.div>
                <div className="relative">
                  <div className="field-name flex items-center">{label}<Icon /></div>
                  <div className="field-number">{value} <small>kn</small></div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

const ticks = Array.from({ length: 61 }, (_, i) => i - 30)
export function Rotation() {
  return (
    <>
      <h2><RotateCw />ROT</h2>
      <div className="rot-dial absolute">
        <svg viewBox="0 0 240 218" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="dial" x2="0" y2="1">
              <stop stopColor="white" stopOpacity=".85" />
              <stop offset="1" stopColor="white" stopOpacity=".05" />
            </linearGradient>
          </defs>
          <circle cx="120" cy="115" r="87" fill="url(#dial)" />
          <path d="M38 172.4A100 100 0 1 1 202 172.4" stroke="#c1ccd6" strokeWidth="1" />
          {ticks.map(tick => {
            const major = tick % 5 === 0
            return (
              <path key={tick} transform={'rotate(' + tick * 4.16 + ' 120 115)'}
                d={'M120 16v' + (major ? 13 : 6)}
                stroke={major ? '#616f80' : '#99a9b8'} strokeWidth={major ? 2.1 : 1.1}
                strokeLinecap="round" />
            )
          })}
          {[-30, -15, 0, 15, 30].map(value => {
            const rad = value * 4.16 * Math.PI / 180
            return (
              <text key={value} x={120 + 72 * Math.sin(rad)} y={119 - 72 * Math.cos(rad)}
                textAnchor="middle" fontSize="13" fontWeight="500" fill="#64748b">
                {value > 0 ? '+' : ''}{value}
              </text>
            )
          })}
          <path d="M120 15a100 100 0 0 1 21.6 2.36" stroke="#1976d2" strokeWidth="5" strokeLinecap="round" />
          <path d="M114 8h12l-6 23Z" fill="#1976d2" transform="rotate(12.48 120 115)" />
        </svg>
        <div className="rotation absolute inset-0 flex flex-col items-center justify-center">
          <strong>+3.0</strong><small>°/min</small>
        </div>
      </div>
    </>
  )
}

export function Speed({ focus, playing }: { focus: boolean; playing: boolean }) {
  return (
    <>
      <h2><Gauge />Speed</h2>
      <div className="speed-body flex flex-col justify-evenly">
        {['SOG', 'STW'].map((label, index) => (
          <div key={label} data-field={label} data-focused={focus && !index} className="speed-reading relative">
            <motion.div initial={false} className="field-border absolute inset-0"
              animate={{ opacity: focus && !index ? 1 : 0 }}>
              {playing && focus && index === 0 && <div className="panel-light absolute inset-0" />}
            </motion.div>
            <div className="relative flex items-baseline justify-between">
              <div className="speed-name">{label}</div>
              <div className="speed-number">{index ? '0.4' : '0.3'} <small>kn</small></div>
            </div>
            <svg viewBox="0 0 200 20" fill="none" className="relative" aria-hidden>
              <path d="M1 6h198" stroke="#a1b0bf" strokeWidth="1.4" strokeLinecap="round" />
              {Array.from({ length: 31 }, (_, i) => (
                <path key={i} d={'M' + (1 + i * 6.6) + ' 6v' + (i % 5 ? 5 : 10)}
                  stroke="#95a6b7" strokeWidth={i % 5 ? 1 : 1.6} />
              ))}
              <path d={'M1 6h' + (index ? 79.2 : 59.4)} stroke="#536c84" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M-4 0h8l-4 7Z" fill="#495f76" transform={'translate(' + (index ? 80.2 : 60.4) + ' 0)'} />
            </svg>
          </div>
        ))}
      </div>
    </>
  )
}

export const smallInstruments = {
  depth: { Icon: Waves, title: 'Depth', value: <>15.5 <small>m</small></> },
  heading: { Icon: Compass, title: 'Heading', value: <>195.0°</> },
  route: { Icon: Route, title: 'Route', value: <>WP 04</> },
  wind: { Icon: Wind, title: 'Wind', value: <>5.2 <small>kn</small></> },
  time: { Icon: Clock3, title: 'Time', value: <>14:32</> },
  position: { Icon: MapPin, title: 'Position', value: <span>31°14.6′ N<br/>121°29.8′ E</span> },
}

export function Small({ name }: { name: keyof typeof smallInstruments }) {
  const { Icon, title, value } = smallInstruments[name]
  return (
    <>
      <h2><Icon />{title}</h2>
      <div className="small-value">{value}</div>
    </>
  )
}
