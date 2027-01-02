import { reactive, watch } from 'vue'
import { DIL, t } from '@/alan/dil'
import { defterOku, metinDuzelt, metinSorunu, sirala, tepkiVer, type DefterEtiketi, type Satir } from '@/alan/defter'
import { kotuMu } from '@/alan/suzgec'
import { bildir, os } from './os'

/**
 * Hatıra defteri. Sunucumuz yok: eşitlemede olduğu gibi textdb.dev üzerinde tek bir metin durur, son yirmi satırı taşır.
 * Yazmak oku, ekle, yaz, yeniden bak adımlarıdır. Aynı anda iki kişi yazarsa kaybolan satır yeniden denenir.
 */
const ADRES = 'https://textdb.dev/api/data/temrin-defter-v1-d1e6e8824b40bea4e3380b8771dab81d'
const ANAHTAR = 'temrin-defter'
const BEKLEME = 60_000
/** Açıkken sık, kapalıyken seyrek bakılır. Sekme arkadayken hiç bakılmaz. */
const ACIKKEN = 30_000
const KAPALIYKEN = 4 * 60_000

interface Yerel {
  l: Satir[]
  /** en son görülen satırın zamanı */
  gorulen: number
  tepki: Record<string, number>
  benim: string[]
  son: number
}
function oku(): Yerel {
  const bos: Yerel = { l: [], gorulen: 0, tepki: {}, benim: [], son: 0 }
  try {
    const h = JSON.parse(localStorage.getItem(ANAHTAR) ?? '{}') as Partial<Yerel>
    return { ...bos, ...h, l: defterOku(JSON.stringify({ l: h.l })) }
  } catch {
    return bos
  }
}
export const defter = reactive({ ...oku(), durum: 'bos' as 'bos' | 'iniyor' | 'hata', yaziliyor: false })
watch(
  defter,
  ({ l, gorulen, tepki, benim, son }) => {
    try {
      localStorage.setItem(ANAHTAR, JSON.stringify({ l, gorulen, tepki, benim: benim.slice(-40), son }))
    } catch {
      /* saklanamazsa okunmamış sayısı bu oturumda kalır */
    }
  },
  { deep: true },
)
export const okunmamis = () => defter.l.filter((s) => s.z > defter.gorulen && !defter.benim.includes(s.i)).length
const goruldu = () => (defter.gorulen = Math.max(defter.gorulen, defter.l[0]?.z ?? 0))

async function getir(): Promise<Satir[]> {
  const r = await fetch(ADRES, { cache: 'no-store', signal: AbortSignal.timeout(15_000) })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return defterOku(await r.text())
}
async function yaz(l: Satir[]) {
  const r = await fetch(ADRES, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ v: 1, l }),
    signal: AbortSignal.timeout(15_000),
  })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
}
export async function defteriAl() {
  if (defter.durum === 'iniyor' || defter.yaziliyor) return
  const ilk = !defter.gorulen
  const bilinen = new Set(defter.l.map((s) => s.i))
  defter.durum = 'iniyor'
  try {
    const l = await getir()
    // Biri defteri boşaltırsa eldeki satırlar durur, sıradaki yazan geri koyar
    defter.l = l.length ? l : defter.l
    defter.durum = 'bos'
  } catch {
    defter.durum = 'hata'
    return
  }
  if (os.defter || ilk) return void goruldu()
  const yeni = defter.l.filter((s) => !bilinen.has(s.i) && s.z > defter.gorulen && !defter.benim.includes(s.i))
  if (yeni.length && !os.bildirim)
    bildir(
      yeni.length === 1 ? t('{0} deftere yazdı', yeni[0]!.a) : t('Defterde {0} yeni not var', yeni.length),
      yeni[0]!.m,
      { ad: t('Defteri aç'), is: () => (os.defter = true) },
      'defter',
    )
}
const kalan = () => Math.ceil((defter.son + BEKLEME - Date.now()) / 1000)
/** Gönderir. Sorun varsa ekranda gösterilecek nedeni döner. */
export async function defterYaz(ad: string, ham: string, e: DefterEtiketi[]): Promise<string> {
  const m = metinDuzelt(ham, DIL)
  // Büyük harfle yazılan söz küçülünce süzgeçten kaçmasın diye yazılan hali de denetlenir
  const sorun =
    metinSorunu(m) ||
    (kotuMu(ham) ? t('Bunu daha kibar söyleyebilir misin?') : '') ||
    (kalan() > 0 ? t('Biraz soluklan, {0} saniye sonra yine yazabilirsin.', kalan()) : '')
  if (sorun) return sorun
  const i = Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => (x % 36).toString(36)).join('')
  const s: Satir = { i, a: ad, m, e, z: Date.now(), o: [0, 0, 0, 0, 0] }
  defter.yaziliyor = true
  try {
    for (let n = 0; n < 3; n++) {
      // Uzaktaki sayılar geçerlidir, eldeki satırlar yalnızca orada olmayanı tamamlar
      await yaz(sirala([s, ...(await getir()), ...defter.l]))
      await new Promise((r) => setTimeout(r, 500 + Math.random() * 600))
      const l = await getir()
      if (!l.some((x) => x.i === i)) continue
      Object.assign(defter, { l, son: Date.now(), durum: 'bos' })
      defter.benim.push(i)
      goruldu()
      return ''
    }
    return t('Defter şu an kalabalık, birazdan yeniden dene.')
  } catch {
    return t('Deftere ulaşılamadı. Yazdığın duruyor, yeniden deneyebilirsin.')
  } finally {
    defter.yaziliyor = false
  }
}
/** Tepki hemen görünür, arkadan yazılır. Yazılamazsa geri alınır. */
export async function defterTepki(i: string, yeni: number) {
  const s = defter.l.find((x) => x.i === i)
  if (!s || defter.yaziliyor) return
  const onceki = defter.tepki[i]
  const eski = s.o
  const isaretle = (n: number | undefined) => {
    if (n === undefined) delete defter.tepki[i]
    else defter.tepki[i] = n
  }
  const [o, n] = tepkiVer(s.o, onceki, yeni)
  s.o = o
  isaretle(n)
  defter.yaziliyor = true
  try {
    const l = await getir()
    const u = l.find((x) => x.i === i)
    if (!u) throw new Error('satır düşmüş')
    u.o = tepkiVer(u.o, onceki, yeni)[0]
    await yaz(l)
    defter.l = l
  } catch {
    s.o = eski
    isaretle(onceki)
    bildir(t('Tepkin kaydedilemedi'), t('Bağlantını kontrol edip yeniden dene.'))
  } finally {
    defter.yaziliyor = false
  }
}
export function defteriIzle() {
  let z: ReturnType<typeof setTimeout>
  const don = () => {
    clearTimeout(z)
    if (!document.hidden) void defteriAl()
    z = setTimeout(don, os.defter ? ACIKKEN : KAPALIYKEN)
  }
  z = setTimeout(don, 3000)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) don()
  })
  watch(
    () => os.defter,
    (a) => {
      if (!a) return
      goruldu()
      don()
    },
  )
}
