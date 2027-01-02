/**
 * Arayüz dili. Anahtar Türkçe cümlenin kendisidir, İngilizcesi sözlükten gelir.
 * Dil açılışta bir kez okunur, değişince sayfa yenilenir. Böylece sabitler de tek dilde kurulur.
 */
export type Dil = 'tr' | 'en'
export const DILLER: readonly (readonly [Dil, string])[] = [
  ['tr', 'Türkçe'],
  ['en', 'English'],
]
const ANAHTAR = 'temrin-dil'

function oku(): Dil {
  // /en adresi paylaşılabilen İngilizce giriştir, seçim olarak saklanır
  const taban = import.meta.env.BASE_URL
  try {
    if (location.pathname.startsWith(`${taban}en/`) || location.pathname === `${taban}en`) localStorage.setItem(ANAHTAR, 'en')
    return localStorage.getItem(ANAHTAR) === 'en' ? 'en' : 'tr'
  } catch {
    return 'tr'
  }
}
export const DIL = oku()
// Sözlük yalnızca arayüz İngilizceyken iner
const EN: Record<string, string> = DIL === 'en' ? (await import('./sozluk')).EN : {}

/**
 * t('{0} soru', 5). Sözlükte yoksa Türkçesi görünür.
 * İngilizcede {0|question|questions} sayıya göre seçer. '#' sonrası yalnızca sözlük için ayırt edicidir: 'Ara#ay'.
 */
export function t(tr: string, ...d: unknown[]): string {
  return doldur(DIL === 'en' ? (EN[tr] ?? tr) : tr, d)
}
export function doldur(m: string, d: unknown[]): string {
  return m.replace(/#\w+$/, '').replace(/\{(\d)(?:\|([^|}]*)\|([^}]*))?\}/g, (_, i: string, tek?: string, cok?: string) => {
    const v = d[+i]
    return tek === undefined ? String(v ?? '') : Number(v) === 1 ? tek : cok!
  })
}

export function dilSec(d: Dil) {
  if (d === DIL) return
  localStorage.setItem(ANAHTAR, d)
  degisiyor = true
  const taban = import.meta.env.BASE_URL
  // /en girişinden Türkçeye dönen yeniden İngilizceye düşmesin
  if (d === 'tr' && location.pathname.startsWith(`${taban}en`)) location.replace(taban)
  else location.reload()
}
let degisiyor = false
/** Dil için yenilenirken "sayfadan çıkılsın mı" diye sorulmaz */
export const dilDegisiyor = () => degisiyor
