/**
 * Hatıra defteri kuralları. Defterin adresi herkese açık olduğu için hiçbir satıra güvenilmez:
 * yazarken uygulanan kurallar okurken bir kez daha denetlenir, uymayan satır ekrana çıkmaz.
 */
import { t } from './dil'
import { kotuMu } from './suzgec'
import { soru } from './sorular'

export const DEFTER_BOYU = 20
export const EN_UZUN = 90
export const EN_COK_ETIKET = 3
export const TEPKILER = ['begen', 'begenme', 'gul', 'uzgun', 'kizgin'] as const
export type Tepki = (typeof TEPKILER)[number]
export const TEPKI_AD: Record<Tepki, string> = {
  begen: t('Beğendim'),
  begenme: t('Beğenmedim'),
  gul: t('Güldüm'),
  uzgun: t('Üzüldüm'),
  kizgin: t('Kızdım'),
}
/** # ile etiketlenen bölümler, değeri uygulamadaki yolu */
export const YERLER: Record<string, [ad: string, yol: string]> = {
  haberler: [t('Haberler'), '/haberler'],
  calisma: [t('Çalışma'), '/calis'],
  kitaplik: [t('Kitaplık'), '/kitaplik'],
  yollar: [t('Yollar'), '/yollar'],
  notlar: [t('Notlar'), '/notlar'],
  gecmis: [t('Geçmiş'), '/gecmis'],
}
export const SOSYAL = {
  linkedin: ['LinkedIn', 'https://www.linkedin.com/in/', '#0a66c2'],
  github: ['GitHub', 'https://github.com/', '#8250df'],
  x: ['X', 'https://x.com/', '#536471'],
  instagram: ['Instagram', 'https://www.instagram.com/', '#d62976'],
  youtube: ['YouTube', 'https://www.youtube.com/@', '#e0162b'],
} as const
export type Ag = keyof typeof SOSYAL
export type EtiketTuru = 'soru' | 'yer' | Ag
export interface DefterEtiketi {
  t: EtiketTuru
  d: string
}
export interface Satir {
  i: string
  a: string
  m: string
  e: DefterEtiketi[]
  z: number
  o: number[]
}
export const sosyalMi = (x: EtiketTuru): x is Ag => x in SOSYAL
export const KULLANICI = /^[\w.-]{2,39}$/
const IZINLI = /^[\p{L}\p{N} .,!?'’]+$/u
const ADRES = /[\p{L}\p{N}]\.(com|net|org|io|dev|app|xyz|me|tr|co|ru|gg|tv|link|site|online|shop)(?![\p{L}])/iu

/** Yazılan metin: özel karakterler atılır, yalnızca cümlenin ilk harfi büyük kalır */
export function metinDuzelt(ham: string, dil: string): string {
  return ham
    .normalize('NFC')
    .replace(/[^\p{L}\p{N} .,!?'’]/gu, ' ')
    .replace(/([.,!?])[.,!?]+/g, '$1')
    .replace(/(\p{L})\1{3,}/gu, '$1$1')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase(dil)
    .replace(/(^|[.!?] )(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase(dil))
}
/** Gönderilemiyorsa nedeni, gönderilebiliyorsa boş */
export function metinSorunu(m: string): string {
  if (m.replace(/[^\p{L}\p{N}]/gu, '').length < 2) return t('Bir şeyler yaz.')
  if (m.length > EN_UZUN) return t('En çok {0} karakter.', EN_UZUN)
  if (ADRES.test(m)) return t('Bağlantı yazılamaz. Hesabını sosyal medya düğmesiyle ekle.')
  if (kotuMu(m)) return t('Bunu daha kibar söyleyebilir misin?')
  return ''
}
export function etiketGecerli(e: unknown): e is DefterEtiketi {
  const x = e as DefterEtiketi | null
  if (typeof x?.t !== 'string' || typeof x.d !== 'string') return false
  if (x.t === 'soru') return !!soru(x.d)
  if (x.t === 'yer') return Object.hasOwn(YERLER, x.d)
  return Object.hasOwn(SOSYAL, x.t) && KULLANICI.test(x.d) && !kotuMu(x.d)
}
export const etiketYolu = (e: DefterEtiketi) =>
  e.t === 'soru' ? `/soru/${e.d}` : e.t === 'yer' ? YERLER[e.d]![1] : SOSYAL[e.t][1] + encodeURIComponent(e.d)

function satirOku(x: unknown, simdi: number): Satir | null {
  const s = x as Satir | null
  if (typeof s?.i !== 'string' || !/^[a-z0-9]{6,16}$/.test(s.i)) return null
  if (typeof s.a !== 'string' || !/^[\p{L}\p{N}]{1,15}$/u.test(s.a) || kotuMu(s.a)) return null
  if (typeof s.m !== 'string' || !IZINLI.test(s.m) || metinSorunu(s.m)) return null
  if (typeof s.z !== 'number' || s.z > simdi + 600_000 || s.z < 1_700_000_000_000) return null
  const e = Array.isArray(s.e) ? s.e.slice(0, EN_COK_ETIKET) : []
  if (!e.every(etiketGecerli)) return null
  const o = TEPKILER.map((_, n) => Math.min(9999, Math.max(0, Math.trunc(Number(Array.isArray(s.o) ? s.o[n] : 0)) || 0)))
  return { i: s.i, a: s.a, m: s.m, e: e.map(({ t, d }) => ({ t, d })), z: s.z, o }
}
export function defterOku(ham: string, simdi = Date.now()): Satir[] {
  try {
    const d = JSON.parse(ham) as { l?: unknown }
    return Array.isArray(d.l) ? sirala(d.l.slice(0, 60).flatMap((x) => satirOku(x, simdi) ?? [])) : []
  } catch {
    return []
  }
}
/** En yeni başta, tekrarsız. Yirmi birinci satır düşer. */
export function sirala(l: readonly Satir[]): Satir[] {
  return [...new Map([...l].reverse().map((s) => [s.i, s])).values()].sort((a, b) => b.z - a.z).slice(0, DEFTER_BOYU)
}
/** Çok tepki alan kötü satır görünmez olur */
export const gorunur = (s: Satir) => s.o[1]! + s.o[4]! < 5 + s.o[0]! + s.o[2]!
/** Kişinin tepkisi değişince sayılar. Aynısına ikinci kez basmak geri alır. */
export function tepkiVer(o: readonly number[], onceki: number | undefined, yeni: number): [number[], number | undefined] {
  const y = [...o]
  if (onceki !== undefined) y[onceki] = Math.max(0, y[onceki]! - 1)
  if (onceki === yeni) return [y, undefined]
  y[yeni]!++
  return [y, yeni]
}
