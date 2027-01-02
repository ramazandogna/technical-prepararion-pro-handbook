import type { Tercih } from './kayit'
import { t } from './dil'

/** Arka planların şehirleri. Çizimler 1440x900 birimdir; simgeler sağ yarıda, kartların üstünde kalır ki telefonda da görünsün. */
type DuvarId = Tercih['duvar']
/** Köşedeki imza: şehrin kendi adı */
export const IMZA: Record<DuvarId, string> = {
  dag: t('Kapadokya'),
  sehir: t('İstanbul'),
  deniz: t('İzmir'),
  dalga: t('Şanlıurfa'),
  ankara: t('Ankara'),
  kirsehir: t('Kırşehir'),
}

/** Peri bacaları: [x, taban, yarı genişlik, boy] */
type Peri = readonly [number, number, number, number]
export const PERI_ARKA: readonly Peri[] = [
  [52, 648, 20, 84],
  [104, 652, 26, 118],
  [330, 648, 20, 78],
  [898, 640, 24, 104],
  [950, 644, 30, 158],
  [1004, 646, 22, 112],
  [1062, 650, 36, 212],
  [1122, 648, 25, 138],
  [1178, 648, 33, 184],
  [1236, 644, 22, 116],
  [1288, 640, 30, 168],
]
export const PERI_ON: readonly Peri[] = [
  [30, 806, 30, 142],
  [88, 812, 22, 92],
  [1322, 812, 22, 96],
  [1368, 812, 36, 196],
  [1422, 814, 28, 132],
]
/** Tabanı geniş, beli kalın koni. Her biri biraz farklı yana yatar. */
const yat = ([x, , w]: Peri) => (((x * 7) % 5) - 2) * w * 0.07
export const periGovde = (p: Peri) => {
  const [x, y, w, h] = p
  const k = yat(p)
  return `M${x - w * 1.3} ${y}C${x - w * 0.98} ${y - h * 0.34} ${x - w * 0.86 + k} ${y - h * 0.62} ${x - w * 0.4 + k} ${y - h}H${x + w * 0.4 + k}C${x + w * 0.74 + k} ${y - h * 0.66} ${x + w * 1.02} ${y - h * 0.3} ${x + w * 1.36} ${y}z`
}
/** Üstte duran koyu kaya: basık ve biraz eğri */
export const periSapka = (p: Peri) => {
  const [x, y, w, h] = p
  const k = yat(p)
  const s = y - h
  return `M${x - w * 0.62 + k} ${s + 1}C${x - w * 0.6 + k} ${s - w * 0.34} ${x - w * 0.24 + k * 2} ${s - w * 0.66} ${x + w * 0.1 + k * 2} ${s - w * 0.62}C${x + w * 0.4 + k * 2} ${s - w * 0.58} ${x + w * 0.62 + k} ${s - w * 0.24} ${x + w * 0.6 + k} ${s + 2}C${x + w * 0.3 + k} ${s + w * 0.2} ${x - w * 0.36 + k} ${s + w * 0.2} ${x - w * 0.62 + k} ${s + 1}z`
}
/** Gövdedeki katman çizgileri */
export const periKat = (p: Peri) => {
  const [x, y, w, h] = p
  const k = yat(p)
  return [0.82, 0.62, 0.44]
    .map((o, i) => `M${x - w * (1.02 - o * 0.62) + k * o} ${y - h * o}q${w * 0.4} ${4 + i} ${w * (1.3 - o * 0.7)} ${i - 1}`)
    .join('')
}
/** Kayaya oyulmuş pencereler: yalnızca büyüklerde */
export const periOda = ([x, y, w, h]: Peri) =>
  h < 130
    ? ''
    : [
        [-0.16, 0.52],
        [0.3, 0.3],
      ]
        .map(([dx, dy]) => `M${x + w * dx! - 3.5} ${y - h * dy!}v-7a3.5 3.5 0 017 0v7z`)
        .join('')

