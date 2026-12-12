export function VehicleIcon({ name }) {
  return (
    <svg className="vehicle-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === 'overview' && <>
        <path d="M6.9 20.4C3.7 19.48 2 18 2 16.4c0-1.48 1.4-2.7 3.86-3.68M26.1 12.72C28.6 13.7 30 15 30 16.4c0 2.87-6.1 5.36-14 5.36H9.7m2.88-2.55-2.89 2.55 2.89 2.52" />
        <path d="m8 13.5 1.47-4.2a2.15 2.15 0 0 1 1.95-1.35h9.16a2.15 2.15 0 0 1 1.95 1.35L24 13.5m-16 0 1.7-.65h12.6l1.7.65v4.3H8z" />
        <path d="M10.8 15.22h1.17m8.06 0h1.17" />
      </>}
      {name === 'sensor' && <>
        <circle cx="16" cy="16" r="2.35" />
        <path d="M10.7 10.54a7.65 7.65 0 0 0 0 10.92m10.6 0a7.65 7.65 0 0 0 0-10.92M7.3 7a12.48 12.48 0 0 0 0 18m17.4 0a12.48 12.48 0 0 0 0-18" />
      </>}
      {name === 'ride' && <>
        <path d="m4.45 17.4 1.6-4.8a1.5 1.5 0 0 1 1.5-1.1h10.2a1.5 1.5 0 0 1 1.5 1.1l1.6 4.8M4 16h17m-16 .4-1.43 1.87a2.4 2.4 0 0 0-.46 1.44v3.11a.86.86 0 0 0 .86.86h17.3a.86.86 0 0 0 .86-.86v-3.11a2.4 2.4 0 0 0-.46-1.44L20.4 16.4M5.7 24v1.35m13.81 0V24M6.4 20.2h2m8.7 0h2m7.72-12.8v17.1m-2.32-15 2.32-2.32 2.32 2.32m-4.64 12.7 2.32 2.32 2.32-2.32" />
      </>}
      {name === 'lights' && <>
        <path d="M14 16c0 3.48.58 6.94 2.2 8.33C24.8 23.93 29 20.71 29 16s-4.2-7.93-12.8-8.33C14.58 9.06 14 12.52 14 16ZM3 11.2l7.14-2M3 15.6l7.14-2M3 20l7.14-2M3 24.4l7.14-2" />
      </>}
    </svg>
  )
}

export function WheelIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <circle cx="12" cy="12" r="9.3" />
      <circle cx="12" cy="12" r="2" />
      <path d="M3 10c6.5-2.3 11.5-2.3 18 0m-18 2c5 .3 7.2 3 7.5 9m3 0c.3-6 2.5-8.7 7.5-9" />
    </svg>
  )
}
