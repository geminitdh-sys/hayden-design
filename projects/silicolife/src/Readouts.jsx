import { useId } from 'react'
import {
  BatteryFull, Thermometer, Zap, ShieldCheck, AudioLines, ScanFace, TriangleAlert,
  Hand, Route, ListChecks, Cpu, Droplet, ShieldAlert, BatteryCharging, Triangle, Timer,
} from 'lucide-react'
import { SIM, STATES } from './config'
import { useLocale } from './language'

const series = {
  heat: [19,20,18,19,16,17,15,15,10,7,11,12,17,16,18,17,14,15,13,16,16,15,12,13,10,12,11,12,9,11,8,10,13,15,14,9,11,9,12,13],
  watts: [20,21,19,20,18,13,18,17,20,19,17,6,16,15,20,19,21,19,20,16,17,9,19,15,19,18,22,19,21,19,15,17,10,14,20,17,19,19,17,20],
}

function Curve({ channel, sample }) {
  const id = useId()
  const points = series[channel]
  const count = 27
  const path = Array.from({ length: count }, (_, i) =>
    (i ? 'L' : 'M') + (i * 4) + ' ' + points[(sample + i) % points.length]).join(' ')
  return <svg className="curve" viewBox="0 0 104 32" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
      <stop stopColor="currentColor" stopOpacity=".31"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/>
    </linearGradient></defs>
    <path d={path + ' V32 H0Z'} fill={'url(#' + id + ')'} />
    <path d={path} stroke="currentColor" fill="none" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"/>
  </svg>
}

function Metric({ icon: Icon, label, value, unit, children }) {
  const { t } = useLocale()
  return <div className="metric">
    <div><div className="metric-label"><Icon/>{t(label)}</div>
      <div className="number">{t(value)}<span>{unit}</span></div></div>
    {children}
  </div>
}

function Vitals({ data, sample }) {
  const { t } = useLocale()
  return <>
    <Metric icon={BatteryFull} label="剩余电量" value={data.energy.percent} unit="%">
      <div className="battery">
        <div className="cells" aria-hidden="true">{Array.from({ length: 25 }, (_, i) =>
          <i key={i} className={i < Math.round(data.energy.percent / 4) ? 'charged' : ''}/>)}</div>
        <span>{t('续航约', 'Est.')} {data.energy.hours} h</span>
      </div>
    </Metric>
    <Metric icon={Thermometer} label="核心温度" value={data.temp} unit="°C"><Curve channel="heat" sample={sample}/></Metric>
    <Metric icon={Zap} label="实时功耗" value={data.power} unit="W"><Curve channel="watts" sample={sample}/></Metric>
  </>
}

function Job({ progress, data, paused }) {
  const { t } = useLocale()
  return <>
    <div className="job">
      <h3><ListChecks/>{t('整理工作台', 'Tidy desk')}<strong>{progress}%</strong></h3>
      <progress max="100" value={progress} aria-label={t('任务进度','Task progress')}/>
    </div>
    <Metric icon={Hand} label="抓握力矩" value={data.torque} unit="N·m"><span className="hint">{t(paused ? '已暂停' : '稳定接触')}</span></Metric>
    <Metric icon={Route} label="路径规划置信度" value={data.route} unit="%">
      <span className="decision" title={t('动作置信度', 'Motion confidence')}><Triangle/>{t('动作置信度', 'Action score')} <b>{data.confidence}%</b></span>
    </Metric>
  </>
}

function Hearing({ data }) {
  const { t } = useLocale()
  return <>
    <div className="job">
      <h3><AudioLines/>{t('语音输入','Voice input')}<strong>{data.volume} dB</strong></h3>
      <div className="sound-bars" aria-hidden="true">{Array.from({length: 53}, (_, i) =>
        <i key={i} style={{
          height: 20 + Math.abs(Math.sin(i / 6) * Math.cos(i * 1.9)) * 80 + '%',
          animationDuration: 0.37 + (i % 8) / 12 + 's', animationDelay: -i / 15 + 's',
        }}/>)}</div>
    </div>
    <Metric icon={ScanFace} label="注意力焦点" value="前方说话人"><span className="hint">{t('识别中')}</span></Metric>
    <Metric icon={Cpu} label="端侧算力负载" value={data.load} unit="%"><span className="hint">{t('模拟输入','Simulated')}</span></Metric>
  </>
}

