import { reactive, watch } from 'vue'
import { t } from '@/alan/dil'
import type { UygulamaId } from '@/alan/simgeler'

/** Pencere yöneticisi: kayda girmeyen, bu cihaza ve oturuma ait durum */
export interface Bildirim {
  id: number
  baslik: string
  alt: string
  dugme?: { ad: string; is: () => void }
  tur: BildirimTuru
  /** ekranda kalacağı süre, verilmezse türüne göre */
  sure?: number
  /** çentiğe basılınca yeniden açıldı: büyük durur, basılana kadar kapanmaz */
  buyuk?: boolean
}
export type BildirimTuru = 'bilgi' | 'muhur' | 'seri' | 'kopuk' | 'geldi' | 'haber' | 'defter'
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
export const SAYFA_BOYLARI = [5, 10, 15, 25, 50] as const
export type SayfaBoyu = (typeof SAYFA_BOYLARI)[number]
interface Konum {
  sonYol: string
  soru: string | null
  ipucu: number
  acik: boolean
  arac: { not: boolean; ciz: boolean; kod: boolean }
  /** açık sorunun hangi ekrandan açıldığı, geri oraya döner */
  nereden: string | null
  /** Kitaplıkta bir sayfada görünen soru */
  sayfaBoyu: SayfaBoyu
}

const KONUM = 'temrin-konum'
function konumOku(): Konum {
  const bos: Konum = {
    sonYol: '/',
    soru: null,
    ipucu: 0,
    acik: false,
    arac: { not: true, ciz: false, kod: false },
    nereden: null,
    sayfaBoyu: 10,
  }
  try {
    const h = JSON.parse(localStorage.getItem(KONUM) ?? '{}') as Partial<Konum>
    return {
      sonYol: typeof h.sonYol === 'string' && h.sonYol.startsWith('/') ? h.sonYol : '/',
      soru: typeof h.soru === 'string' ? h.soru : null,
      ipucu: Number(h.ipucu) || 0,
      acik: h.acik === true,
      arac: { ...bos.arac, ...h.arac },
      nereden: typeof h.nereden === 'string' && h.nereden.startsWith('/') ? h.nereden : null,
      sayfaBoyu: SAYFA_BOYLARI.includes(h.sayfaBoyu as SayfaBoyu) ? h.sayfaBoyu! : 10,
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
  /** günün ilk açılışı sürüyor: önce seri görünür */
  acilis: false,
  kapali: false,
  tamEkran: false,
  arama: false,
  kurulum: false,
  menu: null as string | null,
  kucultulen: null as UygulamaId | null,
  bildirim: null as Bildirim | null,
  /** çentiğe basılınca yeniden gösterilecek son bildirim */
  sonBildirim: null as Omit<Bildirim, 'id'> | null,
  /** müzik çalarken çentiğe basılınca açılan kutu */
  centikMuzik: false,
  /** hatıra defteri sağdan açık */
  defter: false,
  /** telefon düzeni: alt sekmeler ve üst başlık */
  dar: false,
  /** telefondaki menü sayfası */
  sayfa: false,
  iletisim: null as Iletisim | null,
  /** son basılan yer, pencere buradan büyür */
  basilan: null as { x: number; y: number } | null,
  parla: 0,
  /** geri dönülüyor: ekran bırakıldığı yere kayar */
  geri: false,
  kaydir: null as number | null,
  /** öğreticinin adımı, kapalıyken null */
  rehber: null as number | null,
})

const darMi = matchMedia('(max-width: 860px)')
os.dar = darMi.matches
darMi.addEventListener('change', (e) => (os.dar = e.matches))

let sayac = 0
let zaman: ReturnType<typeof setTimeout> | undefined
let sirada: Omit<Bildirim, 'id'> | null = null
function goster(b: Omit<Bildirim, 'id'>) {
  clearTimeout(zaman)
  os.bildirim = { ...b, id: ++sayac }
  os.centikMuzik = false
  os.sonBildirim = b
  if (b.buyuk) return
  zaman = setTimeout(
    () => {
      os.bildirim = null
      const s = sirada
      sirada = null
      // Çentik kapanıp yeniden açılsın, iki haber birbirine karışmasın
      if (s) zaman = setTimeout(() => goster(s), 420)
    },
    b.sure ?? (b.dugme ? 7000 : sirada ? 2200 : 3200),
  )
}
export function bildirimKapat() {
  clearTimeout(zaman)
  os.bildirim = null
  os.centikMuzik = false
}
/** Çentiğe basıldı: kaçan bildirim büyük olarak geri gelir */
export function centikAc(muzikVar: boolean) {
  if (os.bildirim?.buyuk || os.centikMuzik) return bildirimKapat()
  if (muzikVar) {
    bildirimKapat()
    os.centikMuzik = true
  } else sonBildirimiAc()
}
export function sonBildirimiAc() {
  bildirimKapat()
  goster({ ...(os.sonBildirim ?? { baslik: t('Yeni bildirim yok'), alt: '', tur: 'bilgi' }), buyuk: true })
}
/** Haberler çentikten çıkar. sonra: aynı anda olan ikinci haber, ilki bitince görünür. */
export function bildir(
  baslik: string,
  alt = '',
  dugme?: Bildirim['dugme'],
  tur: BildirimTuru = 'bilgi',
  sonra?: { baslik: string; alt: string; tur: BildirimTuru },
  sure?: number,
) {
  sirada = sonra ?? null
  goster({ baslik, alt, dugme, tur, sure })
}
/** Bağlantı haberi: önemli olduğu için büyük durur ve okunacak kadar kalır */
export function bildirAg(tur: 'kopuk' | 'geldi', baslik: string, alt: string) {
  sirada = null
  goster({ baslik, alt, tur, sure: tur === 'kopuk' ? 10_000 : 5000 })
}
export const sor = (i: Iletisim) => (os.iletisim = i)