/** Balon: [x, y, genişlik, renk]. 54x78 çizim. */
export const BALONLAR = [
  [1210, 236, 66, 0],
  [930, 330, 46, 1],
  [1010, 196, 34, 2],
  [1330, 352, 50, 3],
  [1124, 372, 28, 1],
  [700, 268, 38, 3],
  [806, 428, 24, 0],
  [1385, 190, 30, 2],
  [1254, 432, 30, 1],
  [984, 452, 24, 2],
  [1090, 410, 22, 3],
] as const
export const BALON = `<path class="ba-1" d="M27 2C12 2 3 13 3 27c0 13 12 22 18 29h12c6-7 18-16 18-29C51 13 42 2 27 2z"/><path class="ba-2" d="M27 2c-6 6-9 15-9 26 0 11 2 20 4 28h10c2-8 4-17 4-28 0-11-3-20-9-26z"/><path class="ba-ip" d="M21 56l2 9M33 56l-2 9"/><ellipse class="ba-alev" cx="27" cy="57" rx="5" ry="7"/><rect class="ba-sepet" x="21" y="65" width="12" height="9" rx="2"/>`

/** Şehrin binaları: [x, genişlik, boy]. Köprünün ve caminin önünde alçalırlar. */
type Bina = readonly [number, number, number]
const binalar = (taban: number, l: [number, number][], en: (i: number) => number) =>
  l.map(([x, h], i) => ({ taban, b: [x, en(i), h] as Bina }))
const ARKA_B = binalar(
  760,
  [
    [0, 250],
    [70, 200],
    [140, 306],
    [212, 180],
    [286, 330],
    [350, 232],
    [418, 284],
    [486, 150],
    [556, 92],
    [640, 112],
    [720, 84],
    [784, 120],
    [856, 92],
    [990, 84],
    [1070, 96],
    [1196, 98],
    [1262, 196],
    [1326, 292],
    [1392, 226],
  ],
  (i) => 52 + ((i * 29) % 34),
)
const ON_B = binalar(
  800,
  [
    [0, 136],
    [96, 188],
    [180, 110],
    [284, 172],
    [372, 214],
    [470, 126],
    [560, 100],
    [668, 148],
    [752, 112],
    [850, 138],
    [930, 104],
    [1024, 132],
    [1120, 108],
    [1204, 150],
    [1300, 186],
    [1380, 128],
  ],
  (i) => 74 + ((i * 17) % 22),
)
export const ARKA = ARKA_B.map((x) => x.b)
export const ON = ON_B.map((x) => x.b)
/** Binaların bütün pencere yerleri, arkadakiler önce */
export const PENCERELER = [...ARKA_B, ...ON_B].flatMap(({ taban, b: [x, w, h] }, b) => {
  const sutun = Math.floor((w - 14) / 14)
  return Array.from({ length: sutun * Math.floor((h - 18) / 19) }, (_, i) => ({
    x: x + 10 + (i % sutun) * 14,
    y: taban - h + 14 + Math.floor(i / sutun) * 19,
    i,
    b,
  }))
})

const minare = (x: number, ust: number) =>
  `M${x - 3} 200V${ust + 26}h-2.500v-4h2.500V${ust + 6}L${x} ${ust - 12}L${x + 3} ${ust + 6}v16h2.500v4h-2.500V200zM${x - 5.5} ${ust + 74}h11v4h-11z`
