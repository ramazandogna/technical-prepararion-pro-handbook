import { reactive } from 'vue'
import { DIL, t } from '@/alan/dil'
import { git } from './komutlar'
import { bildir, os } from './os'

/** Haberler. Rust toplayıcısı günde dört kez GitHub'daki "haber" dalına yazar, uygulama oradan okur ve son listeyi saklar. */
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
  /** balonda görünen kısa açıklama */
  ozet: string
  /** başlık çevrildiyse özgün hali */
  asil: string
}
const ADRES = 'https://raw.githubusercontent.com/ramazandogna/technical-prepararion-pro-handbook/haber/haberler.json'
const ANAHTAR = 'temrin-haber'
/** Dosya günde dört kez değişir, saatte bir bakmak yeter */
const TAZE = 60 * 60_000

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
    const metin = (k: string) => (typeof h[k] === 'string' ? h[k].trim() : '')
    const tr = DIL === 'tr' ? metin('tr') : ''
    return [
      {
        baslik: tr || h.baslik,
        asil: tr ? h.baslik : '',
        adres: String(h.adres),
        kaynak: h.kaynak,
        konu,
        tarih,
        ozet: (DIL === 'tr' && metin('ozet_tr')) || metin('ozet'),
      },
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
    const bilinen = new Set(haber.liste.map((h) => h.adres))
    const yeni = bilinen.size && d.guncel > haber.guncel ? d.liste.filter((h) => !bilinen.has(h.adres)) : []
    Object.assign(haber, d, { durum: 'bos' })
    indi = Date.now()
    if (yeni.length) yeniHaber(yeni)
    try {
      localStorage.setItem(ANAHTAR, metin)
    } catch {
      /* saklanamazsa yalnızca çevrimdışı görünmez */
    }
  } catch {
    haber.durum = 'hata'
  }
}
function yeniHaber(yeni: Haber[]) {
  if (os.bildirim || location.pathname.endsWith('/haberler')) return
  bildir(t('Haberler yenilendi'), yeni[0]!.baslik, { ad: t('Haberlere bak'), is: () => git('/haberler') }, 'haber')
}
/** Ekran açıkken saatte bir, sekmeye dönünce de bayatladıysa bakılır */
export function haberleriIzle() {
  const bak = () => void (document.hidden || haberleriAl())
  bak()
  setInterval(bak, TAZE)
  document.addEventListener('visibilitychange', bak)
}
/** Masaüstündeki haberler: her biri ayrı konudan, en yenisi önce */
export function oneCikan(liste: readonly Haber[], n = 4): Haber[] {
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
