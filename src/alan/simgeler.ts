import { DIL, t } from './dil'
import { AY_KISA } from './zaman'

export type UygulamaId = 'masa' | 'calis' | 'yol' | 'kitap' | 'not' | 'gecmis' | 'haber' | 'ayar'

/** Küçük çizgi simgeler, 24x24 */
export const CIZGI = {
  masa: 'M3 5h18v12H3zM9 21h6M12 17v4',
  yol: 'M6 4a2 2 0 100 4 2 2 0 000-4zM18 16a2 2 0 100 4 2 2 0 000-4zM8 6h7a3.500 3.500 0 010 7H9a3.500 3.500 0 000 7h7',
  kitap: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11',
  not: 'M6 3h9l4 4v14H6zM9 12h7M9 16h5',
  gecmis: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  ayar: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  ciz: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',
  kod: 'M8 7l-5 5 5 5M16 7l5 5-5 5',
  ampul: 'M9 18h6M10 21h4M12 3a6 6 0 00-4 10.500c.8.8 1 1.500 1 2.500h6c0-1 .2-1.700 1-2.500A6 6 0 0012 3z',
  kilit: 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3',
  ates: 'M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z',
  arti: 'M12 5v14M5 12h14',
  tik: 'M5 12.500l4.500 4.500L19 7.500',
  goz: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9.300a2.700 2.700 0 100 5.400 2.700 2.700 0 000-5.400z',
  zar: 'M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01',
  ara: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4 4',
  ok: 'M5 12h14M13 6l6 6-6 6',
  oynat: 'M8 5.500v13l11-6.500z',
  duraklat: 'M8 5v14M16 5v14',
  sil: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  geri: 'M9 7L4 12l5 5M4 12h11a5 5 0 010 10h-2',
  ev: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  menu: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
  muzik: 'M9 17.500V6l10-2v11.500M6.500 15a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM16.500 13a2.500 2.500 0 100 5 2.500 2.500 0 000-5z',
  haber: 'M4 5h13v14H6a2 2 0 01-2-2zM17 9h3v8a2 2 0 01-2 2M7.500 9h6M7.500 12.500h6M7.500 16h4',
  dil: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3.500 6 3.500 9s-.5 6-3.500 9c-3-3-3.500-6-3.500-9s.5-6 3.500-9z',
  ileriSar: 'M5 6v12l8-6zM13 6v12l8-6z',
  geriSar: 'M19 6v12l-8-6zM11 6v12l-8-6z',
  kapat: 'M6 6l12 12M18 6L6 18',
  ogren: 'M3 9l9-4 9 4-9 4zM7 11v5c3 2.500 7 2.500 10 0v-5M21 9v5',
  kopuk:
    'M3 3l18 18M8.500 16a5 5 0 017 0M5 12.500a10 10 0 014-2.400M19 12.500a10 10 0 00-2.300-1.700M2 9a15 15 0 014.200-2.600M22 9A15 15 0 0010.500 5M12 20h.01',
  kablosuz: 'M8.500 16a5 5 0 017 0M5 12.500a10 10 0 0114 0M2 9a15 15 0 0120 0M12 20h.01',
  yorum: 'M4 5h16v11H10l-4.500 4v-4H4zM8 9h8M8 12.500h5',
  begen: 'M7 11v9H4v-9zM7 11l4-7a2 2 0 012.500 2.400L12.700 10H18a2 2 0 012 2.400l-1.300 6A2 2 0 0116.700 20H7',
  begenme: 'M17 13V4h3v9zM17 13l-4 7a2 2 0 01-2.500-2.400l.8-3.600H6a2 2 0 01-2-2.400l1.300-6A2 2 0 017.300 4H17',
  gul: 'M12 3a9 9 0 100 18 9 9 0 000-18zM7.500 13h9a4.500 4.500 0 01-9 0zM8 9.500l1.500-1 1.500 1M13 9.500l1.500-1 1.500 1',
  uzgun: 'M12 3a9 9 0 100 18 9 9 0 000-18zM8.500 16.500a4.500 4.500 0 017 0M9 10h.01M15 10h.01M16 12.500v1.500',
  kizgin:
    'M12 3a9 9 0 100 18 9 9 0 000-18zM8.500 16.500a4.500 4.500 0 017 0M7.500 8.500l3 1.500M16.500 8.500l-3 1.500M9 11.500h.01M15 11.500h.01',
  linkedin: 'M4 4h16v16H4zM8 11v5.500M8 7.700h.01M12 16.500V11M12 13.500c0-3 4.500-3 4.500 0v3',
  github:
    'M9 20v-3c-3 .8-4-1-5-2M15 21v-4c0-1-.3-1.700-.8-2 2.800-.4 5-1.500 5-5.300 0-1.200-.4-2.200-1.100-3 .2-.8.2-1.800-.2-2.700-1 0-2 .5-2.900 1.100a10 10 0 00-6 0C8.100 4.500 7.100 4 6.100 4c-.4.900-.4 1.900-.2 2.700-.7.8-1.100 1.800-1.100 3 0 3.800 2.200 4.900 5 5.300-.5.400-.8 1-.8 2v4',
  x: 'M4.500 4h3.500l11.500 16H16zM19 4l-6.200 7M11 13.500L5 20',
  instagram:
    'M8 4h8a4 4 0 014 4v8a4 4 0 01-4 4H8a4 4 0 01-4-4V8a4 4 0 014-4zM12 8.500a3.500 3.500 0 100 7 3.500 3.500 0 000-7zM16.800 7.200h.01',
  youtube: 'M6 6h12a3 3 0 013 3v6a3 3 0 01-3 3H6a3 3 0 01-3-3V9a3 3 0 013-3zM10.500 9.500v5l4-2.500z',
  bilgi: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v5.500M12 7.500h.01',
  esitle: 'M4 11a8 8 0 0114-4l2 2M20 4v5h-5M20 13a8 8 0 01-14 4l-2-2M4 20v-5h5',
  disari: 'M8 6h10v10M18 6L6 18',
  dokun: 'M9 11V5.500a1.500 1.500 0 013 0V11l5 1.200a2 2 0 011.500 2.300l-.8 4.500H10l-4-5.500c1-1 2-.8 3 .5z',
  gunesAy: 'M12 4a8 8 0 100 16 6.500 6.500 0 010-16z',
} as const
export type CizgiAd = keyof typeof CIZGI