/** Tarihî yarımadadaki cami, 260x200 */
export const CAMI = `<path d="${minare(10, 30)}${minare(58, 12)}${minare(202, 12)}${minare(250, 30)}"/><path d="M128.800 40h2.400v12h-2.400zM88 94a42 42 0 0184 0zM92 94h76v12H92zM58 124a29 29 0 0158 0zM144 124a29 29 0 0158 0zM48 124h164v76H48zM28 158a13 13 0 0126 0zM206 158a13 13 0 0126 0zM20 158h220v42H20z"/>`
export const CAMI_ISIK = `<path d="${Array.from({ length: 7 }, (_, i) => `M${98 + i * 10} 104v-4a2 2 0 014 0v4z`).join('')}${Array.from({ length: 9 }, (_, i) => `M${62 + i * 16} 148v-9a3 3 0 016 0v9z`).join('')}${Array.from({ length: 11 }, (_, i) => `M${34 + i * 18} 186v-10a3.500 3.500 0 017 0v10z`).join('')}"/>`
/** Minareler arasındaki ışık dizisi (mahya), cami çiziminin içinde */
export const MAHYA = Array.from({ length: 15 }, (_, i) => [64 + i * 9.4, 26 + Math.sin((i / 14) * Math.PI) * 11] as const)
/** Galata Kulesi, 64x220 */
export const GALATA = `<path d="M32 0l1.500 16L50 62H14L30.500 16zM17 62h30v18H17zM10 80h44v7H10zM13 87h38v133H13zM10 128h44v4H10zM10 172h44v4H10z"/>`
export const GALATA_ISIK = `<path d="${[0, 1, 2, 3].map((i) => `M${20 + i * 7} 76v-7a1.800 1.800 0 013.600 0v7z`).join('')}${[0, 1, 2].flatMap((i) => [112, 154, 200].map((y) => `M${20 + i * 10} ${y}v-8a2 2 0 014 0v8z`)).join('')}"/>`
/** Boğaz köprüsü: ayaklar 610 ve 850, yol 560 */
const sarkma = (x: number) => 436 + 106 * (1 - ((x - 730) / 120) ** 2)
export const KOPRU = {
  ayak: 'M605 430h10v230h-10zM845 430h10v230h-10z',
  yol: 'M500 557H960v6H500z',
  kablo: `M500 556L610 436Q730 648 850 436L960 556`,
  ip: Array.from({ length: 13 }, (_, i) => 622 + i * 18)
    .map((x) => `M${x} ${sarkma(x).toFixed(0)}V557`)
    .join(''),
  isik: [
    ...Array.from({ length: 15 }, (_, i) => 614 + i * 16.5).map((x) => [x, sarkma(x)] as const),
    ...[1, 2, 3, 4].flatMap(
      (i) =>
        [
          [610 - i * 24, 436 + i * 26],
          [850 + i * 24, 436 + i * 26],
        ] as const,
    ),
  ],
}
/** Şehir hatları vapuru, 132x40 */
export const VAPUR = `<path class="va-duman" d="M62 2c-6-6 2-9-4-14"/><path class="va-baca" d="M58 2h11v10H58z"/><path class="va-serit" d="M58 4h11v3H58z"/><path class="va-ust" d="M30 12h66l4 7H24zM14 19h100v9H10z"/><path class="va-govde" d="M2 27h128c-3 8-8 13-14 13H16C9 40 4 34 2 27z"/><g class="va-cam">${Array.from({ length: 9 }, (_, i) => `<rect x="${20 + i * 10}" y="21" width="6" height="4" rx="1"/>`).join('')}${Array.from({ length: 6 }, (_, i) => `<rect x="${36 + i * 9}" y="14" width="5" height="3.500" rx="1"/>`).join('')}</g>`

/** İzmir Saat Kulesi, 80x200. Kadranı (40,70) noktasında, gerçek saati gösterir. */
export const SAAT_KULESI = `<path d="M39 0h2v10h-2zM28 30c0-9 8-12 12-21 4 9 12 12 12 21zM26 30h28v4H26zM29 34h3v14h-3zM38.500 34h3v14h-3zM48 34h3v14h-3zM25 48h30v5H25zM27 53h26v34H27zM21 87h38v5H21zM24 92h32v46H24zM8 138h64v6H8zM12 144h56v46H12zM4 190h72v10H4z"/><path d="M10 126a7 7 0 0114 0v12H10zM56 126a7 7 0 0114 0v12H56z"/>`
export const SAAT_OYUK = `<path d="M33 132v-22a7 7 0 0114 0v22zM34 190v-22a6 6 0 0112 0v22zM17 190v-18a5 5 0 0110 0v18zM53 190v-18a5 5 0 0110 0v18z"/>`
/** Palmiye, 60x100 */
export const PALMIYE = `<path class="pa-govde" d="M28 100c2-26 1-44-1-62h5c3 20 4 38 3 62z"/><g class="pa-yaprak"><path d="M30 38C22 22 8 20 0 28c12-3 22 2 30 12zM30 38C38 22 52 20 60 28c-12-3-22 2-30 12zM30 38C18 30 6 36 3 50c8-10 18-12 27-10zM30 38c12-8 24-2 27 12-8-10-18-12-27-10zM30 39c-3-16-1-28 6-36 1 14-1 26-4 36z"/></g>`

