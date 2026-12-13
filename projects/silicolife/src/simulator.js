import { MODES, STATES, SIM } from './config.js'

export function initialState(now = Date.now()) {
  return {
    mode: 'standby', pausedFrom: null, progress: SIM.startProgress,
    chargedMs: 0, enteredAt: now,
    message: '', events: [{ at: now, text: '模拟器已启动，进入待机巡航', mode: 'standby' }],
  }
}

// Accumulate wall time only in an active charging session. Pausing or
// switching scenario saves the running total, even in a background tab.
const capacityMs = SIM.chargeMinutes * 60_000
function chargingTime(state, now) {
  const active = state.mode === 'charging' ? Math.max(0, now - state.enteredAt) : 0
  return Math.min(capacityMs, state.chargedMs + active)
}

export function battery(state, now = Date.now()) {
  const elapsed = chargingTime(state, now)
  const fraction = elapsed / capacityMs
  const percent = SIM.charge + (100 - SIM.charge) * fraction
  return {
    percent: Math.floor(percent * 10) / 10,
    minutes: Math.ceil((capacityMs - elapsed) / 60_000),
    hours: (SIM.endurance * percent / SIM.charge).toFixed(1),
    full: elapsed >= capacityMs,
  }
}

// All mode transitions, including delayed ones, go through this guard.
// No timer can override a stop, and unlocking never restarts a previous task.
export function transition(state, { type, mode, now = Date.now() }) {
  const enter = (next, text, overrides = {}) => ({
    ...state, mode: next, pausedFrom: null, message: '', enteredAt: now,
    chargedMs: chargingTime(state, now), ...overrides,
    events: [{ at: now, text, mode: next }, ...state.events].slice(0, 60),
  })
  if (state.mode === 'stopped') {
    return type === 'reset'
      ? enter('standby', '已复位，返回待机巡航', { progress: SIM.startProgress, message: '已复位，当前为待机状态' })
      : state
  }
  if (type === 'stop') return enter('stopped', '触发紧急制动，锁定全部动作')
  if (state.mode === 'returning') {
    return type === 'returned'
      ? enter('standby', '安全归位完成', { message: '已安全归位，等待新指令', progress: SIM.startProgress })
      : state
  }
  if (type === 'switch' && MODES.includes(mode) && mode !== state.mode) {
    return enter(mode, mode === 'instability' ? '安全距离协议冲突，已暂停执行' : '切换至' + STATES[mode].name,
      { progress: SIM.startProgress })
  }
  if (type === 'return') return enter('returning', '开始安全归位')
  if (state.mode === 'instability') {
    return type === 'confirm'
      ? enter('standby', '人工介入，已取消冲突指令', { message: '已取消冲突指令，返回待机' })
      : state
  }
  if (type === 'pause') {
    return state.mode === 'paused'
      ? enter(state.pausedFrom, '继续' + STATES[state.pausedFrom].name)
      : enter('paused', '暂停' + STATES[state.mode].name, { pausedFrom: state.mode })
  }
  if (type === 'progress' && state.mode === 'executing') {
    if (state.progress === 100) return enter('standby', '完成工作台整理', { message: '工作台整理完成，已返回待机' })
    return { ...state, progress: state.progress + 1 }
  }
  if (type === 'clearMessage') return { ...state, message: '' }
  return state
}

export function telemetry(mode, sample, unstable, energy = battery(initialState())) {
  const base = STATES[mode]
  const active = mode === 'executing'
  const drift = Math.sin(sample * 1.71) * 0.6 + Math.sin(sample * 0.86) * 0.4
  const jitter = Math.sin(sample * 2.1)
  const fixed = n => n.toFixed(1)
  return {
    energy,
    stability: unstable ? SIM.stability : 100,
    chargingPower: mode === 'charging' && !energy.full ? Math.round(base.power + drift * 3) : 0,
    power: mode === 'stopped' ? '0.0' : fixed(base.power + drift * (active ? 3.2 : 0.4)),
    temp: fixed(base.temp + Math.sin(sample * 0.52) * 0.19),
    load: mode === 'stopped' ? 0 : Math.round(base.load + jitter * 2),
    armTemp: fixed((active ? 41.6 : 35.2) + drift * 0.24),
    torque: active ? (1.25 + 0.06 * jitter).toFixed(2) : '0.00',
    confidence: fixed(98.6 + drift * 0.2),
    route: fixed(99.2 + jitter * 0.16),
    balance: fixed(99.7 - (active ? 0.7 : 0) + drift * 0.12),
    slam: fixed(99.3 + drift * 0.18),
    legTemp: fixed((active ? 38.7 : 34.8) + drift * 0.15),
    volume: Math.round(-32 + 6 * drift),
  }
}

export function diagnosis(pin, mode, data, unstable) {
  const focused = STATES[mode].focus
  return {
    head: [
      ...(unstable ? [['系统稳定性', data.stability + '% · 协议冲突', true]] : []),
      ['视觉 SLAM 精度', data.slam + ' %'],
      ['语音识别', mode === 'listening' ? '识别中' : mode === 'charging' ? '休眠' : '待命'],
      ['注意力焦点', focused],
    ],
    core: [
      ['剩余电量', data.energy.percent + '% · ' + data.energy.hours + ' h'],
      ...(mode === 'charging' ? [['充电功率', data.chargingPower + ' W']] : []),
      ['核心温度', data.temp + ' °C'],
      ['端侧算力负载', data.load + ' %'],
    ],
    arm: [
      ['右肘电机温度', data.armTemp + ' °C'],
      ['抓握力矩', data.torque + ' N·m'],
      ['触觉反馈', mode === 'executing' ? '稳定接触' : '无接触'],
      ['碰撞力上限', SIM.limit + ' N'],
    ],
    leg: [
      ['重心稳定度', data.balance + ' %'],
      ['关节电机温度', data.legTemp + ' °C'],
      ['地面摩擦适配', '平整硬地 · 已适配'],
    ],
  }[pin]
}
