import type { Tercih } from './kayit'
import { t } from './dil'
import { SAZ } from './manzara'

/**
 * Şehirlerin küçük ögeleri: yakından bakana ayrılmış ayrıntılar.
 * Masaüstünde kartların üstündeki ufukta (taban en çok 518) ve altındaki ön planda (790 sonrası) görünürler.
 * Telefona manzaranın 894-1306 arası sığar.
 */
export type Oge = {
  /** SVG içi, kendi ölçüsünde */ c: string
  en: number
  boy: number
  /** [x, taban, ölçek]. Ölçek eksiyse öge ters döner. */
  yer: readonly (readonly [number, number, number])[]
  /** ön plandaki tepelerin arkasında mı durur */ arka?: boolean
  /** canlı katmandaki hareketi, canli.css'teki sınıf. h-onde kımıldamaz, yalnızca hareketlilerin önünde durur. */ hareket?: string
}
const y = (d: string, f: string, ek = '') => `<path fill="${f}" d="${d}"${ek}/>`
const c = (d: string, s: string, w: number, ek = '') =>
  `<path fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" d="${d}"${ek}/>`
const o = (x: number, yy: number, r: number, f: string) => `<circle cx="${x}" cy="${yy}" r="${r}" fill="${f}"/>`
const kez = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('')

/** Flamingo: Seyfe Gölü ve Gediz Deltası */
const FLAMINGO: Oge = {
  c:
    c('M17 26v21M21 26v12l-4 3', '#c9606a', 1.3) +
    y('M8 22c2-7 12-9 19-3 2 2 3 4 5 5-6 4-17 5-21 2-2-1-3-2-3-4z', '#f2a0a6') +
    y('M20 18c5 0 9 3 12 6-5 1-10 0-13-2z', '#e5727f') +
    c('M10 22C3 18 12 11 9 6 8 3 4 3 3 6', '#f2a0a6', 2.4) +
    y('M1.500 5.500c1-2 3-2 4 0l-3 5c-1-1-1.500-3-1-5z', '#2c2326'),
  en: 34,
  boy: 48,
  yer: [],
}