/** Balıklıgöl'ün kemerli yapısı, 580x160 */
const KEMER = Array.from({ length: 13 }, (_, i) => 22 + i * 43)
export const KEMERLI = `<path d="M0 74h580v90H0zM-6 68h592v8H-6zM190 68a30 30 0 0160 0zM262 68a42 42 0 0184 0zM358 68a30 30 0 0160 0zM302.800 14h2.400v12h-2.400z"/><path d="M118 68V16h-4v-5h4V-8l7-20 7 20v19h4v5h-4v52zM476 68V16h-4v-5h4V-8l7-20 7 20v19h4v5h-4v52z"/>`
export const KEMER_ISIK = `<path d="${KEMER.map((x) => `M${x} 150v-34c0-10 7-14 11.500-20 4.500 6 11.500 10 11.500 20v34z`).join('')}"/>`

/** Anıtkabir'in mozolesi, 300x190: sekiz sütun, üstte geri çekilen blok, geniş merdiven */
const SUTUN = Array.from({ length: 8 }, (_, i) => 23 + i * 34.6)
export const ANIT = {
  ust: 'M64 12h172v20H64zM58 8h184v5H58zM8 30h284v6H8zM14 36h272v14H14z',
  arka: 'M22 50h256v80H22z',
  kapi: 'M138 74h24v56h-24z',
  isik: SUTUN.slice(0, 7)
    .map((x) => `M${x + 15} 52h16.600v78h-16.600z`)
    .join(''),
  sutun: SUTUN.map((x) => `M${x} 50h11.800v80H${x}z`).join(''),
  taban: 'M6 130h288v7H6zM0 137h72v43H0zM228 137h72v43h-72z',
  merdiven: 'M72 137h156l18 43H54z',
  basamak: Array.from({ length: 7 }, (_, i) => `M${70 - i * 2.5} ${143 + i * 5.4}h${160 + i * 5}`).join(''),
}
/** Tören meydanının kuleleri ve revakları: [x, çatı genişliği]. Piramit çatılı, tepesinde mızrak ucu. */
export const KULE = ([-196, 322, 436] as const)
  .map((x) => `M${x} 180v-42h40v42zM${x - 4} 138l24-20 24 20zM${x + 19} 120v-13h2v13z`)
  .join('')
