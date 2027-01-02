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

export const SORULAR = ham as Soru[]
const harita = new Map([...SORULAR, ORNEK_SORU].map((q) => [q.id, q]))
export const soru = (id: string | null | undefined) => (id ? harita.get(id) : undefined)

export const KONU: Record<string, string> = {
  react: 'React',
  nextjs: 'Next.js',
  vue: 'Vue',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  algoritma: 'Algoritma',
  tarayici: 'Tarayıcı',
  frontend: 'Frontend',
  test: 'Test',
  guvenlik: 'Güvenlik',
  java: 'Java',
  spring: 'Spring',
  eszamanlilik: 'Eşzamanlılık',
  'tasarim-kaliplari': 'Tasarım kalıpları',
  'isletim-sistemi': 'İşletim sistemi',
  'bilgisayar-mimarisi': 'Bilgisayar mimarisi',
  derleyiciler: 'Derleyiciler',
  backend: 'Backend',
  veritabani: 'Veritabanı',
  ag: 'Ağ',
  'sistem-tasarimi': 'Sistem tasarımı',
  devops: 'DevOps',
  'yapay-zeka': 'Yapay zekâ',
  davranis: 'Davranış',
  'mulakat-sureci': 'Mülakat süreci',
  japonya: 'Japonya',
}
export const KONULAR = Object.keys(KONU).filter((k) => SORULAR.some((q) => q.konu === k))
export const ZORLUK: Record<Zorluk, string> = { kolay: 'Kolay', orta: 'Orta', zor: 'Zor' }
/** Mülakatta ne kadar sorulur */
export const ONEM: Record<Onem, string> = { sart: 'Sık sorulur', iyi: '', ek: 'Ek bilgi' }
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
