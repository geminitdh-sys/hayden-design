// 以原图左上角为 (0, 0)，所有百分比均以未裁剪的原图为基准。
// top / left 定位光条或热区的中心。width 是光条长边占图宽的百分比，
// height 是短边占图高的百分比。rotate 单位为度，正数顺时针。
const temple = { top: 6.74, left: 52.04, width: 2.82, height: 3.12, rotate: 2.5, stroke: 3.1 }
export const ROBOT = {
  width: 699,
  height: 1021,
  useSilhouette: true, // 换图时可关闭轮廓剪裁，切换为边缘羽化
  temple, // 椭圆中心和直径使用百分比，stroke 对应原图像素
  lights: {
    visor: { top: 8.55, left: 39.20, width: 6.04, height: 0.35, rotate: -16.5 },
    chest: { top: 25.09, left: 40.29, width: 4.24, height: 0.45, rotate: 100.6 },
  },
  pins: {
    head: { top: temple.top, left: temple.left, title: '感知与认知', region: '头部' },
    core: { top: 26.75, left: 47.9, title: '能源与算力', region: '胸口' },
    arm:  { top: 38.52, left: 33.25, title: '执行与力控', region: '右臂' },
    leg:  { top: 71.97, left: 60.66, title: '步态与平衡', region: '膝关节' },
  },
}

export const SIM = {
  charge: 84, endurance: 6.2, radius: 1.5, limit: 18,
  startProgress: 68, stepMs: 5000, returnMs: 2250, sampleMs: 1250,
  stability: 72, projectedGap: 1.2, chargeMinutes: 38, purity: 99.8,
}

export const STATES = {
  standby: {
    name: '待机巡航', en: 'Standby',
    intent: '我已就绪，周围 1.5 米内无障碍物。\n随时可以开始协作。',
    compact: '我已就绪。\n周围 1.5 米内无障碍物，\n随时可以开始协作。',
    power: 12.4, temp: 36.2, load: 12, focus: '周边环境',
  },
  listening: {
    name: '交互聆听', en: 'Listening',
    intent: '我正在听，请告诉我需要做什么。\n聆听期间我会保持静止。',
    compact: '我正在听，会保持静止。\n请告诉我需要做什么。',
    power: 26.8, temp: 37.1, load: 34, focus: '前方说话人',
  },
  executing: {
    name: '任务执行', en: 'Executing',
    intent: '我正在整理工作台，\n请为手臂留出活动空间。',
    power: 86.5, temp: 42.3, load: 67, focus: '工作台面',
  },
  instability: {
    name: '系统不稳定', en: 'System instability',
    intent: '当前指令与安全距离协议冲突。\n我已暂停执行，等待人工确认。',
    compact: '指令与安全距离协议冲突。\n我已暂停，等待确认。',
    power: 21.3, temp: 40.5, load: 45, focus: '人机安全距离',
  },
  charging: {
    name: '休眠充能', en: 'Charging',
    intent: '已接入 Silicolife 充能坞，\n正在补充电量并进行关节自检。',
    compact: '已接入 Silicolife 充能坞，\n正在充电并自检关节。',
    power: 420, temp: 34.8, load: 9, focus: '关节自检',
  },
  paused: {
    name: '动作暂停', en: 'Paused',
    intent: '我已暂停动作，保持当前姿态。\n可以继续，也可以安全归位。',
    compact: '我已暂停，保持当前姿态。\n可以继续或安全归位。',
    power: 16.7, temp: 37.6, load: 16, focus: '当前位置',
  },
  returning: {
    name: '安全归位中', en: 'Returning',
    intent: '我正在收回双臂并恢复平衡，\n即将进入待机状态。',
    compact: '我正在收回双臂，\n即将进入待机状态。',
    power: 47.5, temp: 38.2, load: 42, focus: '初始姿态',
  },
  stopped: {
    name: '紧急制动', en: 'E-Stop',
    intent: '所有动作已锁定。请确认周围环境安全，复位后将回到待机状态。',
    power: 0, temp: 36.2, load: 0, focus: '已锁定',
  },
}

export const MODES = ['standby', 'listening', 'executing', 'instability', 'charging']
