import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import App from './App'
import './styles.css'
import './display.css'
import './revisions.css'
import './designer.css'
import './diagnostics.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 320, damping: 32 }}>
      <App />
    </MotionConfig>
  </StrictMode>,
)
