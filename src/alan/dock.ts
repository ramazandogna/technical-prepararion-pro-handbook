import type { DOCK } from './secenekler'

/**
 * Dock'un hareket hesabı. Uzaklık hep simgenin durduğu asıl yere göre ölçülür, büyüyüp kayan yerine göre değil.
 * Böylece imleç kımıldamadan hiçbir simge kımıldamaz.
 */
export type Efekt = keyof typeof DOCK
export interface Hal {
  /** büyüklük */
  s: number
  /** yukarı kalkma, piksel */
  y: number
  /** yatay dönme, derece */
  r: number
  /** ışık, 0-1 */
  p: number
}
export const DURGUN: Hal = { s: 1, y: 0, r: 0, p: 0 }

/** Tepede 1, menzilin dışında 0 olan yumuşak tepe */
const tepe = (uzaklik: number, menzil: number) => (Math.cos(Math.min(1, Math.abs(uzaklik) / menzil) * Math.PI) + 1) / 2

/** Bir simgenin gideceği hal. fark: imlecin simgenin ortasına uzaklığı, en: simgenin kapladığı en. */
export function hedef(e: Efekt, fark: number, en: number, dokunma = false): Hal {
  const uzerinde = Math.abs(fark) <= en / 2
  // Parmak simgeyi kapatmasın diye dokununca hepsi biraz daha yukarı kalkar
  const kalk = dokunma ? 16 : 0
  switch (e) {
    case 'buyutec': {
      const p = tepe(fark, en * (dokunma ? 1.5 : 2.6))
      return { s: 1 + (dokunma ? 0.45 : 0.55) * p, y: kalk * p, r: 0, p }
    }
    case 'dalga': {
      const p = tepe(fark, en * 2.4)
      return { s: 1 + 0.06 * p, y: (18 + kalk) * p, r: 0, p }
    }
    case 'yay':
      return uzerinde ? { s: 1.24, y: 8 + kalk, r: 0, p: 1 } : DURGUN
    case 'egil': {
      const p = tepe(fark, en * 1.5)
      return { s: 1 + 0.16 * p, y: (6 + kalk) * p, r: Math.max(-1, Math.min(1, fark / en)) * 34 * (uzerinde ? 1 : p), p }
    }
    case 'isik': {
      const p = tepe(fark, en * 1.4)
      return { s: 1 + 0.07 * p, y: (3 + kalk) * p, r: 0, p }
    }
    case 'sakin':
      return uzerinde ? { s: 1, y: 0, r: 0, p: 1 } : DURGUN
  }
}

/**
 * Büyüyen simgeler birbirini iter. İmlecin altındaki nokta yerinde kalır, açılan yer iki yana dağılır.
 * sol ve sag: dock zemininin iki yanda ne kadar uzayacağı.
 */
export function it(yerler: { x: number; en: number }[], haller: Hal[], imlec: number): { kay: number[]; sol: number; sag: number } {
  const ek = yerler.map((y, i) => (haller[i]!.s - 1) * y.en)
  const yerden = (n: number) => yerler.reduce((t, y, i) => t + ek[i]! * Math.max(0, Math.min(1, (n - (y.x - y.en / 2)) / y.en)), 0)
  const sol = yerden(imlec)
  return { kay: yerler.map((y) => yerden(y.x) - sol), sol, sag: ek.reduce((a, b) => a + b, 0) - sol }
}

/** Yaylanma: bir kare ilerletir. Sönüm 1 altındaysa hedefi biraz aşıp geri gelir. */
export function yaylan(deger: number, hiz: number, varis: number, dt: number, sertlik: number, sonum: number): [number, number] {
  // Büyük kareyi bölmek, sekme arkadan dönünce zıplamayı önler
  const adim = Math.ceil(dt / 0.008)
  const h = dt / adim
  for (let i = 0; i < adim; i++) {
    hiz += (sertlik * (varis - deger) - 2 * sonum * Math.sqrt(sertlik) * hiz) * h
    deger += hiz * h
  }
  return [deger, hiz]
}
