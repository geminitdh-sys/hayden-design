let english = new URLSearchParams(location.search).get('lang') === 'en'
export const t = (zh, en) => english ? en : zh

export function switchLanguage() {
  english = !english
  const url = new URL(location.href)
  if (english) url.searchParams.set('lang', 'en')
  else url.searchParams.delete('lang')
  history.replaceState(history.state, '', url)
}

export const categories = [
  { key: 'paint', get title() { return t('车身颜色', 'Paint') }, options: [
    { name: '鲨蓝', en: 'Shark Blue', hex: '#1674ce', color: '#056aca', metalness: .12, roughness: .31, extra: 28600 },
    { name: 'GT 银', en: 'GT Silver', hex: '#b8babe', color: '#bdc0c4', metalness: .76, roughness: .29, extra: 16800 },
    { name: '卫红', en: 'Guards Red', hex: '#d4151c', color: '#bd050e', metalness: .19, roughness: .26, extra: 0 },
    { name: '哑灰', en: 'Chalk', hex: '#d2cfc6', color: '#b9b7ae', metalness: .15, roughness: .37, extra: 28600 },
    { name: '巨蟒绿', en: 'Python Green', hex: '#71ba35', color: '#57ab19', metalness: .17, roughness: .25, extra: 28600 },
  ] },
  { key: 'rims', get title() { return t('轮毂涂装', 'Wheels') }, options: [
    { name: '缎面黑', en: 'Satin Black', hex: '#303136', color: '#393a3e', metalness: .66, roughness: .34, extra: 12800 },
    { name: '金属银', en: 'Metallic Silver', hex: '#c3c5c7', color: '#97999b', metalness: .89, roughness: .25, extra: 0 },
    { name: '暗金色', en: 'Neodyme', hex: '#b1976e', color: '#b1976e', metalness: .76, roughness: .32, extra: 16700 },
  ] },
  { key: 'calipers', get title() { return t('制动卡钳', 'Calipers') }, options: [
    { name: 'PCCB 黄', en: 'PCCB Yellow', hex: '#ffca08', color: '#ffbf08', metalness: .18, roughness: .29, extra: 112500 },
    { name: '经典红', en: 'Classic Red', hex: '#da151c', color: '#dc1e1e', metalness: .18, roughness: .29, extra: 0 },
    { name: '低调黑', en: 'Black', hex: '#262728', color: '#222326', metalness: .18, roughness: .29, extra: 6700 },
  ] },
]

export const defaults = { paint: 0, rims: 0, calipers: 0 }
export const basePrice = 2288000
export const money = n => '¥ ' + n.toLocaleString('en-US')
export const price = state => categories.reduce((sum, c) => sum + c.options[state[c.key]].extra, basePrice)

export const views = [
  { get title() { return t('全景 3/4', 'Front ¾') }, angle: 47, pitch: 9, span: 5.72, target: [0, .457, 0] },
  { get title() { return t('正侧轮廓', 'Side') }, angle: 90, pitch: 4, span: 6.4, target: [0, .55, 0] },
  { get title() { return t('车尾特写', 'Rear') }, angle: 196, pitch: 6, span: 5.36, target: [0, .49, 0] },
  { get title() { return t('前脸低视角', 'Low front') }, angle: 0, pitch: 2, span: 5.24, target: [0, .48, 0] },
]
export const spots = [
  {
    get name() { return t('前部空气动力学', 'Front diffuser') }, label: 'AERODYNAMICS', metric: '4', get unit() { return t('档可调', 'settings') },
    get text() { return t('前扩散器引导气流通过车底。四档调节可与后翼配合，平衡前后轴的下压力。', 'The diffuser guides air beneath the car. Its four settings work with the rear wing to balance downforce between the axles.') },
    point: [.48, .24, 2.11], facing: 'front',
    angle: 23, pitch: 6, span: 2.56, target: [.32, .36, 1.94],
  },
  {
    get name() { return t('陶瓷复合制动系统', 'Ceramic brakes') }, label: 'PCCB', metric: '410', get unit() { return t('mm 前制动盘', 'mm front discs') },
    get text() { return t('碳纤维增强陶瓷制动盘与前六活塞卡钳配合，减轻簧下质量，也能承受连续重刹带来的高温。', 'Carbon ceramic discs and six-piston front calipers reduce unsprung weight and withstand the heat of repeated hard braking.') },
    point: [.938, .407, 1.29], facing: 'side',
    angle: 73, pitch: 6, span: 1.94, target: [.86, .36, 1.18],
  },
  {
    get name() { return t('鹅颈式尾翼', 'Swan-neck wing') }, label: 'SWAN-NECK WING', metric: '4', get unit() { return t('档攻角', 'wing angles') },
    get text() { return t('支架从上方连接翼面，让气流更顺畅地通过尾翼下表面，提高高速弯中的后轴稳定性。', 'Mounting the wing from above lets air flow smoothly along its underside, keeping the rear axle stable through fast corners.') },
    point: [.67, 1.16, -1.97], facing: 'wing',
    angle: 137, pitch: 10, span: 2.85, target: [.15, .97, -1.84],
  },
  {
    get name() { return t('水平对置六缸发动机', 'Flat-six engine') }, label: 'BOXER ENGINE', metric: '4.0', get unit() { return t('L 自然吸气', 'L, naturally aspirated') },
    get text() { return t('发动机位于后轴之后。六个独立节气门让油门响应更直接，最高转速可达 9,000 rpm。', 'The flat-six sits behind the rear axle. Six individual throttle valves sharpen response all the way to 9,000 rpm.') },
    point: [0, .805, -1.71], facing: 'back',
    angle: 202, pitch: 25, span: 2.88, target: [0, .75, -1.7],
  },
]
