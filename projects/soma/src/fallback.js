import { t } from './language.js'
import './fallback.css'

// Only request the film if a visitor chooses to play it without WebGL.
export function showFallback() {
  document.body.classList.add('preview')
  const root = import.meta.env.BASE_URL
  const main = document.createElement('main')
  main.className = 'film'
  main.innerHTML = `
    <video controls playsinline muted preload="none" poster="${root}soma/cover.webp" src="${root}soma/tour.mp4"></video>
    <p role="status"></p>
    <a href="${root}projects.html#case/soma"></a>`
  document.body.append(main)
  const video = main.querySelector('video')
  function update() {
    video.setAttribute('aria-label', t('SOMA 住宅演示，20 秒', 'SOMA house tour, 20 seconds'))
    main.querySelector('p').textContent = video.error
      ? t('演示暂时无法播放，请查看设计记录。','The film is unavailable. Explore the project notes below.')
      : t('当前设备无法启动实时 3D，点按播放，观看 20 秒演示。','Live 3D is unavailable here. Press play for a 20-second tour.')
    main.querySelector('a').textContent = t('查看设计记录 ↗','Read the design notes ↗')
  }
  video.addEventListener('error',update)
  document.addEventListener('soma-language',update)
  update()
}
