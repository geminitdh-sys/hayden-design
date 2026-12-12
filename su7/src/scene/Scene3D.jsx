import { memo, Suspense, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import CameraRig from './CameraRig'
import CarModel, { pins } from './CarModel'
import RoadSR from './RoadSR'
import Studio from './Studio'

function Scene3D({ drive, zen, alert, view, low, lights, revision, speedRef, onInspect }) {
  const markers = useRef({})
  const [loaded, setLoaded] = useState(false)
  const progressRef = useRef(0)
  return (
    <div className="scene absolute inset-0">
      <Canvas frameloop={drive ? 'always' : 'demand'} dpr={[1, 1.75]}
        camera={{ fov: 30, near: 0.06, far: 155, position: [-7.68, 2.93, -5.65] }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        fallback={<span>请在支持 WebGL 2 的浏览器中打开</span>}>
        <fog attach="fog" args={['#05080F', 13, 73]} />
        <Suspense fallback={null}>
          <CameraRig drive={drive} view={view} revision={revision} progressRef={progressRef} />
          <CarModel {...{ drive, view, low, lights, markers, setLoaded }} />
          <Studio {...{ drive, lights, progressRef }} />
          <RoadSR {...{ drive, zen, alert, speedRef, progressRef }} />
        </Suspense>
      </Canvas>
      {!loaded && <div className="load-message" role="status">正在载入车辆</div>}
      {!drive && pins.map(pin => (
        <button key={pin.id} ref={el => { markers.current[pin.id] = el }}
          className={`pin ${view === pin.id ? 'is-focused' : ''}`}
          hidden aria-label={`查看${pin.name}`} title={`查看${pin.name}`} onClick={() => onInspect(pin.id)}>
          <span className="pin-dot" />
          {view === pin.id && <span className="pin-caption">{pin.name}</span>}
        </button>
      ))}
    </div>
  )
}

export default memo(Scene3D)
