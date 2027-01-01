import { reactive, watch } from 'vue'
import type { UygulamaId } from '@/alan/simgeler'

/** Pencere yöneticisi: kayda girmeyen, bu cihaza ve oturuma ait durum */
export interface Bildirim {
  id: number
  baslik: string
  alt: string
  dugme?: { ad: string; is: () => void }
}
export interface Secim {
  ad: string
  tur?: 'ana' | 'tehlike'
  is?: () => void
}
export interface Iletisim {
  baslik: string
  metin: string
  secimler: Secim[]
  geriSayim?: { saniye: number; is: () => void }
}
interface Konum {
  sonYol: string
  soru: string | null
  ipucu: number
  acik: boolean
  arac: { not: boolean; ciz: boolean; kod: boolean }
}

const KONUM = 'temrin-konum'
function konumOku(): Konum {
  const genis = typeof innerWidth === 'number' && innerWidth > 860
  const bos: Konum = { sonYol: '/', soru: null, ipucu: 0, acik: false, arac: { not: false, ciz: false, kod: genis } }
  try {
    const h = JSON.parse(localStorage.getItem(KONUM) ?? '{}') as Partial<Konum>
    return {
      sonYol: typeof h.sonYol === 'string' && h.sonYol.startsWith('/') ? h.sonYol : '/',
      soru: typeof h.soru === 'string' ? h.soru : null,
      ipucu: Number(h.ipucu) || 0,
      acik: h.acik === true,
      arac: { ...bos.arac, ...h.arac },
    }
  } catch {
    return bos
  }
}
export const konum = reactive<Konum>(konumOku())
/** Yönlendirici üstüne yazmadan önceki son ekran */
export const sonEkran = konum.sonYol
watch(
  konum,
  () => {
    try {
      localStorage.setItem(KONUM, JSON.stringify(konum))
    } catch {
      /* konum kaybolursa uygulama masaüstünden açılır */
    }
  },
  { deep: true },
)

export const os = reactive({
  hazir: false,
  kapali: false,
  tamEkran: false,
  arama: false,
  kurulum: false,
  menu: null as string | null,
  kucultulen: null as UygulamaId | null,
  bildirim: null as Bildirim | null,
  iletisim: null as Iletisim | null,
  /** son basılan yer, pencere buradan büyür */
  basilan: null as { x: number; y: number } | null,
  parla: 0,
})

let sayac = 0
let bildirimZamani: ReturnType<typeof setTimeout> | undefined
export function bildir(baslik: string, alt = '', dugme?: Bildirim['dugme']) {
  clearTimeout(bildirimZamani)
  os.bildirim = { id: ++sayac, baslik, alt, dugme }
  bildirimZamani = setTimeout(() => (os.bildirim = null), dugme ? 7000 : 3200)
}
export const sor = (i: Iletisim) => (os.iletisim = i)
