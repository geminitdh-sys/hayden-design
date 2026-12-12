import { assetUrl } from '../../src/lib/assetUrl'

export const english = new URLSearchParams(window.location.search).get('lang') === 'en'
export const caseUrl = assetUrl(english ? '/projects/su7?lang=en' : '/projects/su7')
export const iconUrl = assetUrl('/su7/inview.svg')