export const REVAK = `M-156 142h62v7h-62zM362 142h74v7h-74z${[-150, -134, -118, -102, 368, 384, 400, 416].map((x) => `M${x} 149h5v31h-5z`).join('')}`
/** Aslanlı Yol'un yatan aslanı, 34x22, kaidesiyle */
export const ASLAN = `<path d="M0 16h34v6H0zM2 16v-3l5-1c-3-2-4-5-3-7 1-3 4-5 7-4 3 0 5 2 6 4 5 0 10 1 12 4 2 2 2 5 2 7z"/>`
/** Türk bayrağı, ölçüsü 2:3: 51x34. Hilal ve yıldız resmî oranlarda durur. */
const yildiz = (cx: number, cy: number, r: number) =>
  `M${Array.from({ length: 5 }, (_, i) => {
    const a = Math.PI + (i * 4 * Math.PI) / 5
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`
  }).join('L')}z`
export const BAYRAK = `<path class="by-al" d="M0 0h51v34H0z"/><circle class="by-ak" cx="17" cy="17" r="8.500"/><circle class="by-al" cx="19.125" cy="17" r="6.800"/><path class="by-ak" d="${yildiz(27.9, 17, 4.25)}"/>`
/** Uzakta Ankara Kalesi, 300x120, ve Atakule, 40x200 */
export const KALE = `M0 120V74h8v-8h8v8h8v-8h8v8h10V48h7v-8h8v8h8v-8h8v8h7v20h22v-8h8v8h8v-8h8v8h10V34h8v-9h9v9h9v-9h9v9h8v34h20v-8h8v8h8v-8h8v8h12V52h7v-8h8v8h8v-8h8v8h7v68z`
export const ATAKULE = `M17 200l2-150h4l2 150zM6 44h30l-5 12H11zM4 34h34v10H4zM9 26h24v8H9zM20 0h2v26h-2z`
/** Uzak mahallelerin ışıkları: [x, y] */
export const MAHALLE = Array.from(
  { length: 30 },
  (_, i) => [30 + ((i * 197) % 800), 500 + ((i * 43) % 20) + Math.abs(380 - ((i * 197) % 800)) * 0.11] as const,
)

/** Bağlama. Başlangıcı teknenin dibi, sapı yukarı uzanır. */
const perde = [0.06, 0.11, 0.16, 0.2, 0.25, 0.3, 0.33, 0.37, 0.41, 0.44, 0.5, 0.53, 0.56, 0.6, 0.64]
export const SAZ = `<path class="sz-govde" d="M0 4C-36 4-60-24-58-64-56-108-20-138-8-184H8C20-138 56-108 58-64 60-24 36 4 0 4z"/><path class="sz-dilim" d="M-58-58C-48-20-28-2 0 4M58-58C48-20 28-2 0 4"/><path class="sz-yuz" d="M0-5C-30-5-50-28-49-64-47-102-16-132-5-176H5C16-132 47-102 49-64 50-28 30-5 0-5z"/><path class="sz-damar" d="M-30-30C-34-64-14-104-4-150M30-30C34-64 14-104 4-150M-16-16C-20-60-8-96-2-130M16-16C20-60 8-96 2-130"/><path class="sz-sap" d="M-7-388H7V-172H-7z"/><path class="sz-perde" d="${perde.map((o) => `M-7.500 ${(-388 + o * 340).toFixed(1)}h15`).join('')}"/><path class="sz-burgu" d="${[-400, -412, -424, -436].map((y) => `M-20 ${y}h40`).join('')}"/><path class="sz-bas" d="M-7-388l-2-54q9-11 18 0l-2 54z"/><path class="sz-esik" d="M-17-47h34l-3-5h-28zM-7.500-390h15v3.500h-15zM-6 0h12v6H-6z"/>`
/** Kavaklar: [x, taban, boy] */
export const KAVAK = (
  [
    [1352, 610, 128],
    [1376, 614, 156],
    [1402, 616, 112],
  ] as const
)
  .map(
    ([x, y, h]) =>
      `M${x - 1.5} ${y}v-${h * 0.3}C${x - h * 0.13} ${y - h * 0.4} ${x - h * 0.08} ${y - h * 0.8} ${x} ${y - h}C${x + h * 0.08} ${y - h * 0.8} ${x + h * 0.13} ${y - h * 0.4} ${x + 1.5} ${y - h * 0.3}V${y}z`,
  )
  .join('')
/** Buğday öbeği, 40x90 */
const basak = (x: number, e: number, h: number) =>
  `<path class="bs-sap" d="M20 90Q${20 + (x - 20) * 0.3} ${90 - h * 0.5} ${x} ${90 - h}"/>${[0, 1, 2, 3].map((i) => `<ellipse class="bs-tane" cx="${x - e * 1.5}" cy="${90 - h + i * 5}" rx="2" ry="4" transform="rotate(${-24} ${x} ${90 - h + i * 5})"/><ellipse class="bs-tane" cx="${x + e * 1.5}" cy="${90 - h + i * 5}" rx="2" ry="4" transform="rotate(${24} ${x} ${90 - h + i * 5})"/>`).join('')}`
export const BASAK = basak(8, 1, 62) + basak(20, 1, 84) + basak(33, 1, 70)
/** [x, taban, genişlik] */
export const BASAKLAR = Array.from(
  { length: 15 },
  (_, i) => [20 + i * 96 + ((i * 37) % 40), 872 + ((i * 13) % 26), 40 + ((i * 29) % 26)] as const,
).filter(([x]) => (x < 180 || x > 330) && (x < 1040 || x > 1200)) // sepetin ve halının önü açık kalır
