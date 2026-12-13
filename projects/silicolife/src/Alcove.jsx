import { memo } from 'react'

// All three layers share the portrait's coordinate system. The base sits
// behind the photo and the contact light passes in front of the feet.
const particles = Array.from({ length: 46 }, (_, i) => ({
  left: (3 + ((i * 59) % 94)) + '%',
  bottom: ((i * 31) % 18) + '%',
  '--size': (i % 7 === 0 ? 3 : 1 + i % 2) + 'px',
  '--rise': -(19 + ((i * 39) % 72)) + '%',
  animationDelay: -(i * 2.37 % 14) + 's',
  animationDuration: (8 + (i * 3.19 % 7)) + 's',
}))

function Platform() {
  return <svg className="base-plate" viewBox="0 0 700 166" fill="none">
    <defs>
      <linearGradient id="dock-metal">
        <stop stopColor="#7c97b4"/><stop offset=".03" stopColor="#e0f6ff"/>
        <stop offset=".08" stopColor="#88a8bd"/><stop offset=".28" stopColor="#c6e4f2"/>
        <stop offset=".49" stopColor="#f4fdff"/><stop offset=".69" stopColor="#bccde3"/>
        <stop offset=".88" stopColor="#6c8da7"/><stop offset=".94" stopColor="#cbe1f1"/>
        <stop offset=".975" stopColor="#f4ffff"/><stop offset="1" stopColor="#7793ae"/>
      </linearGradient>
      <radialGradient id="dock-basin">
        <stop stopColor="#82b6cd"/><stop offset=".53" stopColor="#b2e8f2"/>
        <stop offset=".76" stopColor="#d4faff"/><stop offset=".9" stopColor="#77d8ee"/>
        <stop offset=".99" stopColor="#c9eeff"/>
      </radialGradient>
      <radialGradient id="dock-contact">
        <stop stopColor="#223c4e" stopOpacity=".82"/><stop offset="1" stopColor="#245065" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="350" cy="106" rx="310" ry="48" fill="#4e738c" opacity=".37" className="plate-shadow"/>
    <path d="M30 75h640v19a320 54 0 0 1-640 0Z" fill="url(#dock-metal)" stroke="#eefbff" strokeWidth="1.4"/>
    <path d="M30 87a320 54 0 0 0 640 0" stroke="#e1faff" strokeWidth="2" opacity=".9"/>
    <ellipse cx="350" cy="75" rx="320" ry="54" fill="#c8dfee" stroke="#fff" strokeWidth="2"/>
    <ellipse cx="350" cy="75" rx="307" ry="51" fill="url(#dock-basin)" stroke="#58acbd"/>
    <g stroke="white">
      <ellipse cx="350" cy="75" rx="303" ry="49" strokeWidth="7" className="base-halo"/>
      <ellipse cx="350" cy="75" rx="302" ry="49" strokeWidth="2.3"/>
      <ellipse cx="350" cy="75" rx="265" ry="42" strokeWidth="1.6"/>
      <ellipse cx="350" cy="75" rx="218" ry="34" strokeDasharray="15 5"/>
    </g>
    <ellipse cx="350" cy="86" rx="194" ry="24" fill="url(#dock-contact)" opacity=".45"/>
    <ellipse cx="295" cy="84" rx="87" ry="14" fill="url(#dock-contact)"/>
    <ellipse cx="451" cy="85" rx="65" ry="15" fill="url(#dock-contact)"/>
    <path d="M336 133h28l-14 9Z" fill="#537683"/>
    <path d="M342 134h16l-8 5Z" fill="#ddffff"/>
  </svg>
}

export const Alcove = memo(function Alcove() {
  return <div className="alcove" aria-hidden="true">
    <div className="column">
      <div className="rim-light"/>
      <div className="caustic left"/><div className="caustic right"/>
      <div className="ion-field">
        {particles.map((style, i) => <i key={i} style={style}/>)}
      </div>
    </div>
    <Platform/>
  </div>
})

export const DockSurface = memo(function DockSurface() {
  return <div className="contact" aria-hidden="true">
    <svg viewBox="0 0 699 55" preserveAspectRatio="none">
      <defs>
        <linearGradient id="shoe-left">
          <stop stopColor="#383d46"/><stop offset=".48" stopColor="#484b54"/>
          <stop offset=".68" stopColor="#141722"/><stop offset="1" stopColor="#33363e"/>
        </linearGradient>
        <linearGradient id="shoe-right">
          <stop stopColor="#161722"/><stop offset=".28" stopColor="#535862"/>
          <stop offset=".73" stopColor="#40434d"/><stop offset="1" stopColor="#151723"/>
        </linearGradient>
      </defs>
      <path d="M230 2H337L336 10Q327 18 300 18L273 24Q231 29 213 21Q211 17 230 2Z" fill="url(#shoe-left)"/>
      <path d="M424 2H472Q480 23 473 27Q447 34 419 26Q414 22 424 2Z" fill="url(#shoe-right)"/>
      <path d="M213 20Q229 26 271 21L300 15L335 9M419 24Q447 30 475 24" fill="none" stroke="#bfeeff" strokeWidth="1.4"/>
    </svg>
    <div className="mist"/>
  </div>
})
