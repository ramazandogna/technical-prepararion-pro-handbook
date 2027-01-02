import { reactive } from 'vue'
import { DIL, t } from '@/alan/dil'

/** Haberler. Rust toplayıcısı üç saatte bir GitHub'daki "haber" dalına yazar, uygulama oradan okur ve son listeyi saklar. */
export type HaberKonu = 'ai' | 'dil' | 'cerceve' | 'arac'
export const HABER_KONU: Record<HaberKonu, string> = {
  ai: t('Yapay zekâ'),
  cerceve: t('Framework'),
  dil: t('Diller'),
  arac: t('Araçlar'),
}
export interface Haber {
  baslik: string
  adres: string
  kaynak: string
  konu: HaberKonu[]
  tarih: number
  puan?: number
}
const ADRES = 'https://raw.githubusercontent.com/ramazandogna/technical-prepararion-pro-handbook/haber/haberler.json'
const ANAHTAR = 'temrin-haber'
const TAZE = 30 * 60_000

export const haber = reactive({ liste: [] as Haber[], guncel: 0, durum: 'bos' as 'bos' | 'iniyor' | 'hata' })
let indi = 0

/** Dışarıdan gelen veri: bozuk kayıt ya da güvensiz bağlantı ekrana çıkmaz */
export function haberOku(x: unknown): { liste: Haber[]; guncel: number } | null {
  const d = x as { guncel?: unknown; haberler?: unknown } | null
  if (!d || !Array.isArray(d.haberler)) return null
  const liste = (d.haberler as Record<string, unknown>[]).flatMap((h) => {
    const tarih = Date.parse(String(h?.tarih))
    const konu = Array.isArray(h?.konu) ? h.konu.filter((k): k is HaberKonu => typeof k === 'string' && Object.hasOwn(HABER_KONU, k)) : []
    if (typeof h?.baslik !== 'string' || typeof h.kaynak !== 'string' || !/^https:\/\//.test(String(h.adres)) || !tarih || !konu.length)
      return []
    return [
      { baslik: h.baslik, adres: String(h.adres), kaynak: h.kaynak, konu, tarih, puan: typeof h.puan === 'number' ? h.puan : undefined },
    ]
  })
  return liste.length ? { liste, guncel: Date.parse(String(d.guncel)) || 0 } : null
}
export async function haberleriAl(zorla = false) {
  if (haber.durum === 'iniyor' || (!zorla && Date.now() - indi < TAZE)) return
  if (!haber.liste.length)
    try {
      Object.assign(haber, haberOku(JSON.parse(localStorage.getItem(ANAHTAR) ?? 'null')))
    } catch {
      /* saklanan liste bozuksa yenisi iner */
    }
  haber.durum = 'iniyor'
  try {
    const r = await fetch(ADRES, { signal: AbortSignal.timeout(15_000) })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    const metin = await r.text()
    const d = haberOku(JSON.parse(metin))
    if (!d) throw new Error('biçim')
    Object.assign(haber, d, { durum: 'bos' })
    indi = Date.now()
    try {
      localStorage.setItem(ANAHTAR, metin)
    } catch {
      /* saklanamazsa yalnızca çevrimdışı görünmez */
    }
  } catch {
    haber.durum = 'hata'
  }
}
/** Masaüstündeki üç haber: her biri ayrı konudan, en yenisi önce */
export function oneCikan(liste: readonly Haber[], n = 3): Haber[] {
  const konu = new Set<HaberKonu>()
  const ayri = liste.filter((h) => !konu.has(h.konu[0]!) && konu.add(h.konu[0]!))
  return [...ayri, ...liste.filter((h) => !ayri.includes(h))].slice(0, n)
}
const ONCE = new Intl.RelativeTimeFormat(DIL, { numeric: 'auto', style: 'short' })
export function neZaman(tarih: number, simdi = Date.now()) {
  const dk = Math.round((tarih - simdi) / 60_000)
  if (dk > -60) return ONCE.format(Math.min(dk, 0), 'minute')
  return dk > -1440 ? ONCE.format(Math.round(dk / 60), 'hour') : ONCE.format(Math.round(dk / 1440), 'day')
}