// ---- Kırşehir ----
const CEVIZ: Oge = {
  c:
    y('M102 232c6-42 2-72-16-104l9-5c8 12 13 24 16 34 1-20 6-36 18-52l9 6c-14 22-17 62-9 121z', '#6b4a33') +
    y('M102 232c6-42 2-72-16-104l4-2c17 30 21 64 17 106z', '#4d3322') +
    `<g fill="#3f6b3a">${[
      [58, 98, 44],
      [110, 60, 56],
      [166, 94, 46],
      [84, 126, 34],
      [142, 128, 36],
      [30, 122, 26],
      [194, 124, 26],
    ]
      .map(([a, b, r]) => o(a!, b!, r!, '#3f6b3a'))
      .join('')}</g>` +
    [
      [46, 84, 26],
      [98, 40, 32],
      [154, 76, 27],
      [78, 108, 18],
      [134, 112, 19],
      [184, 112, 13],
    ]
      .map(([a, b, r]) => o(a!, b!, r!, '#5b8a48'))
      .join('') +
    [
      [36, 76, 12],
      [88, 28, 15],
      [146, 64, 12],
    ]
      .map(([a, b, r]) => o(a!, b!, r!, '#7da85c'))
      .join('') +
    [
      [64, 128],
      [122, 92],
      [170, 122],
      [40, 110],
      [104, 132],
      [148, 104],
      [82, 74],
    ]
      .map(([a, b]) => o(a!, b!, 5, '#a9c26a') + o(a! + 8, b! + 3, 5, '#96b257'))
      .join('') +
    o(130, 138, 4.5, '#8a5a34') +
    c('M130 133.500v9', '#5d3a1e', 1),
  en: 222,
  boy: 232,
  yer: [[918, 524, 1]],
}
const ABDAL: Oge = {
  c:
    y('M-8 80h102l7 7H-15z', '#9c2f2a') +
    kez(8, (i) => y(`M${-3 + i * 12.5} 83.500l4-2.500 4 2.500-4 2.500z`, i % 2 ? '#e8c98e' : '#2e5a6b')) +
    y('M6 80c0-12 16-17 37-17s38 5 38 17z', '#3c4250') +
    y('M25 68c-3-19 2-34 17-36 17 0 23 15 21 36z', '#6a5039') +
    y('M38 33h10l-3 18h-3z', '#f1e8d8') +
    o(43, 22, 9, '#d8a078') +
    y('M33 19c0-8 5-11 11-11 7 0 11 4 10 10l5 2-1 2H34z', '#39332f') +
    c('M39 26.500q4-2 8 0', '#3a2a20', 2.2) +
    `<g transform="translate(20 68) rotate(61) scale(.215)">${SAZ}</g>` +
    c('M58 42q7 12 18 1', '#5b4430', 7) +
    o(77, 42, 3.4, '#d8a078') +
    `<g class="vuran">${c('M28 42q-9 13 8 18', '#5b4430', 7)}${o(38, 61, 3.4, '#d8a078')}</g>`,
  en: 104,
  boy: 88,
  yer: [[1052, 522, 0.86]],
  hareket: 'h-abdal',
}
const CACABEY: Oge = {
  c:
    // Çinili, kalın minare
    y('M6 150l2-104h24l2 104z', '#c98d5c') +
    [58, 72, 86, 100, 114].map((a) => c(`M9 ${a}l4-4 4 4 4-4 4 4 4-4`, '#2f9aa0', 2)).join('') +
    y('M4 46q16-8 32 0v-10q-16-8-32 0z', '#a9714a') +
    y('M10 32q10-34 20 0z', '#7d8f97') +
    // Gövde
    y('M36 72h152v78H36z', '#d9ba8c') +
    y('M32 67h160v6H32z', '#b8925f') +
    c('M36 90h152M36 108h152M36 126h152', '#b8925f', 0.8, ' opacity=".7"') +
    // Rokete benzetilen köşe sütunları
    [40, 184].map((a) => y(`M${a - 5} 150V98l5-12 5 12v52zM${a - 7} 150l2-12h10l2 12z`, '#c39a66')).join('') +
    // Taç kapı
    y('M84 42h56v108H84z', '#e6cca0') +
    y('M80 37h64v6H80z', '#b8925f') +
    kez(6, (i) => y(`M84 ${52 + i * 16}h6v8h-6zM134 ${52 + i * 16}h6v8h-6z`, '#8b5a3a')) +
    y('M94 150V84l18-28 18 28v66z', '#a97c4e') +
    y('M99 150V90l13-20 13 20v60z', '#5a3c26') +
    y('M104 150v-36a8 8 0 0116 0v36z', '#2f6f78') +
    // Külahlı türbe
    y('M148 67V46h32v21z', '#d9ba8c') +
    y('M144 47l20-34 20 34z', '#7d8f97') +
    c('M164 13v-7', '#c9a04a', 1.6) +
    `<g fill="#ffdf9a" class="isikli">${[56, 70, 156, 170].map((a) => `<path d="M${a} 112V98a3.500 3.500 0 017 0v14z"/>`).join('')}<path d="M18 74h4v10h-4zM18 104h4v10h-4z"/></g>`,
  en: 196,
  boy: 150,
  yer: [[1156, 522, 1.06]],
  arka: true,
}
const KUMBET: Oge = {
  c:
    y('M10 96l8-26V48h44v22l8 26z', '#cfae80') +
    y('M14 49h52L40 4z', '#94795a') +
    y('M40 4l26 45H50z', '#7c634a') +
    y('M33 96V72l7-11 7 11v24z', '#5a3c26') +
    c('M18 58h44M14 84h12M54 84h12', '#a9845a', 1.4) +
    c('M40 4v-4', '#c9a04a', 1.6),
  en: 80,
  boy: 96,
  yer: [[560, 522, 0.9]],
  arka: true,
}
const HALI: Oge = {
  c:
    c('M4 84V6M96 84V6M0 8h100', '#6b4a33', 4) +
    y('M12 8h76v68H12z', '#9c2f2a') +
    y('M17 12h66v60H17z', '#e6c98f') +
    y('M20 15h60v54H20z', '#2e5a6b') +
    y('M26 66V38h6l6-9 6-5 6-5 6 5 6 5 6 9h6v28z', '#b5382f') +
    y('M36 66V44l14-14 14 14v22z', '#8a2622') +
    y('M50 36l6 8-6 8-6-8zM50 52l4 6-4 6-4-6z', '#e6c98f') +
    kez(6, (i) => y(`M${22 + i * 10} 17l3 3-3 3-3-3z`, '#e6c98f')) +
    c(
      kez(13, (i) => `M${14 + i * 6} 76v5`),
      '#f0e2c0',
      1.2,
    ),
  en: 100,
  boy: 86,
  yer: [[1100, 880, 0.9]],
}
const SEPET: Oge = {
  c:
    [
      [22, 20],
      [34, 15],
      [46, 20],
      [28, 12],
      [40, 9],
    ]
      .map(([a, b]) => o(a!, b!, 7, '#a8713f') + c(`M${a! - 5} ${b}q5-3 10 0M${a} ${b! - 6}v12`, '#6b421f', 1))
      .join('') +
    y('M8 20h52l-7 28H15z', '#b98a4e') +
    c('M10 27h48M12 34h44M14 41h40M20 21l3 26M34 21v26M48 21l-3 26', '#7d5527', 1.4) +
    o(68, 43, 6, '#a8713f') +
    c('M63 43q5-3 10 0', '#6b421f', 1) +
    y('M76 48a6 6 0 0112 0z', '#a8713f') +
    y('M78 47a4 4 0 018 0z', '#ecd3a4'),
  en: 90,
  boy: 48,
  yer: [[236, 872, 0.95]],
}
// ---- Ankara ----
const GUNES_KURSU: Oge = {
  c:
    y('M26 104h40l6 16H20zM34 92h24v12H34z', '#b9b2a2') +
    c('M30 90C10 84 6 66 12 52M62 90c20-6 24-24 18-38', '#9a6a2e', 4) +
    c('M46 24a30 30 0 10.1 0z', '#b07a34', 5) +
    c('M46 26v56M18 54h56M26 34l40 40M66 34L26 74M46 40l14 14-14 14-14-14z', '#b07a34', 2) +
    [
      [46, 18],
      [22, 29],
      [70, 29],
    ]
      .map(([a, b]) => c(`M${a} ${b}v-7`, '#9a6a2e', 2) + o(a!, b! - 10, 4.5, '#c99447'))
      .join('') +
    o(46, 54, 5, '#c99447'),
  en: 92,
  boy: 120,
  yer: [[556, 522, 0.85]],
}
const EVLER: Oge = {
  c: [
    [0, 34, 44, '#efe3cb'],
    [40, 40, 52, '#e7cfa4'],
    [86, 34, 42, '#f2ead9'],
    [126, 42, 56, '#e2b98d'],
    [174, 36, 46, '#efe3cb'],
    [216, 40, 54, '#ead6b2'],
    [262, 34, 42, '#f2ead9'],
  ]
    .map(([x, w, h, f]) => {
      const [a, e, b] = [x as number, w as number, 64 - (h as number)]
      return (
        y(`M${a + 3} ${b + 22}h${e - 6}V64h-${e - 6}z`, '#b7a58a') +
        y(`M${a} ${b}h${e}v24H${a}z`, f as string) +
        y(`M${a - 4} ${b + 1}l8-11h${e - 8}l8 11z`, '#a5482f') +
        c(`M${a} ${b + 24}h${e}M${a + e / 2} ${b + 1}v22`, '#6b4a33', 1.6) +
        [0.14, 0.62]
          .map((k) => y(`M${a + e * k} ${b + 6}h8v12h-8z`, '#5b3b28') + `<path class="isikli" d="M${a + e * k + 1.5} ${b + 7.5}h5v9h-5z"/>`)
          .join('') +
        y(`M${a + e / 2 - 4} 64V${b + 32}h8V64z`, '#5b3b28')
      )
    })
    .join(''),
  en: 298,
  boy: 64,
  yer: [[176, 522, 1.1]],
}
const KECI: Oge = {
  c:
    c('M22 42v15M30 43v14M52 43v14M60 42v15', '#d9cfbd', 4) +
    y(
      'M14 30c-3-12 8-16 16-14 8-4 20-4 28-1 10 1 12 10 9 18 0 8-5 11-9 14-3-3-5 1-8 1-3-3-6 1-9 0-3-3-6 1-9-1-4 2-7-1-9-3-5 0-8-7-9-14z',
      '#f6f1e6',
    ) +
    c('M22 26q3 4 6 0M34 24q3 4 6 0M46 25q3 4 6 0M28 35q3 4 6 0M40 35q3 4 6 0M52 34q3 4 6 0', '#d3c6ae', 1.5) +
    `<g class="basi">${y('M66 24c-2-8 4-13 11-11 5 1 10 6 10 9s-4 4-8 3c-3 5-10 5-13-1z', '#f6f1e6')}${c('M72 13C68 2 58 2 55 8M76 13C75 1 66-3 60 0', '#a08a68', 2.6)}${y('M70 17c-5 0-9 2-10 6 5 1 9-1 11-3z', '#e6dac4')}${y('M80 25l2 8-5-7z', '#e6dac4')}${o(78, 17.5, 1.3, '#2b2320')}</g>`,
  en: 90,
  boy: 58,
  yer: [
    [1010, 866, 0.84],
    [1180, 874, -0.68],
  ],
  hareket: 'h-keci',
}
const KUGULU: Oge = {
  c:
    `<ellipse cx="80" cy="42" rx="78" ry="10" fill="#8fc4cf" opacity=".75"/>` +
    c('M20 42h26M96 46h34', '#fff', 1.2, ' opacity=".6"') +
    [0, 1]
      .map(
        (i) =>
          `<g transform="${i ? 'translate(146 6) scale(-.85 .85)' : 'translate(14 0)'}">${y('M6 32c6-12 26-14 40-8l10-4c0 12-10 20-26 20C16 40 8 38 6 32z', '#fff')}${y('M22 28c8-6 20-5 28-2-6 8-20 9-28 2z', '#dfe7ea')}${c('M10 32C4 24 18 16 12 8 10 4 5 5 4 8', '#fff', 4)}${y('M5.500 6L-2 10l6 1.500z', '#e38b2d')}</g>`,
      )
      .join(''),
  en: 160,
  boy: 54,
  yer: [[206, 880, 0.95]],
}
const TREN: Oge = {
  c:
    y('M0 26c4-14 20-20 44-20h232c24 0 40 6 44 20 0 4-2 6-6 6H6c-4 0-6-2-6-6z', '#f4f6f7') +
    y('M2 22h316l2 5H0z', '#c8242f') +
    y('M12 18c5-6 14-8 24-8v8zM308 18c-5-6-14-8-24-8v8z', '#25323b') +
    kez(18, (i) => y(`M${46 + i * 13} 11h9v6h-9z`, '#2f4450')) +
    c('M110 6v26M212 6v26', '#9aa6ad', 1.4) +
    y('M10 32h300v3H10z', '#4b5860'),
  en: 320,
  boy: 36,
  yer: [[620, 818, 0.8]],
  hareket: 'h-tren',
}
// ---- İstanbul ----
const KIZ_KULESI: Oge = {
  c:
    y('M0 96q46-14 92 0l4 8H-4z', '#7b6a5c') +
    y('M12 70h68v24H12z', '#efe3cf') +
    y('M8 70l8-9h60l8 9z', '#a5482f') +
    y('M34 24h22v46H34z', '#f4ead8') +
    y('M30 40h30v4H30z', '#b99c77') +
    y('M31 24h28v4H31z', '#b99c77') +
    y('M36 12h18v12H36z', '#e4d3b5') +
    y('M33 12q12-16 24 0z', '#6d7f88') +
    c('M45 4v-16', '#8a949a', 1.6) +
    y('M45-12h12v7H45z', '#e30a17') +
    `<g class="isikli">${[20, 32, 54, 66].map((a) => `<path d="M${a} 88V80a3 3 0 016 0v8z"/>`).join('')}<path d="M42 58v-8a3 3 0 016 0v8zM42 36v-5h6v5zM39 15h12v6H39z"/></g>`,
  en: 92,
  boy: 104,
  yer: [[1328, 802, 1]],
}
const TRAMVAY: Oge = {
  c:
    c('M70 14L58 0h24', '#3a3a3a', 1.8) +
    y('M8 14h128l4 6H4z', '#8f1c20') +
    y('M6 20h132v20H6z', '#f5ead2') +
    y('M4 38h136v20H4z', '#c4262b') +
    y('M4 44h136v2.500H4z', '#f0cf7a') +
    kez(6, (i) => y(`M${27 + i * 15.5} 23h12v14h-12z`, '#3f5a66')) +
    y('M9 22h13v34H9zM122 22h13v34h-13z', '#7b181b') +
    y('M11 24h9v14h-9zM124 24h9v14h-9z', '#3f5a66') +
    y('M12 58h120v4H12z', '#3a2f2c') +
    [32, 50, 94, 112].map((a) => o(a, 63, 5, '#2b2624')).join('') +
    o(138, 50, 2.6, '#ffe9a8'),
  en: 144,
  boy: 68,
  yer: [[1120, 850, 0.72]],
  hareket: 'h-tramvay',
}
const SIMITCI: Oge = {
  c:
    kez(6, (i) => y(`M${4 + i * 12} 8h12v9a6 6 0 01-12 0z`, i % 2 ? '#fff' : '#c4262b')) +
    c('M8 16v28M72 16v28', '#7b181b', 2.4) +
    `<path d="M8 26h64v20H8z" fill="#dff0f2" opacity=".55"/>` +
    [
      [18, 40],
      [30, 40],
      [42, 40],
      [54, 40],
      [24, 32],
      [36, 32],
      [48, 32],
      [62, 38],
    ]
      .map(([a, b]) => `<circle cx="${a}" cy="${b}" r="4.400" fill="none" stroke="#b56a2c" stroke-width="3"/>`)
      .join('') +
    y('M4 46h72v20H4z', '#c4262b') +
    y('M4 50h72v3H4z', '#f0cf7a') +
    c('M76 48l12-4', '#7b181b', 3) +
    [22, 58]
      .map(
        (a) =>
          `<circle cx="${a}" cy="72" r="9" fill="none" stroke="#3a2f2c" stroke-width="2.400"/>` +
          c(`M${a - 8} 72h16M${a} 64v16`, '#3a2f2c', 1.2),
      )
      .join(''),
  en: 90,
  boy: 82,
  yer: [[984, 888, 0.82]],
}
const BALIKCI: Oge = {
  c:
    c('M0 58h170M10 58v22M50 58v22M90 58v22M130 58v22M166 58v22', '#55636b', 2.6) +
    [
      [24, '#35566b'],
      [72, '#8a4a34'],
      [122, '#4f6b45'],
    ]
      .map(([a, f], i) => {
        const x = a as number
        return (
          y(`M${x - 5} 80V56h4v24zM${x + 2} 80V56h4v24z`, '#2d3238') +
          y(`M${x - 7} 58c-1-14 1-22 7.500-22S9 44 8 58z`.replace('S9 44 8 58', `S${x + 9} 44 ${x + 8} 58`), f as string) +
          o(x + 1, 30, 5.5, '#d8a078') +
          y(`M${x - 5} 28c1-7 11-7 12 0z`, '#2d3238') +
          c(`M${x + 5} 43l10 2`, f as string, 4) +
          c(`M${x + 12} 50L${x + 34} ${4 + i * 4}`, '#3a2a1c', 1.5) +
          c(`M${x + 34} ${4 + i * 4}q5 30 4 70`, '#dfe8ea', 0.6)
        )
      })
      .join(''),
  en: 176,
  boy: 82,
  yer: [[176, 884, 0.86]],
}
const LALE: Oge = {
  c: [
    [10, 24, '#d6293a'],
    [26, 14, '#e9662c'],
    [42, 22, '#c2246b'],
    [58, 12, '#d6293a'],
    [74, 22, '#f0b429'],
  ]
    .map(([a, b, f]) => {
      const [x, v] = [a as number, b as number]
      return (
        c(`M${x} 56V${v + 12}`, '#4f8450', 2) +
        y(`M${x} 56c-7-6-8-16-7-22 5 6 7 14 7 22zM${x} 56c6-5 7-13 6-18-4 5-6 11-6 18z`, '#5f9a5a') +
        y(`M${x - 6} ${v}l3 4 3-7 3 7 3-4c2 9 0 15-6 15s-8-6-6-15z`, f as string)
      )
    })
    .join(''),
  en: 84,
  boy: 56,
  yer: [[1210, 890, 0.9]],
}
// ---- İzmir ----
const DEGIRMEN: Oge = {
  c:
    y('M16 80l5-44h22l5 44z', '#f4efe4') +
    y('M36 36h7l5 44H38z', '#d9d0bf') +
    y('M18 37q14-22 28 0z', '#8a5a3c') +
    y('M28 80V66a4 4 0 018 0v14z', '#3f6f8a') +
    y('M29 46h5v7h-5z', '#3f6f8a') +
    `<g class="kanat-d">${kez(8, (i) => `<g transform="rotate(${i * 45} 32 36)">${c('M32 36V8', '#6b4a33', 1.4)}${y('M32 10l8 4-8 12z', '#fffaf0')}</g>`)}</g>` +
    o(32, 36, 2.6, '#6b4a33'),
  en: 64,
  boy: 80,
  yer: [
    [424, 478, 0.82],
    [500, 488, 0.66],
    [560, 494, 0.52],
  ],
  hareket: 'h-degirmen',
}
const CELSUS: Oge = {
  c:
    y('M4 84h132v6H4zM0 90h140v6H0z', '#cdbd9f') +
    y('M12 42h116v42H12zM18 8h104v32H18z', '#b9a684') +
    y('M26 84V58h12v26zM64 84V52h12v32zM102 84V58h12v26z', '#5d4a38') +
    y('M30 36V20h9v16zM65 36V16h10v20zM101 36V20h9v16z', '#5d4a38') +
    [10, 20, 42, 52, 84, 94, 116, 126].map((a) => y(`M${a} 46h4v38h-4zM${a - 1} 44h6v3h-6z`, '#f1e7d2')).join('') +
    [18, 48, 58, 78, 88, 118].map((a) => y(`M${a} 12h3.500v26H${a}z`, '#f1e7d2')).join('') +
    y('M8 40h20v5H8zM40 40h18v5H40zM82 40h18v5H82zM112 40h20v5h-20z', '#e6d8bb') +
    y('M14 9l8-7h6l8 7zM104 9l8-7h6l8 7zM44 9q9-12 18 0zM78 9q9-12 18 0z', '#e6d8bb'),
  en: 140,
  boy: 96,
  yer: [[958, 522, 0.72]],
}
const ASANSOR: Oge = {
  c:
    y('M10 120V22h26v98z', '#a9583d') +
    y('M6 16h34v7H6z', '#8a4430') +
    y('M10 4h26v12H10z', '#c27a58') +
    y('M7 4l16-9 16 9z', '#8a4430') +
    y('M36 24h40v6H36z', '#8a4430') +
    c('M40 30l8 10M56 30l8 12', '#8a4430', 2) +
    `<g class="isikli">${[34, 52, 70, 88].map((a) => `<path d="M16 ${a + 10}v-7a3 3 0 016 0v7zM25 ${a + 10}v-7a3 3 0 016 0v7z"/>`).join('')}<path d="M14 7h18v6H14z"/></g>`,
  en: 76,
  boy: 120,
  yer: [[1352, 524, 0.95]],
  arka: true,
}
const FAYTON: Oge = {
  c:
    // at
    c('M20 56l-3 20M28 56l2 20M46 54l-3 22M52 54l4 21', '#5b3823', 3.6) +
    y('M14 40c4-8 16-7 26-6 8-1 16 1 17 8 0 8-5 14-14 14-12 1-22 2-27-3-3-4-4-8-2-13z', '#7a4b2e') +
    y('M12 46L4 24c-3 0-6 3-9 3-1-5 2-9 7-12l2-4 3 4c7 2 12 13 16 21z', '#7a4b2e') +
    c('M10 16c6 4 10 12 12 20', '#3a2216', 3) +
    c('M57 42q7 6 4 18', '#3a2216', 3) +
    o(1, 19, 1.2, '#1d120b') +
    c('M22 44L84 50', '#3a2f2c', 1.8) +
    // araba
    y('M84 44h54l-5 18H92z', '#b32634') +
    y('M92 50h40l-2 5H93z', '#f0cf7a') +
    y('M108 44c0-20 10-27 32-26l-2 26z', '#26343c') +
    c('M118 42q2-16 20-20M128 43q1-10 10-14', '#4b5f69', 1.4) +
    [
      [96, 9],
      [128, 12],
    ]
      .map(
        ([a, r]) =>
          `<circle cx="${a}" cy="${77 - r!}" r="${r}" fill="none" stroke="#3a2f2c" stroke-width="2.200"/>` +
          c(`M${a! - r!} ${77 - r!}h${r! * 2}M${a} ${77 - r! * 2}v${r! * 2}`, '#f0cf7a', 1),
      )
      .join(''),
  en: 142,
  boy: 78,
  yer: [[1196, 884, 0.9]],
}
const ZEYTIN: Oge = {
  c:
    y('M44 92c4-16-2-26-12-38l5-3c5 5 8 9 11 14 1-10 4-16 11-22l4 3c-9 12-10 26-4 46z', '#7c6a55') +
    [
      [24, 40, 20],
      [48, 24, 24],
      [74, 38, 20],
      [36, 52, 14],
      [64, 54, 14],
    ]
      .map(([a, b, r]) => o(a!, b!, r!, '#7f9268'))
      .join('') +
    [
      [20, 34, 11],
      [44, 16, 13],
      [70, 32, 10],
    ]
      .map(([a, b, r]) => o(a!, b!, r!, '#a3b389'))
      .join('') +
    [
      [30, 48],
      [52, 34],
      [66, 48],
      [40, 30],
      [78, 44],
      [18, 46],
    ]
      .map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="2.400" ry="3.400" fill="#3d3346"/>`)
      .join(''),
  en: 96,
  boy: 92,
  yer: [[1010, 884, 0.92]],
}
// ---- Şanlıurfa ----
const GOBEKLI: Oge = {
  c:
    y('M-14 92q150-34 300 0z', '#c29a66') +
    [
      [8, 34, 46],
      [64, 22, 58],
      [132, 8, 74],
      [204, 24, 56],
      [254, 38, 42],
    ]
      .map(
        ([x, b, h], i) =>
          y(`M${x} ${b}h40v13H${x! + 27}v${h! - 13}H${x! + 13}V${b! + 13}H${x}z`, i % 2 ? '#d9bb8c' : '#e6cca0') +
          y(`M${x! + 21} ${b! + 13}h6v${h! - 13}h-6z`, '#b3905f'),
      )
      .join('') +
    // Kabartmalar: tilki, turna, yılan
    y('M147 40l5-4 1-4 3 3c2 4 1 7-1 9l1 7-3-1-1-5-5 1-2 6h-2l1-8z', '#8a6540') +
    y('M142 46l-3 5 5-1z', '#8a6540') +
    c('M79 48q5-5 2 3t3 8M81 62v8', '#8a6540', 1.6) +
    c('M219 46q5 4 0 8t0 8 0 7', '#8a6540', 1.8) +
    y('M-14 92q150-20 300 0v4H-14z', '#a97f4e'),
  en: 300,
  boy: 96,
  yer: [[158, 524, 0.98]],
}
const HARRAN: Oge = {
  c:
    [
      [0, 38, 50],
      [30, 44, 62],
      [68, 38, 54],
      [100, 44, 64],
      [138, 36, 48],
    ]
      .map(
        ([x, w, h], i) =>
          y(
            `M${x} 70C${x! + w! * 0.12} ${70 - h! * 0.6} ${x! + w! * 0.3} ${70 - h!} ${x! + w! / 2} ${70 - h!}S${x! + w! * 0.88} ${70 - h! * 0.6} ${x! + w!} 70z`,
            i % 2 ? '#c98f5c' : '#b97d4c',
          ) +
          c(
            [0.3, 0.5, 0.7].map((k) => `M${x! + w! * (0.1 + k * 0.22)} ${70 - h! * k}h${w! * (0.8 - k * 0.44)}`).join(''),
            '#8f5a32',
            1,
            ' opacity=".6"',
          ) +
          o(x! + w! / 2, 70 - h! + 5, 1.6, '#4a2c18'),
      )
      .join('') +
    y('M0 58h174v14H0z', '#c98f5c') +
    [12, 46, 84, 118, 152].map((a) => y(`M${a} 72V64a4 4 0 018 0v8z`, '#4a2c18')).join(''),
  en: 174,
  boy: 72,
  yer: [[482, 524, 0.92]],
}
const ISOT: Oge = {
  c:
    y('M-10 80h140l6 8H-16z', '#c9a777') +
    y('M-16 88h152v5H-16z', '#9c7a50') +
    c('M4 82V8M116 82V8M4 12q56 14 112 0', '#6b4a33', 3) +
    kez(7, (i) => {
      const x = 16 + i * 14.6
      const u = 16 + Math.sin(((i + 0.5) / 7) * Math.PI) * 5
      return (
        c(`M${x} ${u}v${44 - (i % 2) * 8}`, '#8a7350', 1) +
        kez(5 - (i % 2), (j) =>
          y(
            `M${x} ${u + 4 + j * 9}c-7 1-8 6-7 11 4-1 7-5 7-11zM${x} ${u + 7 + j * 9}c7 1 8 6 6 10-4-1-6-5-6-10z`,
            j % 2 ? '#a81c1c' : '#cf2a22',
          ),
        )
      )
    }),
  en: 120,
  boy: 84,
  yer: [[186, 882, 0.9]],
  hareket: 'h-onde',
}
const MIRRA: Oge = {
  c:
    y('M-12 78h136l6 8H-18z', '#c9a777') +
    y('M-18 86h148v5H-18z', '#9c7a50') +
    `<ellipse cx="56" cy="76" rx="54" ry="8" fill="#b56a34"/><ellipse cx="56" cy="74" rx="48" ry="5.500" fill="#d98f52"/>` +
    y('M30 72c-8-12-4-24 2-30l-2-12h22l-2 12c6 6 10 18 2 30z', '#c47a3e') +
    y('M30 30h22l-3-5H33z', '#8f5327') +
    y('M38 25q3-10 6 0z', '#8f5327') +
    c('M32 36C22 34 14 28 8 20', '#c47a3e', 4.5) +
    c('M51 34q16 2 12 16t-12 12', '#8f5327', 3.4) +
    c('M29 52h24M31 46h20', '#f0c98c', 1.3) +
    [76, 92].map((a) => y(`M${a - 6} 64h12l-2 9h-8z`, '#fbf5ea') + `<ellipse cx="${a}" cy="64" rx="6" ry="2" fill="#3a1f12"/>`).join('') +
    c('M76 58q-3-5 0-9M92 58q-3-5 0-9', '#fff', 1.4, ' class="duman"'),
  en: 110,
  boy: 84,
  yer: [[1040, 884, 0.92]],
  hareket: 'h-onde',
}
const KELAYNAK: Oge = {
  c:
    y('M26 24c12-6 26-6 38-1l12 7-16-1c-12 5-26 4-34-5z', '#23262b') +
    c('M28 24C20 20 16 16 12 15', '#23262b', 4) +
    o(11, 14.5, 4, '#c9463c') +
    c('M8 15C2 16-1 20-2 25', '#c9463c', 2) +
    o(10, 13.5, 0.9, '#fff') +
    `<g class="kanat-k">${y('M34 23C36 6 50-4 66-6c-4 8-8 20-14 28z', '#2f343b')}${y('M44 22C48 10 56 2 66-6c-4 8-8 20-14 28z', '#4b3f58')}</g>`,
  en: 76,
  boy: 34,
  yer: [
    [720, 290, 0.9],
    [810, 262, 0.7],
  ],
  hareket: 'h-kelaynak',
}
// ---- Kapadokya ----
const AT: Oge = {
  c:
    `<g class="bacak">${c('M20 40L8 54l-5 8M26 42l-4 14-9 7', '#4a2d1c', 4)}</g><g class="bacak on">${c('M56 40l14 10 6 9M50 42l16 15 11 2', '#4a2d1c', 4)}</g>` +
    y(
      'M12 30c4-9 16-9 27-7 10-1 16-3 21-9L72 2l3 3c8 3 13 8 15 13-2 4-6 3-9 1l-7 1c-5 9-9 19-19 23-12 3-26 3-36 1-7-3-9-8-7-14z',
      '#8a5230',
    ) +
    c('M70 4C62 8 56 14 52 22', '#2f1a10', 5) +
    c('M13 30C4 26-4 30-12 38', '#2f1a10', 5) +
    o(81, 11, 1.2, '#1d120b'),
  en: 92,
  boy: 64,
  yer: [
    [250, 862, 0.72],
    [340, 872, 0.62],
    [172, 874, 0.56],
  ],
  hareket: 'h-at',
}
const TESTI_AGACI: Oge = {
  c:
    c(
      'M70 120C72 96 66 84 68 66M68 84C52 72 40 62 30 44M68 72C84 60 96 50 108 34M68 66C64 46 66 30 72 12M46 64C34 62 24 62 14 68M92 54c10 0 18 2 26 8M67 40C58 32 50 24 46 12M70 30c8-6 14-12 18-20',
      '#5d4030',
      4,
    ) +
    [
      [30, 50, '#b5562f'],
      [14, 74, '#c97b46'],
      [46, 18, '#a8472a'],
      [108, 40, '#b5562f'],
      [118, 68, '#c97b46'],
      [88, 16, '#a8472a'],
      [56, 82, '#c97b46'],
      [86, 68, '#b5562f'],
    ]
      .map(([a, b, f]) => {
        const [x, v] = [a as number, b as number]
        return (
          c(`M${x} ${v - 6}v6`, '#d8c8a8', 1) +
          y(`M${x - 3} ${v}h6v4c7 3 7 14 0 16h-6c-7-2-7-13 0-16z`, f as string) +
          c(`M${x - 5.5} ${v + 10}h11`, '#f3e0bd', 1.3)
        )
      })
      .join('') +
    [
      [72, 18],
      [38, 62],
      [102, 54],
      [22, 60],
    ]
      .map(
        ([a, b]) =>
          c(`M${a} ${b! - 5}v4`, '#d8c8a8', 1) + o(a!, b! + 2, 4, '#1f5fa8') + o(a!, b! + 2, 2.3, '#fff') + o(a!, b! + 2, 1.1, '#17202b'),
      )
      .join(''),
  en: 130,
  boy: 120,
  yer: [[1030, 882, 0.86]],
  hareket: 'h-onde',
}
const AVANOS: Oge = {
  c:
    y('M10 52c-8-12-4-24 6-28v-9h-4v-4h18v4h-4v9c10 4 14 16 6 28z', '#b5562f') +
    c('M6 36q15 6 30 0M8 43q13 5 26 0', '#f3e0bd', 1.6) +
    c('M28 16c9 0 11 8 6 14', '#b5562f', 3) +
    y('M50 52c-5-8-4-17 3-20h18c7 3 8 12 3 20z', '#d08a55') +
    y('M50 32h24v-4H50z', '#a8472a') +
    c('M49 41l5-4 5 4 5-4 5 4 5-4', '#7a2f1c', 1.5) +
    `<circle cx="98" cy="36" r="16" fill="#f5ecd9"/><circle cx="98" cy="36" r="16" fill="none" stroke="#1f5fa8" stroke-width="2.600"/>` +
    y('M98 25l3 8 8 3-8 3-3 8-3-8-8-3 8-3z', '#c4382c') +
    o(98, 36, 2.4, '#1f5fa8'),
  en: 116,
  boy: 54,
  yer: [[1190, 886, 0.95]],
  hareket: 'h-onde',
}
/** Kayaya oyulmuş kilise cephesi ve güvercinlikler, en büyük peri bacasının gövdesinde */
const KAYA_KILISE: Oge = {
  c:
    y('M4 58V34a3.500 3.500 0 017 0v24zM17 58V34a3.500 3.500 0 017 0v24z', '#3a2418') +
    y('M10 20a4 4 0 018 0v5h-8z', '#3a2418') +
    c('M3 29h22M14 58V30', '#e9c79a', 1.2) +
    kez(8, (i) => y(`M${3 + (i % 4) * 6} ${i < 4 ? -4 : 3}h3v4h-3z`, '#3a2418')),
  en: 28,
  boy: 58,
  yer: [
    [1050, 628, 0.86],
    [1168, 630, 0.72],
  ],
  arka: true,
}

export const KULTUR: Record<Tercih['duvar'], readonly Oge[]> = {
  dag: [KAYA_KILISE, AT, TESTI_AGACI, AVANOS],
  sehir: [KIZ_KULESI, BALIKCI, TRAMVAY, SIMITCI, LALE],
  ankara: [EVLER, GUNES_KURSU, TREN, KUGULU, KECI],
  deniz: [
    ASANSOR,
    CELSUS,
    DEGIRMEN,
    {
      ...FLAMINGO,
      yer: [
        [190, 876, 0.9],
        [236, 886, 1.05],
        [292, 872, -0.85],
      ],
    },
    ZEYTIN,
    FAYTON,
  ],
  kirsehir: [
    CACABEY,
    KUMBET,
    {
      ...FLAMINGO,
      yer: [
        [690, 516, 0.8],
        [724, 520, -0.9],
        [770, 514, 0.72],
        [806, 519, 0.84],
      ],
    },
    CEVIZ,
    ABDAL,
    SEPET,
    HALI,
  ],
  dalga: [GOBEKLI, HARRAN, KELAYNAK, ISOT, MIRRA],
}
/** İmzanın açıklaması: manzarada aranacaklar */
export const ARA_BUL: Record<Tercih['duvar'], string> = {
  dag: t('Yılkı atları, testi ağacı, Avanos çömlekleri, kaya kiliseleri'),
  sehir: t('Kız Kulesi, nostaljik tramvay, simitçi, balıkçılar, laleler'),
  ankara: t('Anıtkabir, Kale, Güneş Kursu, Kuğulu Park, tiftik keçileri'),
  deniz: t('Saat Kulesi, Celsus, Asansör, değirmenler, fayton, flamingolar'),
  kirsehir: t('Cacabey, ceviz ağacı, saz çalan abdal, Seyfe Gölü, Kırşehir halısı'),
  dalga: t('Balıklıgöl, Göbeklitepe, Harran evleri, kelaynaklar, isot, mırra'),
}
