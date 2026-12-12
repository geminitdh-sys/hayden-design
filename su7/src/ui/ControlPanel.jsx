import { ArrowDownUp, ChevronRight, LockKeyhole, LockKeyholeOpen, Rotate3d, Scan } from 'lucide-react'
import { useState } from 'react'
import { VehicleIcon } from './Icons'

const controls = [
  ['overview', '整车环视'],
  ['sensor', '智驾传感器'],
  ['ride', '空气悬架'],
  ['lights', '氛围灯与大灯'],
]

function PartControls({ view, low, lights, setLow, setLights }) {
  if (view === 'sensor') return <span className="part-info">激光雷达 · 在线</span>
  if (view === 'overview') return <span className="orbit-hint inline-flex items-center"><Rotate3d />拖动旋转视角</span>
  const suspension = view === 'ride'
  const choices = suspension ? ['标准', '低趴运动'] : ['关闭灯光', '开启灯光']
  const current = suspension ? low : lights
  return (
    <div role="group" aria-label={suspension ? '悬架高度' : '灯光设置'} className="part-controls glass flex items-center">
      {choices.map((label, i) => (
        <button key={label} aria-pressed={current === Boolean(i)}
          onClick={() => suspension ? setLow(Boolean(i)) : setLights(Boolean(i))}>
          {label}{suspension && <span>{i ? '110' : '150'} mm</span>}
        </button>
      ))}
    </div>
  )
}

export default function ControlPanel({ view, low, lights, onAction, onReset, drive, setLow, setLights }) {
  const [locked, setLocked] = useState(true)
  const Lock = locked ? LockKeyhole : LockKeyholeOpen
  return (
    <section className="park" inert={drive} aria-label="驻车车控">
      <div className="controls absolute">
        <h1 className="flex items-center">Xiaomi SU7 <span>Max</span></h1>
        <button onClick={() => setLocked(!locked)} className="lock-state flex items-center" aria-label={locked ? '解锁车辆' : '锁定车辆'}>
          <Lock />{locked ? '车辆已锁定' : '车辆已解锁'}
        </button>
        <div className="control-list flex flex-col">
          {controls.map(([id, name]) => (
            <button key={id} className={`control glass flex items-center ${view === id ? 'active' : ''}`}
              aria-label={name} aria-pressed={id === 'lights' ? lights : id === 'ride' ? low : view === id}
              title={id === 'ride' ? (low ? '切换到标准高度' : '切换到低趴运动') : name}
              onClick={() => onAction(id)}>
              <VehicleIcon name={id} />
              <span className="control-label">{name}</span>
              <span className="ml-auto flex items-center control-meta">
                {id === 'lights' ? <span className={`switch ${lights ? 'on' : ''}`} /> :
                  id === 'overview' ? <span className="degree">360°</span> :
                  <>
                    {id === 'ride' ? <><span>{low ? '低趴运动' : '标准'}</span><ArrowDownUp /></> : <ChevronRight />}
                  </>}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="view-bar flex items-center justify-center">
        <PartControls {...{ view, low, lights, setLow, setLights }} />
      </div>
      <button className="reset-view glass grid place-items-center" aria-label="复位视角" title="复位视角" onClick={onReset}><Scan /></button>
    </section>
  )
}
