import { bosKayit, type Kayit } from './kayit'
import { SORULAR } from './sorular'
import { metindenHtml } from './temizle'

/** Eski uygulamanın (Interview OS) yedek biçimi, yalnızca taşıdığımız alanlar */
export interface EskiYedek {
  progress?: { questionId: string; status?: string; completedAt?: string | null; updatedAt?: string }[]
  notes?: { questionId: string; body: string; updatedAt?: string }[]
}
const an = (s: string | null | undefined) => {
  const t = s ? Date.parse(s) : NaN
  return Number.isFinite(t) ? t : null
}

/** Eski ilerlemeyi yeni kayda çevirir: biten soru mühür olur, not taşınır. Aynı veri hep aynı sonucu verir. */
export function eskidenCevir(y: EskiYedek): Kayit {
  const k = bosKayit()
  const yeni = new Map(SORULAR.flatMap((q) => q.eski.map((e) => [e, q.id] as const)))
  for (const p of y.progress ?? []) {
    const q = yeni.get(p.questionId)
    const t = an(p.completedAt) ?? (p.status === 'mastered' ? an(p.updatedAt) : null)
    if (q && t) k.muhurler[`${q}@${t}`] = { q, t }
  }
  for (const n of y.notes ?? []) {
    const q = yeni.get(n.questionId)
    if (!q || typeof n.body !== 'string' || !n.body.trim()) continue
    const onceki = k.notlar[q]
    const h = metindenHtml(n.body.trim())
    k.notlar[q] = { h: onceki ? `${onceki.h}<br><br>${h}` : h, z: Math.max(an(n.updatedAt) ?? 1, onceki?.z ?? 0) }
  }
  return k
}

/** Eski veritabanı bu tarayıcıda varsa okur. Hiçbir şeyi değiştirmez ve silmez. */
export async function eskiVeriOku(): Promise<EskiYedek | null> {
  if (typeof indexedDB === 'undefined' || !indexedDB.databases) return null
  const { openDB } = await import('idb')
  try {
    if (!(await indexedDB.databases()).some((d) => d.name === 'interview-os')) return null
    const db = await openDB('interview-os')
    try {
      const oku = async (ad: string) => (db.objectStoreNames.contains(ad) ? await db.getAll(ad) : [])
      return { progress: await oku('progress'), notes: await oku('notes') }
    } finally {
      db.close()
    }
  } catch {
    return null
  }
}
