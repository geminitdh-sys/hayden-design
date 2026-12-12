import { useCallback, useEffect, useRef } from 'react'

// Include the pause in the loop so playback never needs a JS timer.
function makeChime(ctx) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, rate * 3, rate)
  const samples = buffer.getChannelData(0)
  for (const [offset, hz] of [[0.02, 660], [0.26, 880]]) {
    const start = Math.round(offset * rate)
    for (let i = 0; i < 0.2 * rate; i++) {
      const t = i / rate
      const envelope = Math.sin(5 * Math.PI * t) * Math.exp(-12 * t)
      samples[start + i] = 0.22 * envelope * Math.sin(2 * Math.PI * hz * t)
    }
  }
  return buffer
}

export default function useEarcon() {
  const audio = useRef(null)
  const active = useRef(null)

  const start = useCallback(() => {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext || active.current) return
    try {
      if (!audio.current) {
        const ctx = new AudioContext()
        audio.current = { ctx, buffer: makeChime(ctx) }
      }
      const { ctx, buffer } = audio.current
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
      const source = ctx.createBufferSource()
      const gain = ctx.createGain()
      source.buffer = buffer
      source.loop = true
      source.connect(gain).connect(ctx.destination)
      source.onended = () => {
        source.disconnect()
        gain.disconnect()
      }
      source.start()
      active.current = { source, gain }
    } catch {
      // Keep the visual warning available when audio is blocked.
    }
  }, [])

  const stop = useCallback(() => {
    if (!active.current) return
    const { source, gain } = active.current
    active.current = null
    const now = source.context.currentTime
    gain.gain.setValueAtTime(1, now)
    gain.gain.linearRampToValueAtTime(0, now + 0.015)
    source.stop(now + 0.016)
  }, [])

  useEffect(() => () => {
    stop()
    audio.current?.ctx.close().catch(() => {})
    audio.current = null
  }, [stop])

  return { start, stop }
}
