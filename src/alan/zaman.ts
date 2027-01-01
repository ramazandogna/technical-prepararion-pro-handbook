export const AY_KISA = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']
export const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
export const GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']
export const GUN_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']

const iki = (n: number) => String(n).padStart(2, '0')
/** Yerel saate göre YYYY-AA-GG */
export const gunAnahtari = (d: Date | number) => {
  const x = new Date(d)
  return `${x.getFullYear()}-${iki(x.getMonth() + 1)}-${iki(x.getDate())}`
}
export const gunden = (k: string) => new Date(`${k}T12:00`)
export const saat = (d: Date | number) => {
  const x = new Date(d)
  return `${iki(x.getHours())}:${iki(x.getMinutes())}`
}
export const gunEkle = (d: Date | number, n: number) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
/** Günün haftası, pazartesiden başlar */
export const hafta = (d: Date | number) => {
  const x = new Date(d)
  return Array.from({ length: 7 }, (_, i) => gunEkle(x, i - ((x.getDay() + 6) % 7)))
}

export type Vakit = 'sabah' | 'ogle' | 'aksam' | 'gece'
export const vakitBul = (h: number): Vakit => (h < 5 || h > 21 ? 'gece' : h < 12 ? 'sabah' : h < 17 ? 'ogle' : 'aksam')
export const SELAM: Record<Vakit, string> = { sabah: 'Günaydın', ogle: 'İyi günler', aksam: 'İyi akşamlar', gece: 'İyi geceler' }

/** Bugün boşsa seri dünden sayılır: gün bitmeden seri bozulmuş görünmez. */
export function seriHesapla(dolu: (gun: string) => boolean, bugun: Date): number {
  let n = 0
  while (n < 4000 && dolu(gunAnahtari(gunEkle(bugun, -(n + 1))))) n++
  return n + (dolu(gunAnahtari(bugun)) ? 1 : 0)
}
const HEDEFLER = [3, 7, 14, 30, 50, 100, 200, 365]
export const sonrakiHedef = (n: number) => HEDEFLER.find((h) => h > n) ?? (Math.floor(n / 100) + 1) * 100
