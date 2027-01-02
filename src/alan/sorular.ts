import { DIL, t } from '@/alan/dil'
import ham from '@/uretilen/dizin.json'
import { ORNEK, ORNEK_ICERIK, ORNEK_SORU } from './ornek'

export type Zorluk = 'kolay' | 'orta' | 'zor'
export type Onem = 'sart' | 'iyi' | 'ek'
export interface Soru {
  id: string
  baslik: string
  konu: string
  zorluk: Zorluk
  onem: Onem
  dakika: number
  etiket: string
  eski: string[]
}
export interface Icerik {
  en: string
  soru: string
  ipuclari: string[]
  kisa: string
  cevap: string
}

// İngilizce başlıklar yalnızca arayüz İngilizceyken iner. Türkçe başlık etikette kalır, arayınca yine bulunur.
const EN_BASLIK: Record<string, string> = DIL === 'en' ? (await import('../../content/basliklar-en.json')).default : {}
export const SORULAR = (ham as Soru[]).map((q) => {
  const baslik = EN_BASLIK[q.id]
  return baslik ? { ...q, baslik, etiket: `${q.etiket} ${q.baslik}` } : q
})
const harita = new Map([...SORULAR, ORNEK_SORU].map((q) => [q.id, q]))
export const soru = (id: string | null | undefined) => (id ? harita.get(id) : undefined)

export const KONU: Record<string, string> = {
  react: t('React'),
  nextjs: t('Next.js'),
  vue: t('Vue'),
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  algoritma: t('Algoritma'),
  tarayici: t('Tarayıcı'),
  frontend: t('Frontend'),
  test: t('Test'),
  guvenlik: t('Güvenlik'),
  java: t('Java'),
  spring: t('Spring'),
  eszamanlilik: t('Eşzamanlılık'),
  'tasarim-kaliplari': t('Tasarım kalıpları'),
  'isletim-sistemi': t('İşletim sistemi'),
  'bilgisayar-mimarisi': t('Bilgisayar mimarisi'),
  derleyiciler: t('Derleyiciler'),
  backend: t('Backend'),
  veritabani: t('Veritabanı'),
  ag: t('Ağ'),
  'sistem-tasarimi': t('Sistem tasarımı'),
  devops: 'DevOps',
  'yapay-zeka': t('Yapay zekâ'),
  davranis: t('Davranış'),
  'mulakat-sureci': t('Mülakat süreci'),
  japonya: t('Japonya'),
}
/** Konu sayfasının başlığı: sekmede, arama sonucunda ve hazır sayfada aynıdır */
export const konuBasligi = (k: string) => (k === 'mulakat-sureci' ? t('Mülakat süreci soruları') : t('{0} mülakat soruları', KONU[k]))
export const KONULAR = Object.keys(KONU).filter((k) => SORULAR.some((q) => q.konu === k))
export const ZORLUK: Record<Zorluk, string> = { kolay: t('Kolay'), orta: t('Orta'), zor: t('Zor') }
/** Mülakatta ne kadar sorulur */
export const ONEM: Record<Onem, string> = { sart: t('Sık sorulur'), iyi: '', ek: t('Ek bilgi') }
export const PUAN: Record<Zorluk, number> = { kolay: 2, orta: 3, zor: 5 }

const inen = new Map<string, Promise<Icerik>>()
/** Sorunun dosyasını indirir, aynı oturumda bir kez. Hata olursa sonraki deneme yeniden indirir. */
export function icerikAl(id: string): Promise<Icerik> {
  if (id === ORNEK) return Promise.resolve(ORNEK_ICERIK)
  const var_ = inen.get(id)
  if (var_) return var_
  const taban = import.meta.env.BASE_URL
  const p = fetch(`${taban}veri/${encodeURIComponent(id)}.json`)
    .then(async (r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      const metin = await r.text()
      return JSON.parse(metin.replaceAll('src=\\"img/', `src=\\"${taban}img/`)) as Icerik
    })
    .catch((e: unknown) => {
      inen.delete(id)
      throw e
    })
  inen.set(id, p)
  return p
}
