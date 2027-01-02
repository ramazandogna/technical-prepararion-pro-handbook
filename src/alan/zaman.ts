import { t } from '@/alan/dil'
export const AY_KISA = [
  t('Oca'),
  t('Şub'),
  t('Mar'),
  t('Nis'),
  t('May'),
  t('Haz'),
  t('Tem'),
  t('Ağu'),
  t('Eyl'),
  t('Eki'),
  t('Kas'),
  t('Ara#ay'),
]
export const AY = [
  t('Ocak'),
  t('Şubat'),
  t('Mart'),
  t('Nisan'),
  t('Mayıs'),
  t('Haziran'),
  t('Temmuz'),
  t('Ağustos'),
  t('Eylül'),
  t('Ekim'),
  t('Kasım'),
  t('Aralık'),
]
export const GUN = [t('Pazar'), t('Pazartesi'), t('Salı'), t('Çarşamba'), t('Perşembe'), t('Cuma'), t('Cumartesi')]
export const GUN_KISA = [t('Pzt'), t('Sal'), t('Çar'), t('Per'), t('Cum'), t('Cmt'), t('Paz')]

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
export const SELAM: Record<Vakit, string> = {
  sabah: t('Günaydın'),
  ogle: t('İyi günler'),
  aksam: t('İyi akşamlar'),
  gece: t('İyi geceler'),
}

/** Bugün boşsa seri dünden sayılır: gün bitmeden seri bozulmuş görünmez. */
export function seriHesapla(dolu: (gun: string) => boolean, bugun: Date): number {
  let n = 0
  while (n < 4000 && dolu(gunAnahtari(gunEkle(bugun, -(n + 1))))) n++
  return n + (dolu(gunAnahtari(bugun)) ? 1 : 0)
}
const HEDEFLER = [3, 7, 14, 30, 50, 100, 200, 365]
export const sonrakiHedef = (n: number) => HEDEFLER.find((h) => h > n) ?? (Math.floor(n / 100) + 1) * 100

/** Kesintisiz en uzun gün dizisi */
export function enUzunSeri(gunler: Iterable<string>): number {
  let [en, n, onceki] = [0, 0, '']
  for (const g of [...gunler].sort()) {
    n = onceki && gunAnahtari(gunEkle(gunden(onceki), 1)) === g ? n + 1 : 1
    en = Math.max(en, n)
    onceki = g
  }
  return en
}
/** Seri hedefe ulaştıkça ateş büyür ve adı değişir */
const ATESLER: [number, string][] = [
  [365, t('Güneş')],
  [200, t('Kuyruklu yıldız')],
  [100, t('Yıldız')],
  [50, t('Yanardağ')],
  [30, t('Şenlik ateşi')],
  [14, t('Meşale')],
  [7, t('Ocak#seri')],
  [3, t('Çıra')],
  [1, t('Kıvılcım')],
]
/** basamak: 0 sönük, 9 en büyük ateş. oran: sonraki hedefe giden yolun ne kadarı bitti */
export function ates(seri: number) {
  const i = ATESLER.findIndex(([n]) => seri >= n)
  const alt = ATESLER[i]?.[0] ?? 0
  const taban = seri >= 365 ? Math.floor(seri / 100) * 100 : alt
  return {
    ad: ATESLER[i]?.[1] ?? t('Ateşini yak'),
    basamak: i < 0 ? 0 : ATESLER.length - i,
    oran: (seri - taban) / (sonrakiHedef(seri) - taban),
  }
}
/** Karşılamadaki alev. guc: 0 sönük, 1 on beşinci günde tam. Kıvılcım: ilk on beş günde üç, sonra her beş günde bir, en çok sekiz. */
export function kor(seri: number) {
  return {
    guc: Math.min(1, seri / 15),
    kivilcim: Math.min(8, Math.floor(Math.min(seri, 15) / 5) + Math.max(0, Math.floor((seri - 15) / 5))),
  }
}
