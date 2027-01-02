/**
 * Yol haritasının geometrisi. Saf hesaptır: aynı genişlik ve durak sayısı hep aynı haritayı verir.
 * Yol satır satır kıvrılır (soldan sağa, sonra sağdan sola), dikey salınım onu elle çizilmiş gösterir.
 */
export interface Nokta {
  x: number
  y: number
}
export interface Harita {
  en: number
  boy: number
  /** ilki başlangıç, sonuncusu varış, aradakiler duraklar */
  noktalar: Nokta[]
  /** i. parça, i. noktadan sonrakine gider */
  parcalar: string[]
  sutun: number
}
const y1 = (n: number) => Math.round(n * 10) / 10

export function haritaKur(en: number, durak: number): Harita {
  const dar = en < 620
  const sutun = dar ? 2 : Math.max(3, Math.min(7, Math.floor(en / 190)))
  const satirBoyu = dar ? 168 : 196
  const ust = dar ? 76 : 96
  const n = durak + 2
  const hucre = en / sutun
  const noktalar = Array.from({ length: n }, (_, i): Nokta => {
    const r = Math.floor(i / sutun)
    const c = i % sutun
    const k = r % 2 ? sutun - 1 - c : c
    return {
      x: y1(hucre * (k + 0.5) + Math.sin(i * 2.1) * hucre * 0.07),
      y: y1(ust + r * satirBoyu + Math.sin(i * 1.7 + 0.6) * (dar ? 18 : 30)),
    }
  })
  const parcalar = noktalar.slice(1).map((b, i) => {
    const a = noktalar[i]!
    const donus = Math.floor(i / sutun) !== Math.floor((i + 1) / sutun)
    if (!donus) {
      const d = (b.x - a.x) / 2
      return `M${a.x} ${a.y}C${y1(a.x + d)} ${a.y} ${y1(b.x - d)} ${b.y} ${b.x} ${b.y}`
    }
    // Satır sonu: dışarı doğru geniş bir dönemeç, ama kenardan taşmaz
    const yon = Math.floor(i / sutun) % 2 ? -1 : 1
    const pay = Math.min(hucre * 0.62, 120)
    const dis = (x: number) => y1(Math.max(6, Math.min(en - 6, x + yon * pay)))
    return `M${a.x} ${a.y}C${dis(a.x)} ${y1(a.y + 18)} ${dis(b.x)} ${y1(b.y - 18)} ${b.x} ${b.y}`
  })
  return { en, boy: ust + (Math.ceil(n / sutun) - 1) * satirBoyu + (dar ? 104 : 116), noktalar, parcalar, sutun }
}

/** Eş yükselti çizgisi: merkezin çevresinde kapalı, yumuşak ve düzensiz bir halka */
export function yukselti(m: Nokta, r: number, tohum: number): string {
  const N = 10
  const p = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2
    const u = r * (1 + 0.13 * Math.sin(a * 2 + tohum) + 0.09 * Math.sin(a * 3 + tohum * 1.9))
    return { x: m.x + Math.cos(a) * u * 1.25, y: m.y + Math.sin(a) * u * 0.8 }
  })
  const orta = (a: Nokta, b: Nokta) => `${y1((a.x + b.x) / 2)} ${y1((a.y + b.y) / 2)}`
  return `M${orta(p[N - 1]!, p[0]!)}${p.map((k, i) => `Q${y1(k.x)} ${y1(k.y)} ${orta(k, p[(i + 1) % N]!)}`).join('')}Z`
}
/** Durağın üstünde yay gibi dizilen soru noktaları */
export const yay = (i: number, n: number, r: number): Nokta => {
  const aralik = Math.min(24, 190 / Math.max(1, n - 1))
  const a = ((-90 + (i - (n - 1) / 2) * aralik) * Math.PI) / 180
  return { x: y1(Math.cos(a) * r), y: y1(Math.sin(a) * r) }
}