function PowerCurve({ energy }) {
  const { t } = useLocale()
  const id = useId()
  // Present charge and projected tail share a smooth, tapering profile.
  const point = energy.percent
  const end = Math.min(116, 86 + (point - SIM.charge) * 30 / (100 - SIM.charge))
  const path = 'M2 36 C24 35 26 27 43 26 S67 13 88 10 Q103 6 118 6'
  const y = 6 + 4 * ((116 - end) / 30) ** 2
  return <svg className="power-curve" viewBox="0 0 122 44" aria-label={t('能源补充曲线','Charging curve')}>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#13bcd2" stopOpacity=".43"/><stop offset="1" stopColor="#21b7da" stopOpacity="0"/>
      </linearGradient>
      <clipPath id={id+'-actual'}><rect x="0" y="0" width={end} height="44"/></clipPath>
    </defs>
    <path d="M2 10h116M2 23h116M2 36h116" stroke="#548da2" opacity=".28" strokeDasharray="1.5 4"/>
    <path d={path} stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" fill="none"/>
    <g clipPath={'url(#'+id+'-actual)'}>
      <path d={path+' V44 H2Z'} fill={'url(#'+id+')'}/>
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </g>
    <circle cx={end} cy={y} r="6" fill="currentColor" opacity=".2"/>
    <circle cx={end} cy={y} r="3" stroke="white" strokeWidth="1.2" fill="currentColor"/>
  </svg>
}

function Charging({ data }) {
  const { t } = useLocale()
  const { energy, chargingPower } = data
  return <>
    <Metric icon={Zap} label="充电功率" value={chargingPower} unit="W">
      <span className="eta"><span><Timer/>{t('预计充满','Full in')}</span><b>{energy.minutes} min</b></span>
    </Metric>
    <Metric icon={BatteryCharging} label="能源补充" value={energy.percent} unit="%">
      <PowerCurve energy={energy}/>
    </Metric>
    <Metric icon={Droplet} label="冷却液纯度" value={SIM.purity} unit="%">
      <div className="coolant"><span><i/>{t('正常','Normal')}</span>
        <meter min="0" max="100" value={SIM.purity} aria-label={t('循环冷却液纯度','Coolant purity')}/>
      </div>
    </Metric>
  </>
}

function Issue({ data }) {
  const { t, en } = useLocale()
  return <>
    <div className="conflict-stats">
      <span className="conflict-tag"><TriangleAlert/>{t('逻辑协议冲突','Conflict')}</span>
      <div className="stability"><span>{t('系统稳定性')}</span><b>{data.stability}%</b></div>
      <div className="stability-meter" aria-hidden="true">{Array.from({length:25}, (_,i) =>
        <i key={i} className={i*4 < data.stability ? 'lit' : ''}/>)}</div>
    </div>
    <div className="assistance" role="alert">
      <h3>{t('等待人工确认','Action needed')}</h3>
      {en ? <p>Clearance would be {SIM.projectedGap} m, below the {SIM.radius} m limit. Cancel the task or select Safe pose.</p>
        : <p>预计间距仅 {SIM.projectedGap} 米，低于 {SIM.radius} 米安全距离。点击「确认介入」取消指令，或选择「安全归位」。</p>}
    </div>
  </>
}

function Fracture() {
  return <svg className="fracture" viewBox="0 0 300 90" aria-hidden="true" fill="none">
    <path d="M0 50H155L130 8H274L246 55H170L198 8L221 48L247 8L278 58L294 31H150L119 83H32L61 34L89 83L118 34L146 83H286"/>
    <path d="M25 43H280M57 18H147L165 54L186 21H295M12 67H245" opacity=".56"/>
  </svg>
}