const kare = (g: string, ic: string) =>
  `<svg class="app" viewBox="0 0 64 64" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="14.500" fill="url(#${g})"/>${ic}<rect x="2.600" y="2.600" width="58.800" height="58.800" rx="14" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="1.200"/></svg>`
export const isaret = (s: number, c = '') =>
  `<svg class="isaret ${c}" width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path class="o1" d="M7 15l15 17L7 49" opacity=".45"/><path class="o2" d="M23 15l15 17-15 17"/></g><g class="im"><rect x="41" y="31" width="20" height="21" rx="4.500" fill="#d9483b"/><path d="M46 42l4 4 7-8" fill="none" stroke="#fff" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`
export const GRADYAN = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[
  ['gk', '#31505f', '#0c1a22'],
  ['gm', '#dff3e2', '#9ccfae'],
  ['gr', '#b9794a', '#6d3d1f'],
  ['gs', '#fffdf6', '#ece5d2'],
  ['gb', '#ffffff', '#e6eaee'],
  ['ga', '#e3e7ea', '#9aa5ad'],
  ['gd', '#8b979f', '#4d5961'],
  ['gn', '#6fb0c6', '#2a6a86'],
  ['gy', '#ffd466', '#f2ad2e'],
  ['gf', '#ffc24a', '#e8452f'],
]
  .map(
    ([i, a, b]) =>
      `<linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`,
  )
  .join(
    '',
  )}<filter id="gol" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="1.500" stdDeviation="1.400" flood-opacity=".38"/></filter></defs></svg>`
export const SIMGE: Record<UygulamaId, () => string> = {
  masa: () =>
    kare(
      'gk',
      '<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M13 20l10 12-10 12" opacity=".5"/><path d="M25 20l10 12-10 12"/></g><g filter="url(#gol)" transform="rotate(-7 46 39)"><rect x="38" y="31" width="15" height="16" rx="3.500" fill="#d9483b"/><path d="M42 39l3 3 5-6" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></g>',
    ),
  calis: () =>
    kare(
      'gb',
      '<g filter="url(#gol)"><rect x="9" y="12" width="46" height="40" rx="6" fill="#10242e"/></g><path d="M9 18a6 6 0 016-6h34a6 6 0 016 6v2H9z" fill="#29424f"/><circle cx="15" cy="16" r="1.800" fill="#f0655a"/><circle cx="21" cy="16" r="1.800" fill="#f2b544"/><circle cx="27" cy="16" r="1.800" fill="#5cc27f"/><g stroke-width="3" stroke-linecap="round"><path d="M15 27h9" stroke="#8cb8e0"/><path d="M28 27h10" stroke="#e6f0ee"/><path d="M19 34h13" stroke="#8fd6a8"/><path d="M19 41h7" stroke="#f2a59c"/></g><g filter="url(#gol)" transform="rotate(42 44 40)"><path d="M40 19h8v28l-4 8-4-8z" fill="#f4b73f"/><path d="M40 47h8l-4 8z" fill="#f6dfb8"/><path d="M42.600 52.300h2.800L44 55z" fill="#222"/><path d="M40 19h8v5h-8z" fill="#e2776c"/></g>',
    ),
  yol: () =>
    kare(
      'gm',
      '<g filter="url(#gol)"><path d="M9 17l15-5 16 5 15-5v36l-15 5-16-5-15 5z" fill="#fff"/></g><path d="M24 12l16 5v36l-16-5z" fill="#d4e9dd"/><path d="M9 38c8-5 11 2 15 0v10L9 53zM40 30c6 3 10-4 15-2v20l-15 5z" fill="#8cc6e8" opacity=".75"/><path d="M15 43c6-1 4-11 12-11s6 8 13 5" fill="none" stroke="#e0523f" stroke-width="3" stroke-dasharray="1 5.500" stroke-linecap="round"/><g filter="url(#gol)"><path d="M44 37c-7-8-9-11-9-15a9 9 0 0118 0c0 4-2 7-9 15z" fill="#e0523f"/><circle cx="44" cy="22" r="3.600" fill="#fff"/></g>',
    ),
  kitap: () =>
    kare(
      'gr',
      '<rect x="7" y="48" width="50" height="5" rx="1.500" fill="#4c2812"/><g filter="url(#gol)"><rect x="11" y="16" width="10" height="32" rx="2" fill="#2f7f9d"/><rect x="22" y="21" width="8" height="27" rx="2" fill="#f2e7cf"/><rect x="31" y="14" width="11" height="34" rx="2" fill="#c9473b"/><path d="M43.500 20.500l7.500-2 7 28-7.500 2z" fill="#57a877"/></g><g fill="#fff" opacity=".7"><rect x="13" y="21" width="6" height="2"/><rect x="13" y="25" width="6" height="2"/><rect x="33.500" y="20" width="6" height="2"/><rect x="33.500" y="39" width="6" height="2"/></g><rect x="24" y="27" width="4" height="10" fill="#b98b45"/>',
    ),
  not: () =>
    kare(
      'gs',
      '<path d="M2 20v-3.500A14.500 14.500 0 0116.500 2h31A14.500 14.500 0 0162 16.500V20z" fill="url(#gy)"/><path d="M8 20v2M14 20v2M20 20v2M26 20v2M32 20v2M38 20v2M44 20v2M50 20v2M56 20v2" stroke="#b98a22" stroke-width="1.500"/><path d="M12 35h26" stroke="#ffd466" stroke-width="8"/><g stroke="#7d7768" stroke-width="2.600" stroke-linecap="round"><path d="M12 29h38M12 37h26M12 45h32M12 53h17"/></g>',
    ),
  gecmis: () =>
    kare(
      'gb',
      `<path d="M2 21v-4.500A14.500 14.500 0 0116.500 2h31A14.500 14.500 0 0162 16.500V21z" fill="#d9483b"/><text x="32" y="16.500" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.500" font-weight="700" fill="#fff">${AY_KISA[new Date().getMonth()]!.toLocaleUpperCase(DIL)}</text><text x="32" y="53" text-anchor="middle" font-family="system-ui,sans-serif" font-size="32" font-weight="600" letter-spacing="-1" fill="#1c2b33">${new Date().getDate()}</text>`,
    ),
  haber: () =>
    kare(
      'gn',
      '<g filter="url(#gol)"><path d="M46 20h7a3 3 0 013 3v24a5 5 0 01-5 5h-5z" fill="#d8dfe3"/><path d="M10 15a3 3 0 013-3h31a3 3 0 013 3v34a5 5 0 004 3H15a5 5 0 01-5-5z" fill="#fff"/></g><path d="M15.500 18h26" stroke="#1c2b33" stroke-width="4.500" stroke-linecap="round"/><rect x="15" y="25" width="12.500" height="11" rx="2" fill="#d9483b"/><path d="M32 27h10M32 31h10M32 35h7M15.500 41.500h26.500M15.500 46h20" stroke="#8b979f" stroke-width="2.200" stroke-linecap="round"/>',
    ),
  ayar: () =>
    kare(
      'ga',
      '<g filter="url(#gol)"><circle cx="32" cy="32" r="19.500" fill="none" stroke="url(#gd)" stroke-width="7" stroke-dasharray="6.130 4.080"/><circle cx="32" cy="32" r="17" fill="url(#gd)"/></g><circle cx="32" cy="32" r="12" fill="none" stroke="#dfe5e8" stroke-width="2.500"/><path d="M32 32V20M32 32l10.400 6M32 32l-10.400 6" stroke="#dfe5e8" stroke-width="3"/><circle cx="32" cy="32" r="4.500" fill="#dfe5e8"/>',
    ),
}

