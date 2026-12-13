import './fallback.css'

const stills = [
  ['cover', '佩戴展示', 'Fit', '白色人台佩戴透明头显', 'A white mannequin wearing the clear visor'],
  ['studio', '棚拍', 'Studio', '棚拍光线下的镜罩与编织头带', 'Glass visor and woven band in studio light'],
  ['night', '暗场', 'Dark', '暗场中汇向焦点的冰蓝光波导', 'Blue waveguides converging on the focal point in the dark'],
]

// Use renders of the same model, fetched only when the 3D viewer cannot start.
export function showFallback() {
  const viewer = document.querySelector('#viewer')
  viewer.classList.remove('intro')
  viewer.classList.add('gallery')
  document.querySelectorAll('#stage, #opening, #replay, #help, .panel, nav, .hints, #loading')
    .forEach(el => { el.hidden = true })
  const img = new Image()
  const controls = document.createElement('div')
  const note = document.createElement('p')
  controls.setAttribute('role', 'group')
  note.setAttribute('role', 'status')
  let current = 0
  const buttons = stills.map((_, i) => {
    const button = document.createElement('button')
    button.onclick = () => { current = i; update() }
    controls.append(button)
    return button
  })
  function update() {
    const en = document.documentElement.lang === 'en'
    viewer.setAttribute('aria-label', en ? 'Aeris One gallery' : 'Aeris One 图集')
    controls.setAttribute('aria-label', en ? 'Select a view' : '选择视图')
    note.textContent = en ? 'Image preview · Live 3D is unavailable' : '当前无法加载实时 3D，已切换至图片预览'
    buttons.forEach((button, i) => {
      button.textContent = stills[i][en ? 2 : 1]
      button.setAttribute('aria-pressed', i === current)
    })
    img.alt = stills[current][en ? 4 : 3]
    img.src = import.meta.env.BASE_URL + 'aeris/' + stills[current][0] + '.webp'
  }
  viewer.append(img, controls, note)
  document.addEventListener('aeris-language', update)
  update()
}
