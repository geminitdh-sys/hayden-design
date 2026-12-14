import { useId } from 'react'

const hull = 'M72 2C39 2 14 58 14 112V467Q14 478 25 478H119Q130 478 130 467V112C130 58 105 2 72 2Z'
const deck = 'M72 8C43 8 20 61 20 112V465Q20 472 27 472H117Q124 472 124 465V112C124 61 101 8 72 8Z'
const tiers = [
  'M26 91L42 78H102L118 91V165L110 173H34L26 165Z',
  'M32 95L45 85H99L112 95V156L105 163H39L32 156Z',
  'M39 92H105L112 98H143V117H108V146L101 153H43L36 146V117H1V98H32Z',
]
const bays = [184, 239, 294, 349]
const sides = [0, 1]

export default function Vessel() {
  const id = useId()
  const paint = (name: string) => `url(#${id}-${name})`
  const line = '#64748B'

  return (
    <svg width="100%" height="100%" viewBox="0 0 144 480" fill="none"
      stroke={line} strokeWidth="1.2" strokeLinejoin="round" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-hull`}>
          <stop stopColor="#c6cdd4" />
          <stop offset=".035" stopColor="#fff" />
          <stop offset=".5" stopColor="#f5f7f9" />
          <stop offset=".965" stopColor="#eff2f5" />
          <stop offset="1" stopColor="#b1bbc5" />
        </linearGradient>
        <linearGradient id={`${id}-deck`}>
          <stop stopColor="#c2cbd3" />
          <stop offset=".08" stopColor="#e1e6ea" />
          <stop offset=".53" stopColor="#edf0f3" />
          <stop offset=".92" stopColor="#d8dee4" />
          <stop offset="1" stopColor="#c0cad4" />
        </linearGradient>
        <linearGradient id={`${id}-top`} x2=".26" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".85" stopColor="#f2f4f6" />
          <stop offset="1" stopColor="#dce2e7" />
        </linearGradient>
        <linearGradient id={`${id}-face`} x2="0" y2="1">
          <stop stopColor="#d3dbe1" />
          <stop offset="1" stopColor="#a4afba" />
        </linearGradient>
        <radialGradient id={`${id}-cap`} cx=".33" cy=".24" r=".77">
          <stop stopColor="#fff" />
          <stop offset=".4" stopColor="#f9fafb" />
          <stop offset="1" stopColor="#bdc7d0" />
        </radialGradient>
      </defs>

      {/* Continuous parallel body and square transom */}
      <path d={hull} fill={paint('hull')} fillOpacity=".84" strokeWidth="2" />
      <path d={deck} fill={paint('deck')} fillOpacity=".8" strokeOpacity=".72" />
      <path d="M17 123V464M127 123V464M27 475H117" stroke="#fff" />

      {/* Forecastle, anchor chains, paired winches and mooring drums */}
      <path d="M32 70Q72 61 112 70M72 13V61" strokeOpacity=".5" />
      <path d="M69 18H75V32H69Z" fill={paint('hull')} />
      {sides.map(side => (
        <g key={side} transform={side ? 'translate(144 0) scale(-1 1)' : undefined}>
          <path d="M50 24L57 45V61M43 55L37 75" strokeWidth="2.5" />
          <rect x="45" y="42" width="18" height="12" rx="2" fill={paint('top')} />
          <path d="M49 44V52M53 44V52M59 44V52" strokeOpacity=".8" strokeWidth="2" />
          <circle cx="36" cy="74" r="5" fill={paint('face')} />
          <circle cx="36" cy="73" r="3.5" fill="#fff" />
          <path d="M23 127V166M23 178V401M23 409V448" stroke="#fff" strokeWidth="2" />
        </g>
      ))}

      {/* Three projecting decks with full-width bridge wings */}
      {tiers.map((d, index) => (
        <g key={d}>
          <path d={d} transform="translate(0 4)" fill={paint('face')} strokeOpacity=".65" />
          <path d={d} fill={paint('top')} strokeWidth={index === 2 ? 1.7 : 1.2} />
        </g>
      ))}
      <rect x="6" y="102" width="132" height="10" rx="1" fill={paint('deck')} strokeOpacity=".6" />
      <path d="M14 102V112M23 102V112M32 102V112M112 102V112M121 102V112M130 102V112" strokeOpacity=".58" />
      <path d="M43 98H101V141L96 146H48L43 141Z" fill={paint('top')} strokeOpacity=".7" />
      <path d="M72 101V139M51 113H93M59 130H85" strokeWidth="5" strokeOpacity=".65" />
      <path d="M72 100V138M51 112H93M59 129H85" strokeWidth="3" stroke="#fff" />
      <circle cx="72" cy="111" r="7" fill={paint('cap')} />
      {[51, 93].map(x => <circle key={x} cx={x} cy="130" r="6" fill={paint('cap')} />)}

      {/* Repeating long hatch covers and cross-deck walkways */}
      {bays.map(y => (
        <g key={y} transform={`translate(0 ${y})`}>
          <path d="M21 -5H123M21 50H123" strokeOpacity=".45" />
          <rect x="28" y="1" width="88" height="48" rx="2" fill={paint('face')} strokeOpacity=".68" />
          {[30, 51.5, 73, 94.5].map(x => (
            <g key={x} transform={`translate(${x} 0)`}>
              <rect width="19.5" height="46" rx="1.3" fill={paint('top')} strokeOpacity=".84" />
              <path d="M5 4V42M10 4V42M15 4V42" strokeOpacity=".19" strokeWidth="1.4" />
            </g>
          ))}
          <path d="M19 5V17M125 5V17M19 29V41M125 29V41" strokeWidth="3" strokeOpacity=".8" />
        </g>
      ))}

      {/* Aft machinery block, intake grilles and mooring deck */}
      <rect x="27" y="409" width="90" height="43" rx="3" fill={paint('face')} />
      <rect x="27" y="406" width="90" height="42" rx="3" fill={paint('top')} />
      {[33, 92].map(x => (
        <g key={x} transform={`translate(${x} 413)`}>
          <rect width="19" height="28" fill={paint('deck')} />
          <path d="M3 5H16M3 11H16M3 17H16M3 23H16" strokeWidth="2.5" strokeOpacity=".68" />
        </g>
      ))}
      <rect x="57" y="411" width="30" height="34" rx="4" fill={paint('face')} />
      <rect x="57" y="408" width="30" height="33" rx="4" fill={paint('hull')} />
      <g fill={line} fillOpacity=".69">
        <circle cx="66" cy="418" r="4" />
        <circle cx="78" cy="418" r="4" />
        <circle cx="66" cy="430" r="4" />
        <circle cx="78" cy="430" r="4" />
      </g>
      <path d="M50 460H94M50 465H94" strokeOpacity=".62" />
      {[34, 110].map(x => <circle key={x} cx={x} cy="462" r="6" fill={paint('cap')} />)}
    </svg>
  )
}
