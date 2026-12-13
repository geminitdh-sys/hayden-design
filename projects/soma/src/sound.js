// User-initiated, slowly detuned chord. No recording or network stream.
const chords = [
  [130.81, 196, 293.66, 392.51],
  [146.83, 220, 329.63, 440.73],
  [110, 164.81, 246.94, 370],
]
export function ambience() {
  let ctx,
    volume,
    active = false
  const voices = []
  let wind,
    opened = false
  function breeze(open) {
    opened = open
    if (wind) wind.gain.setTargetAtTime(open ? 0.21 : 0, ctx.currentTime, 1.17)
  }
  function tune(mode) {
    if (!ctx) return
    voices.forEach((osc, i) => osc.frequency.setTargetAtTime(chords[mode][i], ctx.currentTime, 0.42))
  }
  async function toggle(mode) {
    if (!ctx) {
      ctx = new AudioContext()
      volume = ctx.createGain()
      volume.gain.value = 0
      volume.connect(ctx.destination)
      // Filtered air, audible only when the listener opts into the soundscape.
      const noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)
      const stream = noise.getChannelData(0)
      let previous = 0
      for (let i = 0; i < stream.length; i++) {
        previous = 0.93 * previous + 0.32 * (Math.random() - 0.5)
        stream[i] = previous
      }
      const source = ctx.createBufferSource()
      source.buffer = noise
      source.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 960
      wind = ctx.createGain()
      wind.gain.value = opened ? 0.21 : 0
      source.connect(filter).connect(wind).connect(volume)
      source.start()
      for (const [i, hz] of chords[mode].entries()) {
        const osc = ctx.createOscillator(),
          amp = ctx.createGain()
        const lfo = ctx.createOscillator(),
          breath = ctx.createGain()
        osc.frequency.value = hz
        amp.gain.value = 0.47 / (1 + i)
        lfo.frequency.value = 0.095 + i * 0.019
        breath.gain.value = 0.24 / (1 + i)
        lfo.connect(breath).connect(amp.gain)
        osc.connect(amp).connect(volume)
        osc.start()
        lfo.start()
        voices.push(osc)
      }
    }
    await ctx.resume()
    active = !active
    volume.gain.setTargetAtTime(active ? 0.085 : 0, ctx.currentTime, active ? 0.55 : 0.08)
    return active
  }
  return { tune, toggle, breeze }
}