export function LeftPanel({ mode, data, sample, progress, unstable, docked, pausedFrom }) {
  const { t } = useLocale()
  const state = STATES[mode]
  const chargingPaused = docked && mode === 'paused'
  const title = chargingPaused ? t('充能暂停', 'Paused') : t(state.name)
  const category = { standby:'Ready', listening:'Voice input', executing:'Active task', instability:'Safety hold', charging:'Power dock', paused:'On hold', returning:'Safe pose' }
  const message = chargingPaused ? t('充能已暂停。\n我会留在充能坞等待指令。', 'Charging paused. I’ll wait at the dock.')
    : docked && data.energy.full ? t('电量已充满，关节自检完成。\n我会留在充能坞待命。', 'Battery full. Joint checks complete. I’ll wait at the dock.') : null
  return <section className="left-panel">
    <div className="copy" aria-live="polite" aria-atomic="true">
      <div className="kicker"><span className="status-light"/>{t(state.en, category[mode])}</div>
      <h1>{title}{unstable && <Fracture/>}</h1>
      <p><span className="standard-copy">{message || t(state.intent)}</span>
        <span className="compact-copy">{message || t(state.compact || state.intent)}</span></p>
    </div>
    <div className={'vitals glass' + (unstable ? ' conflict' : docked ? ' charging-metrics' : '')}>
      {unstable ? <Issue data={data}/> : docked ? <Charging data={data}/> :
        mode === 'executing' || pausedFrom === 'executing' ? <Job progress={progress} data={data} paused={!!pausedFrom}/> :
        mode === 'listening' ? <Hearing data={data}/> : <Vitals {...{ data, sample }}/>}
    </div>
  </section>
}

const ticks = Array.from({ length: 120 }, (_, i) =>
  <line key={i} x1="110" y1="7" x2="110" y2={i % 10 ? 10 : 14}
    transform={'rotate(' + 3 * i + ' 110 110)'} opacity={i % 10 ? 0.46 : 0.95}/>)

function RangeGraphic({ unstable }) {
  return <div className="radar" aria-hidden="true">
    <div className="sweep"/>
    <svg viewBox="0 0 220 220" fill="none">
      <g stroke={unstable ? '#cd5668' : '#708ca5'} strokeWidth="1">{ticks}</g>
      <circle cx="110" cy="110" r="91" stroke={unstable ? '#e85167' : '#8ab9e3'} strokeWidth="1.2" opacity=".88"/>
      <g stroke={unstable ? '#c15b6e' : '#7e9dbd'} opacity=".62" strokeWidth=".85">
        <circle cx="110" cy="110" r="61" strokeDasharray="2.5 3"/>
        <circle cx="110" cy="110" r="32" opacity=".72"/>
        <path d="M19 110h182M110 19v182" strokeDasharray="2 4"/>
      </g>
      <g fill={unstable ? '#e54b5c' : '#6fa2d1'}>
        <circle cx="19" cy="110" r="2.3"/><circle cx="201" cy="110" r="2.3"/>
        <circle cx="110" cy="19" r="2.3"/><circle cx="110" cy="201" r="2.3"/>
      </g>
      {unstable && <g stroke="#dd3048">
        <path d="M110 110L139 43" strokeDasharray="3 4" strokeWidth="1.5"/>
        <circle cx="139" cy="43" r="10" opacity=".23" fill="#fb6374"/>
        <circle cx="139" cy="43" r="4.5" fill="#df324f" stroke="white" strokeWidth="1.7"/>
      </g>}
      <circle cx="110" cy="110" r="20" fill={unstable ? '#df3048' : '#4596ef'} opacity=".12"/>
      <circle cx="110" cy="110" r="14.5" fill="#fff" stroke="white" className="beacon"/>
      <path fill={unstable ? '#da2840' : '#297fd4'} d="M109 100q1-2 2 0l7 17q.6 2-1.6 1l-6.4-3.4-6.4 3.4q-2.2 1-1.6-1z" transform="rotate(23 110 110)"/>
    </svg>
  </div>
}

export function Perimeter({ unstable }) {
  const { t } = useLocale()
  return <section className="perimeter glass">
    <h2>{unstable ? <ShieldAlert/> : <ShieldCheck/>}{t('安全边界','Safety zone')} <span className="ok"><i/>{unstable ? t('冲突','Alert') : t('安全','Clear')}</span></h2>
    <RangeGraphic unstable={unstable}/>
    <div className="radius">{unstable ? <><span>{t('预计间距','Predicted')}</span><strong>{SIM.projectedGap} m</strong></>
      : <><strong>{SIM.radius} m</strong><span>{t('内无障碍物','clear radius')}</span></>}</div>
  </section>
}
