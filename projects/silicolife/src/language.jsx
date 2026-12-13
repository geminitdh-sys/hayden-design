import { createContext, useContext, useLayoutEffect, useState } from 'react'
import { STATES } from './config'

// Event records stay in the reducer's original language so switching language
// also updates records and diagnoses that predate the change.
const english = {
  '待机巡航': 'Standby', '交互聆听': 'Listening', '任务执行': 'Executing',
  '系统不稳定': 'Instability', '休眠充能': 'Charging', '动作暂停': 'Paused',
  '安全归位中': 'Returning', '紧急制动': 'Emergency stop',
  '等待介入': 'Action needed', '已接入充能坞': 'Docked', '已暂停': 'Paused',
  '归位中': 'Returning', '系统在线': 'Online',
  '运行记录': 'Activity log', '显示设置': 'Display settings', '模拟模式': 'Simulation',
  '冰蓝 · 缓慢呼吸': 'Ice blue · Slow pulse',
  '琥珀黄 · 分段旋转': 'Amber · Rotating arcs',
  '青蓝 · 匀速流动': 'Cyan · Steady flow',
  '黄转红 · 不规则脉冲': 'Amber to red · Pulses',
  '浅青白 · 渐亮呼吸': 'Pale cyan · Soft glow',
  '模拟器已启动，进入待机巡航': 'Simulator started in standby',
  '已复位，返回待机巡航': 'Reset to standby',
  '已复位，当前为待机状态': 'Reset to standby',
  '触发紧急制动，锁定全部动作': 'Emergency stop engaged',
  '安全归位完成': 'Returned to safe pose',
  '已安全归位，等待新指令': 'Safe pose reached',
  '安全距离协议冲突，已暂停执行': 'Paused for a safety conflict',
  '开始安全归位': 'Returning to safe pose',
  '人工介入，已取消冲突指令': 'Conflicting command canceled',
  '已取消冲突指令，返回待机': 'Command canceled',
  '完成工作台整理': 'Workbench organized',
  '工作台整理完成，已返回待机': 'Task complete',
  '感知与认知': 'Perception', '能源与算力': 'Power & compute',
  '执行与力控': 'Grip & force', '步态与平衡': 'Gait & balance',
  '头部': 'Head', '胸口': 'Chest', '右臂': 'Right arm', '膝关节': 'Knee',
  '周边环境': 'Surroundings', '前方说话人': 'Speaker', '工作台面': 'Workbench',
  '人机安全距离': 'Clearance', '关节自检': 'Joint check', '当前位置': 'Current pose',
  '初始姿态': 'Safe pose', '已锁定': 'Locked',
  '系统稳定性': 'Stability', '视觉 SLAM 精度': 'Visual SLAM', '语音识别': 'Speech',
  '识别中': 'Listening', '休眠': 'Asleep', '待命': 'Idle', '注意力焦点': 'Focus',
  '剩余电量': 'Battery', '充电功率': 'Charging', '核心温度': 'Core temp.',
  '端侧算力负载': 'CPU load', '右肘电机温度': 'Elbow motor', '抓握力矩': 'Grip torque',
  '触觉反馈': 'Touch', '稳定接触': 'Firm contact', '无接触': 'No contact',
  '碰撞力上限': 'Force limit', '重心稳定度': 'Balance', '关节电机温度': 'Joint motor',
  '地面摩擦适配': 'Traction', '平整硬地 · 已适配': 'Firm ground',
  '实时功耗': 'Power draw', '路径规划置信度': 'Path score', '能源补充': 'Battery',
  '冷却液纯度': 'Coolant purity',
}

const descriptions = {
  standby: 'I’m ready to help. The area within 1.5 m is clear.',
  listening: 'I’ll stay still while I listen. What would you like me to do?',
  executing: 'I’m tidying the workbench. Please leave room for my arms.',
  instability: 'That command would bring me too close. I’ve paused for your input.',
  charging: 'I’m at the Silicolife dock, charging and checking my joints.',
  paused: 'I’m holding still. Resume or send me back to a safe pose.',
  returning: 'I’m folding my arms and returning to a safe pose.',
  stopped: 'All motion is locked. Check the area before resetting to standby.',
}
for (const [mode, state] of Object.entries(STATES)) {
  english[state.intent] = descriptions[mode]
  if (state.compact) english[state.compact] = descriptions[mode]
  english['切换至' + state.name] = 'Switched to ' + english[state.name]
  english['暂停' + state.name] = english[state.name] + ' paused'
  english['继续' + state.name] = english[state.name] + ' resumed'
}

const translate = (zh, en) => en ?? english[zh] ?? zh
const original = zh => zh
const Locale = createContext(null)
export const useLocale = () => useContext(Locale)

export function LanguageProvider({ children }) {
  const [en, setEnglish] = useState(() => new URLSearchParams(location.search).get('lang') === 'en')
  useLayoutEffect(() => {
    document.documentElement.lang = en ? 'en' : 'zh-CN'
    document.title = 'Silicolife SL-01 · ' + (en ? 'HRI Dashboard' : '人机交互控制台') + ' — Hayden Design'
  }, [en])
  function toggleLanguage() {
    const url = new URL(location.href)
    if (en) url.searchParams.delete('lang')
    else url.searchParams.set('lang', 'en')
    history.replaceState(history.state, '', url)
    setEnglish(!en)
  }
  return <Locale.Provider value={{ en, toggleLanguage, t: en ? translate : original }}>
    {children}
  </Locale.Provider>
}
