import { t } from '@/alan/dil'
import { KONU, KONULAR, SORULAR, type Onem, type Soru, type Zorluk } from './sorular'

/** 0 kapalı, 1 az, 2 normal, 3 çok */
export type Seviye = 0 | 1 | 2 | 3
export const SEVIYE_AD = [t('Kapalı'), t('Az'), t('Normal'), t('Çok')] as const
const KAT = [0, 0.6, 1.2, 2] as const

export type YolId = 'ffs' | 'fs' | 'fe' | 'be' | 'sp'
export interface Durak {
  konu: string
  ids: string[]
  devam?: boolean
}
interface HazirYol {
  ad: string
  /** konu -> normal ağırlıktaki adım sayısı, sıra önem sırasıdır */
  konular: Record<string, number>
  one: string[]
}

export const YOLLAR: Record<YolId, HazirYol> = {
  ffs: {
    ad: t('Full stack, FE ağırlıklı'),
    one: ['react', 'nextjs'],
    konular: {
      javascript: 5,
      react: 9,
      algoritma: 6,
      veritabani: 6,
      nextjs: 7,
      'yapay-zeka': 6,
      backend: 6,
      tarayici: 5,
      guvenlik: 5,
      'sistem-tasarimi': 6,
      vue: 4,
      test: 4,
      davranis: 5,
    },
  },
  fs: {
    ad: t('Full stack'),
    one: ['backend', 'veritabani'],
    konular: {
      javascript: 5,
      backend: 7,
      react: 6,
      veritabani: 7,
      algoritma: 6,
      'yapay-zeka': 6,
      'sistem-tasarimi': 6,
      guvenlik: 5,
      nextjs: 4,
      devops: 5,
      test: 4,
      davranis: 5,
    },
  },
  fe: {
    ad: t('Frontend'),
    one: ['react', 'javascript'],
    konular: {
      javascript: 7,
      react: 10,
      tarayici: 7,
      algoritma: 5,
      typescript: 6,
      nextjs: 7,
      'yapay-zeka': 5,
      vue: 5,
      frontend: 7,
      test: 5,
      davranis: 5,
    },
  },
  be: {
    ad: t('Backend'),
    one: ['backend', 'veritabani'],
    konular: {
      backend: 9,
      veritabani: 9,
      algoritma: 8,
      ag: 6,
      'yapay-zeka': 6,
      'sistem-tasarimi': 8,
      eszamanlilik: 5,
      guvenlik: 5,
      devops: 6,
      test: 4,
      davranis: 5,
    },
  },
  sp: {
    ad: t('Spring'),
    one: ['spring', 'java'],
    konular: {
      java: 9,
      spring: 10,
      veritabani: 8,
      algoritma: 7,
      eszamanlilik: 7,
      'tasarim-kaliplari': 5,
      'yapay-zeka': 5,
      backend: 6,
      'sistem-tasarimi': 7,
      devops: 5,
      davranis: 5,
    },
  },
}
export const YOL_IDLER = Object.keys(YOLLAR) as YolId[]
/** Hangi yol seçilirse seçilsin kapatılamayan konular */
export const KILITLI = ['algoritma', 'yapay-zeka']

export type Seviyeler = Record<string, Seviye>

export function hazirSeviyeler(y: YolId): Seviyeler {
  const { konular, one } = YOLLAR[y]
  return Object.fromEntries(KONULAR.map((k) => [k, one.includes(k) ? 3 : k in konular ? 2 : 0]))
}

const ONEM_SIRA: Record<Onem, number> = { sart: 0, iyi: 1, ek: 2 }
const ZORLUK_SIRA: Zorluk[] = ['kolay', 'orta', 'zor']

/** Önem sırasını korur, aynı önemdekileri kolay-orta-zor diye karıştırır. */
function karistir(sorular: Soru[]): string[] {
  const sonuc: string[] = []
  for (const onem of ['sart', 'iyi', 'ek'] as const) {
    const gruplar = ZORLUK_SIRA.map((z) => sorular.filter((q) => q.onem === onem && q.zorluk === z))
    while (gruplar.some((g) => g.length))
      for (const g of gruplar) {
        const q = g.shift()
        if (q) sonuc.push(q.id)
      }
  }
  return sonuc
}

/**
 * Yolun duraklarını kurar. Saf fonksiyondur, yalnızca yol ilk seçildiğinde ve "Kaydet" denince çağrılır.
 * Bitmiş sorular önce seçilir ki ağırlık değişince ilerleme kaybolmasın.
 */
export function yolKur(y: YolId, sev: Seviyeler, bitti: ReadonlySet<string> = new Set()): Durak[] {
  const { konular } = YOLLAR[y]
  const seviye = (k: string) => Math.max(sev[k] ?? 0, KILITLI.includes(k) ? 1 : 0) as Seviye
  const sira = [...new Set([...Object.keys(konular), ...KONULAR])].filter((k) => seviye(k) > 0)
  sira.sort((a, b) => Number(seviye(b) === 3) - Number(seviye(a) === 3))
  const ilk: Durak[] = []
  const son: Durak[] = []
  for (const konu of sira) {
    const adet = Math.max(2, Math.round((konular[konu] ?? 4) * KAT[seviye(konu)]))
    const secilen = SORULAR.filter((q) => q.konu === konu)
      .sort((a, b) => Number(bitti.has(b.id)) - Number(bitti.has(a.id)) || ONEM_SIRA[a.onem] - ONEM_SIRA[b.onem])
      .slice(0, adet)
    const ids = karistir(secilen)
    if (!ids.length) continue
    // Uzun konu ikiye bölünür: önemli yarısı önce, devamı ikinci turda
    const kes = ids.length > 5 ? Math.ceil(ids.length * 0.6) : ids.length
    ilk.push({ konu, ids: ids.slice(0, kes) })
    if (kes < ids.length) son.push({ konu, ids: ids.slice(kes), devam: true })
  }
  return [...ilk, ...son]
}

/** Kendi listesiyle çalışanın tek durağı */
export const LISTE = 'liste'
export const durakAdi = (d: Durak) => (d.konu === LISTE ? t('Listem') : (KONU[d.konu] ?? d.konu)) + (d.devam ? t(', devamı') : '')
