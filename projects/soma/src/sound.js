import canon from './music/canon.mp3'
import tide from './music/tide.mp3'
import orbit from './music/orbit.mp3'

export const tracks = [
  {
    id: 'canon',
    file: canon,
    name: ['D 大调卡农', 'Canon in D'],
    tone: ['轻柔钢琴', 'Soft piano'],
    duration: '2:00',
  },
  {
    id: 'tide',
    file: tide,
    name: ['湖面微光', 'Lake Light'],
    tone: ['竖琴与钢琴', 'Harp & piano'],
    duration: '1:40',
  },
  {
    id: 'orbit',
    file: orbit,
    name: ['星河入梦', 'Starfall'],
    tone: ['钟琴与弦乐', 'Bells & strings'],
    duration: '2:00',
  },
]

const preference = 'soma-music-v1'

function recall() {
  try {
    const { id, volume } = JSON.parse(localStorage.getItem(preference))
    if (
      tracks.some((track) => track.id === id) &&
      Number.isFinite(volume) &&
      volume >= 0 &&
      volume <= 100
    )
      return { id, volume }
  } catch {
    /* Local storage may be unavailable on file URLs. */
  }
  return { id: tracks[0].id, volume: 48 }
}

// Give lake air a separate envelope so moving the roof never restarts a piece.
function lakeAir(ctx, output, opened) {
  const noise = ctx.createBuffer(2, ctx.sampleRate * 8, ctx.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const samples = noise.getChannelData(channel)
    let value = 0
    for (let i = 0; i < samples.length; i++) {
      const phase = (2 * Math.PI * i) / samples.length
      value = 0.93 * value + 0.32 * (Math.random() - 0.5)
      samples[i] = value * (0.78 + 0.16 * Math.sin(phase) + 0.06 * Math.sin(3 * phase + channel))
    }
  }
  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  const filter = ctx.createBiquadFilter()
  filter.frequency.value = 960
  const wind = ctx.createGain()
  wind.gain.value = opened ? 0.043 : 0
  source.connect(filter).connect(wind).connect(output)
  source.start()
  return wind.gain
}

export function ambience() {
  const state = { ...recall(), playing: false, loading: false, failed: false }
  let ctx, level, gate, wind, current, request, sleep
  let opened = false
  let notify = () => {}
  const loudness = () => (state.volume / 100) ** 1.48

  function remember() {
    try {
      localStorage.setItem(preference, JSON.stringify({ id: state.id, volume: state.volume }))
    } catch {
      /* Playback works without persistent storage. */
    }
  }

  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext
    try {
      ctx = new Audio({ latencyHint: 'playback', sampleRate: 32000 })
    } catch {
      ctx = new Audio()
    }
    gate = ctx.createGain()
    level = ctx.createGain()
    gate.gain.value = 0
    level.gain.value = loudness()
    gate.connect(level).connect(ctx.destination)
    wind = lakeAir(ctx, gate, opened)
  }

  function breeze(open) {
    opened = open
    if (wind) wind.setTargetAtTime(open ? 0.043 : 0, ctx.currentTime, 1.17)
  }

  function setVolume(n) {
    state.volume = n
    if (level) level.gain.setTargetAtTime(loudness(), ctx.currentTime, 0.027)
    remember()
    notify('volume')
  }

  function playBuffer(id, buffer) {
    const now = ctx.currentTime
    const source = ctx.createBufferSource()
    const fader = ctx.createGain()
    source.buffer = buffer
    source.loop = true
    source.connect(fader).connect(gate)
    source.onended = () => {
      source.disconnect()
      fader.disconnect()
    }
    const fade = current && state.playing ? 1.25 : 0.06
    if (current) {
      const gain = current.fader.gain
      // A second selection can arrive while the last crossfade is still in progress.
      const from = gain.value
      gain.cancelScheduledValues(now)
      gain.setValueAtTime(from, now)
      gain.linearRampToValueAtTime(0, now + fade)
      current.source.stop(now + fade + 0.025)
    }
    fader.gain.setValueAtTime(0, now)
    fader.gain.linearRampToValueAtTime(1, now + fade)
    source.start(now)
    current = { id, source, fader }
  }

  function pause() {
    request?.abort()
    request = null
    state.id = current?.id ?? state.id
    state.loading = state.playing = false
    if (ctx) {
      gate.gain.setTargetAtTime(0, ctx.currentTime, 0.034)
      // Suspending the audio clock preserves the position through a pause.
      clearTimeout(sleep)
      sleep = setTimeout(() => {
        if (!state.playing && !state.loading && ctx.state === 'running') ctx.suspend().catch(() => {})
      }, 240)
    }
    notify()
  }

  async function play(id) {
    clearTimeout(sleep)
    request?.abort()
    const controller = new AbortController()
    request = controller
    state.id = id
    state.failed = false
    state.loading = true
    notify()
    try {
      if (!ctx) init()
      // Resume in the original user gesture, including on touch devices.
      await ctx.resume()
      if (request !== controller) return
      if (current?.id !== id) {
        const track = tracks.find((item) => item.id === id)
        const response = await fetch(track.file, { signal: controller.signal })
        if (!response.ok) throw new Error('Audio unavailable')
        const bytes = await response.arrayBuffer()
        if (request !== controller) return
        const buffer = await ctx.decodeAudioData(bytes)
        if (request !== controller) return
        playBuffer(id, buffer)
      }
      gate.gain.setTargetAtTime(1, ctx.currentTime, 0.085)
      state.playing = true
      remember()
    } catch {
      if (request !== controller) return
      state.failed = true
      state.id = current?.id ?? id
      if (!state.playing) pause()
    } finally {
      if (request === controller) {
        request = null
        state.loading = false
        notify()
      }
    }
  }

  function toggle() {
    if (state.loading || (state.playing && ctx.state === 'running')) pause()
    else play(state.id)
  }

  window.addEventListener('pagehide', pause)
  return {
    state,
    breeze,
    setVolume,
    toggle,
    play,
    onChange(fn) {
      notify = fn
    },
  }
}