export const alev = (s: number, g = 1) =>
  `<svg class="alev" width="${s}" height="${s}" viewBox="0 0 64 72" aria-hidden="true" style="--g:${g}"><path class="a1" d="M33 3c3 14 21 21 21 41a22 22 0 01-44 0c0-10 6-16 10-21 1 6 4 9 7 9 5-8-1-18 6-29z" fill="url(#gf)"/><path class="a2" d="M34 29c2 8 11 11 11 22a13 13 0 01-26 0c0-6 4-9 6-12 1 3 3 5 5 5 3-5 1-9 4-15z" fill="#ffd35c"/><path class="a3" d="M33 46c1 4 5 5 5 10a6.500 6.500 0 01-13 0c0-4 5-5 8-10z" fill="#fff6d8"/></svg>`

/** Hanko mührü. Tarih mührün basıldığı gündür. */
export function muhurSvg(s: number, r = -10, an: number | Date = Date.now()) {
  const d = new Date(an)
  return `<svg class="muhur" width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true" style="transform:rotate(${r}deg)"><g fill="none" stroke="var(--muhur)"><circle cx="50" cy="50" r="46" stroke-width="5"/><circle cx="50" cy="50" r="38" stroke-width="1.8"/><path d="M33 31l8 8 17-18" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g><rect x="4" y="46" width="92" height="21" rx="3" fill="var(--muhur)"/><g text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800"><text x="50" y="61" font-size="13.5" fill="var(--muhur-yazi)">${t('ÖĞRENDİM')}</text><text x="50" y="82" font-size="11" fill="var(--muhur)">${d.getDate()} ${AY_KISA[d.getMonth()]!.toLocaleUpperCase(DIL)}</text></g></svg>`
}
