import { t } from './dil'
import type { Zorluk } from './sorular'

/**
 * Ortak görsel dil. Her konunun bir rengi (oklch açısı) ve amblemi, her zorluğun bir dağ sırası vardır.
 * Kitaplık rafı, yol haritası, soru kapağı ve süzgeçler hep buradan çizilir.
 */
const nokta = (x: number, y: number, r = 1.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`
const KIMLIK: Record<string, [aci: number, cizim: string]> = {
  react: [
    222,
    `<ellipse cx="12" cy="12" rx="10" ry="3.900"/><ellipse cx="12" cy="12" rx="10" ry="3.900" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="3.900" transform="rotate(120 12 12)"/>${nokta(12, 12)}`,
  ],
  nextjs: [268, '<circle cx="12" cy="12" r="9.500"/><path d="M9 16.500V8l7.500 9.800M15.500 8v5.500"/>'],
  vue: [158, '<path d="M2.500 4.500L12 20.500l9.500-16M7.200 4.500L12 12.700l4.800-8.200"/>'],
  javascript: [
    88,
    `<path d="M8.500 4c-2.700 0-2 3-2 5s-1.500 3-2.500 3c1 0 2.500 1 2.500 3s-.7 5 2 5M15.500 4c2.700 0 2 3 2 5s1.500 3 2.500 3c-1 0-2.500 1-2.500 3s.7 5-2 5"/>${nokta(12, 9)}${nokta(12, 15)}`,
  ],
  typescript: [
    246,
    '<rect x="3" y="3" width="18" height="18" rx="4.500"/><path d="M6.500 10h5.500M9.300 10v7.500M17.800 11c-.8-1.300-3.300-1.200-3.300.6 0 2 3.500 1.400 3.500 3.600 0 2-3 2.200-4 .5"/>',
  ],
  tarayici: [
    200,
    `<rect x="2.500" y="4" width="19" height="16" rx="3"/><path d="M2.500 9h19"/>${nokta(5.8, 6.5, 0.9)}${nokta(8.8, 6.5, 0.9)}`,
  ],
  frontend: [
    332,
    '<path d="M20.500 3.500C14.500 5.500 10 9.500 8.700 13l2.300 2.300c3.500-1.300 7.500-5.800 9.500-11.800zM8 14c-2.700 0-3.600 2-3.600 3.600S3.500 20 2.500 20.300c2.300 1 7.600.9 7.600-4"/>',
  ],
  java: [
    42,
    '<path d="M4.500 10.500h11.500v4.500a5.500 5.500 0 01-5.500 5.500h-.5a5.500 5.500 0 01-5.500-5.500zM16 11.500h1.800a2.600 2.600 0 010 5.200H15.600M8 3c-1.200 1.500 1.200 2.800 0 4.500M12.300 3c-1.200 1.500 1.200 2.800 0 4.500"/>',
  ],
  spring: [
    134,
    '<path d="M20.500 3.500c1.300 9.500-3 15.700-10.200 15.700-4.200 0-6.300-2.600-6.300-5.700C4 7.800 11.500 8 20.500 3.500zM3.500 21c2-5.200 6-8.300 10.500-9.500"/>',
  ],
  eszamanlilik: [
    290,
    '<path d="M2.500 7.500c7 0 6.500 9 13.500 9h5M2.500 16.500c7 0 6.500-9 13.500-9h5M18.500 4.800l2.700 2.700-2.700 2.700M18.500 13.800l2.700 2.700-2.700 2.700"/>',
  ],
  'tasarim-kaliplari': [
    350,
    '<path d="M3.500 3.500h7v7h-7zM13.500 13.500h7v7h-7zM17 2.800L21.200 7 17 11.200 12.800 7z"/><circle cx="7" cy="17" r="3.600"/>',
  ],
  'isletim-sistemi': [62, '<path d="M12 2.800l9.500 5-9.500 5-9.500-5zM2.500 12.200l9.500 5 9.500-5M2.500 16.500l9.500 5 9.500-5"/>'],
  'bilgisayar-mimarisi': [
    172,
    '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 2.500V6M15 2.500V6M9 18v3.500M15 18v3.500M2.500 9H6M2.500 15H6M18 9h3.500M18 15h3.500"/>',
  ],
  derleyiciler: [112, '<path d="M3 3.500h18l-7 8.200v6.800l-4 2.200v-9zM7 7.500h10"/>'],
  backend: [
    186,
    `<rect x="3" y="3.500" width="18" height="7.500" rx="2.200"/><rect x="3" y="13" width="18" height="7.500" rx="2.200"/>${nokta(7, 7.2, 1.2)}${nokta(7, 16.8, 1.2)}<path d="M12 7.200h5M12 16.800h5"/>`,
  ],
  veritabani: [
    26,
    '<ellipse cx="12" cy="5.500" rx="8.500" ry="3"/><path d="M3.500 5.500v13c0 1.700 3.800 3 8.500 3s8.500-1.300 8.500-3v-13M3.500 12c0 1.700 3.800 3 8.500 3s8.500-1.300 8.500-3"/>',
  ],
  ag: [232, '<circle cx="12" cy="12" r="9.500"/><path d="M2.500 12h19M12 2.500c4 3.500 4 15.500 0 19M12 2.500c-4 3.500-4 15.500 0 19"/>'],
  'sistem-tasarimi': [
    256,
    '<rect x="8" y="2.800" width="8" height="5.700" rx="1.600"/><rect x="2" y="15.500" width="8" height="5.700" rx="1.600"/><rect x="14" y="15.500" width="8" height="5.700" rx="1.600"/><path d="M12 8.500V12M6 15.500V12h12v3.500"/>',
  ],
  devops: [194, '<path d="M7.500 8a4 4 0 100 8c3.700 0 5.300-8 9-8a4 4 0 110 8c-3.700 0-5.300-8-9-8z"/>'],
  'yapay-zeka': [
    302,
    '<path d="M10.500 2.800l2.200 6.500 6.500 2.200-6.500 2.200-2.200 6.500-2.200-6.500L1.800 11.500l6.500-2.200zM19 15.500l.9 2.600 2.600.9-2.600.9L19 22.500l-.9-2.600-2.600-.9 2.600-.9z"/>',
  ],
  algoritma: [
    314,
    '<circle cx="12" cy="5" r="2.700"/><circle cx="5.500" cy="18.500" r="2.700"/><circle cx="18.500" cy="18.500" r="2.700"/><path d="M10.800 7.500L6.700 16M13.200 7.500l4.100 8.500"/>',
  ],
  test: [
    146,
    `<path d="M8.500 3h7M9.800 3v6.200l-5 9c-.8 1.500.1 2.800 1.700 2.800h11c1.600 0 2.500-1.300 1.700-2.800l-5-9V3M7.300 14.500h9.400"/>${nokta(11, 17.8, 1.1)}`,
  ],
  guvenlik: [
    14,
    '<path d="M12 2.500l8.500 3.200v6c0 5-3.500 8.400-8.500 9.800-5-1.400-8.500-4.800-8.500-9.800v-6zM8.300 11.800l2.700 2.700 4.800-5"/>',
  ],
  davranis: [52, '<path d="M3.500 4.500h17v12h-8.500L7 20.800v-4.300H3.500zM8 9h8M8 12.200h5"/>'],
  'mulakat-sureci': [6, '<path d="M5 21.500V3.500M5 4h13.500l-3 4.500 3 4.500H5M2.500 21.500h6"/>'],
  japonya: [20, '<path d="M2.500 5c6.500 1.800 12.500 1.800 19 0M4.500 10h15M7.500 6.300V21M16.500 6.300V21M12 6.500V10"/>'],
  liste: [350, '<path d="M4 6.500l1.700 1.700L9 5M4 13l1.700 1.700L9 11.500M12.500 7H20M12.500 13.500H20M4.500 19.500h15.500"/>'],
}
export const konuAcisi = (k: string) => KIMLIK[k]?.[0] ?? 200
export const amblem = (k: string) =>
  `<svg class="amblem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${KIMLIK[k]?.[1] ?? ''}</svg>`

/** Kitaplıktaki raflar. Her konu tam bir rafta durur, test bunu denetler. */
export const RAFLAR: [ad: string, konular: string[]][] = [
  [t('Ön yüz'), ['javascript', 'react', 'nextjs', 'typescript', 'vue', 'tarayici', 'frontend']],
  [t('Arka yüz'), ['backend', 'veritabani', 'java', 'spring', 'eszamanlilik', 'ag']],
  [t('Sistem ve araçlar'), ['sistem-tasarimi', 'yapay-zeka', 'devops', 'guvenlik', 'test']],
  [t('Temeller'), ['algoritma', 'tasarim-kaliplari', 'isletim-sistemi', 'bilgisayar-mimarisi', 'derleyiciler']],
  [t('Mülakatın kendisi'), ['davranis', 'mulakat-sureci', 'japonya']],
]

/** Zorluk dağları: bir, iki ya da üç tepe boyanır. Zorun zirvesi karlıdır. Renk ayırt edilemese de sayı okunur. */
export function daglar(z: Zorluk) {
  const n = { kolay: 1, orta: 2, zor: 3 }[z]
  const t = ['M1 19l6.500-8L14 19z', 'M9 19l8.500-13L26 19z', 'M20 19L31.500 1.500 43 19z']
  return `<svg class="daglar" viewBox="0 0 44 20" aria-hidden="true">${[2, 1, 0]
    .map((i) => `<path d="${t[i]}" class="${i < n ? 'dolu' : ''}"/>`)
    .join('')}${n === 3 ? '<path class="kar" d="M31.500 1.500l-4.200 6.400 2.300-1 1.900 1.900 1.900-1.900 2.300 1z"/>' : ''}</svg>`
}
