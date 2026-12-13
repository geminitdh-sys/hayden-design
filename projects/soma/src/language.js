let english = new URLSearchParams(globalThis.location?.search).get('lang') === 'en'

export const t = (zh, en) => english ? en : zh

// The current URL stays shareable without restarting WebGL, the camera or audio.
export function switchLanguage() {
  english = !english
  const url = new URL(location.href)
  if (english) url.searchParams.set('lang', 'en')
  else url.searchParams.delete('lang')
  history.replaceState(history.state, '', url)
}
