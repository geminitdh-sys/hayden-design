import assert from 'node:assert/strict'
import test from 'node:test'
import { MODES, ROBOT, SIM, STATES } from '../src/config.js'
import { battery, diagnosis, initialState, telemetry, transition } from '../src/simulator.js'

const send = (state, type, mode) => transition(state, { type, mode, now: 1000 })
const start = mode => send(initialState(0), 'switch', mode)

test('battery and ETA reflect only active charging time and stop at full charge', () => {
  const charging = start('charging')
  const half = SIM.chargeMinutes * 30000
  const paused = transition(charging, { type: 'pause', now: 1000 + half })
  assert.equal(battery(paused, 1000 + 2 * half).percent, 92)
  assert.equal(battery(paused, 1000 + 2 * half).minutes, 19)
  const resumed = transition(paused, { type: 'pause', now: 1000 + 2 * half })
  const full = battery(resumed, 1000 + 3 * half)
  assert.equal(full.percent, 100)
  assert.equal(full.minutes, 0)
  assert.equal(telemetry('charging', 4, false, full).chargingPower, 0)
})

test('stopping eliminates simulated power and compute load at any sample', () => {
  for (let i = 0; i < 48; i++) {
    const reading = telemetry('stopped', i, false)
    assert.equal(Number(reading.power), 0)
    assert.equal(reading.load, 0)
  }
})

test('starts in standby and exposes only the five simulator modes', () => {
  const initial = initialState(0)
  assert.equal(initial.mode, 'standby')
  assert.equal(initial.events[0].at, 0)
  assert.equal(initial.pausedFrom, null)
  assert.deepEqual(MODES, ['standby', 'listening', 'executing', 'instability', 'charging'])
  for (const mode of MODES) {
    const state = start(mode)
    assert.equal(state.mode, mode)
    assert.equal(state.events[0].mode, mode)
    assert.ok(STATES[mode].intent)
    assert.equal(send(state, 'switch', mode), state)
    if (mode !== 'executing') assert.equal(send(state, 'progress'), state)
  }
  for (const mode of ['paused', 'returning', 'stopped', 'caution', 'invalid']) {
    assert.equal(send(initial, 'switch', mode), initial)
  }
})

test('pause freezes the task and resume continues at the same progress', () => {
  const running = send(start('executing'), 'progress')
  assert.equal(running.progress, SIM.startProgress + 1)
  const paused = send(running, 'pause')
  assert.equal(paused.mode, 'paused')
  assert.equal(paused.pausedFrom, 'executing')
  assert.equal(send(paused, 'progress'), paused)
  const resumed = send(paused, 'pause')
  assert.equal(resumed.mode, 'executing')
  assert.equal(resumed.pausedFrom, null)
  assert.equal(resumed.progress, running.progress)
  assert.equal(send(resumed, 'progress').progress, running.progress + 1)
})

test('a task displays 100% before completing, then a fresh task starts from the configured value', () => {
  let state = start('executing')
  for (let percent = SIM.startProgress; percent <= 100; percent++) {
    assert.equal(state.mode, 'executing')
    assert.equal(state.progress, percent)
    state = send(state, 'progress')
  }
  assert.equal(state.mode, 'standby')
  assert.ok(state.message)
  assert.equal(send(state, 'progress'), state)
  assert.equal(send(state, 'clearMessage').message, '')
  const next = send(state, 'switch', 'executing')
  assert.equal(next.progress, SIM.startProgress)
  assert.equal(next.message, '')
})

test('safe return cancels the paused task and waits for the completion signal', () => {
  const paused = send(send(start('executing'), 'progress'), 'pause')
  const returning = send(paused, 'return')
  assert.equal(returning.mode, 'returning')
  assert.equal(returning.pausedFrom, null)
  for (const type of ['pause', 'switch', 'progress', 'reset', 'return', 'confirm']) {
    assert.equal(send(returning, type, 'executing'), returning)
  }
  const ready = send(returning, 'returned')
  assert.equal(ready.mode, 'standby')
  assert.equal(ready.progress, SIM.startProgress)
  assert.ok(ready.message)
  assert.equal(send(ready, 'returned'), ready)
})

test('emergency stop preempts every mode and ignores pending timers until an explicit reset', () => {
  const active = send(start('executing'), 'progress')
  for (const state of [...MODES.map(start), active, send(active, 'pause'), send(active, 'return'), send(start('charging'), 'pause')]) {
    const stopped = send(state, 'stop')
    assert.equal(stopped.mode, 'stopped')
    assert.equal(stopped.pausedFrom, null)
    for (const mode of MODES) assert.equal(send(stopped, 'switch', mode), stopped)
    for (const type of ['progress', 'returned', 'pause', 'return', 'confirm', 'stop', 'clearMessage']) {
      assert.equal(send(stopped, type), stopped)
    }
    const reset = send(stopped, 'reset')
    assert.equal(reset.mode, 'standby')
    assert.equal(reset.progress, SIM.startProgress)
    assert.equal(reset.pausedFrom, null)
    assert.equal(send(reset, 'returned'), reset)
    assert.equal(send(reset, 'progress'), reset)
  }
})

test('instability pauses execution until confirmation, safe return, or simulator switch', () => {
  const running = send(start('executing'), 'progress')
  const alert = send(running, 'switch', 'instability')
  assert.equal(SIM.stability, 72)
  assert.equal(alert.mode, 'instability')
  for (const type of ['progress', 'pause', 'returned', 'reset']) assert.equal(send(alert, type), alert)
  const confirmed = send(alert, 'confirm')
  assert.equal(confirmed.mode, 'standby')
  assert.equal(confirmed.pausedFrom, null)
  assert.equal(send(confirmed, 'progress'), confirmed)
  const returning = send(alert, 'return')
  assert.equal(returning.mode, 'returning')
  assert.equal(send(returning, 'returned').mode, 'standby')
  for (const mode of MODES) {
    assert.equal(send(alert, 'switch', mode).mode, mode)
    if (mode !== 'instability') {
      const active = start(mode)
      assert.equal(send(active, 'confirm'), active)
    }
  }
})

test('charging can pause and resume independently of execution', () => {
  const charging = start('charging')
  const paused = send(charging, 'pause')
  assert.equal(paused.mode, 'paused')
  assert.equal(paused.pausedFrom, 'charging')
  assert.equal(send(paused, 'progress'), paused)
  const resumed = send(paused, 'pause')
  assert.equal(resumed.mode, 'charging')
  assert.equal(resumed.pausedFrom, null)
  assert.equal(send(resumed, 'progress'), resumed)
  assert.equal(send(resumed, 'return').mode, 'returning')
})

test('all modes retain usable diagnostics and the old elbow alarm is gone', () => {
  for (const mode of MODES) {
    const unstable = mode === 'instability'
    const data = telemetry(mode, 0, unstable)
    if (unstable || mode === 'charging') assert.equal(Number(data.torque), 0)
    for (const pin of Object.keys(ROBOT.pins)) {
      const rows = diagnosis(pin, mode, data, unstable)
      assert.ok(rows.length >= 3, mode + ' ' + pin)
      for (const [label, value, warning] of rows) {
        assert.ok(label && value != null)
        assert.doesNotMatch(String(value), /undefined|NaN/)
        if (warning) assert.ok(unstable && pin === 'head')
      }
    }
  }
})
