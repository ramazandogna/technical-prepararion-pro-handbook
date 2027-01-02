import { BOY, DOCK, DUVAR, GORUNUM, PALET, VAKIT, YAZI, YUZEY } from './secenekler'
import { DIL, type Dil } from './dil'
import { temizle } from './temizle'
import { soru } from './sorular'
import { YOL_IDLER, type Durak, type Seviyeler, type YolId } from './yollar'

/**
 * Kullanıcının bütün verisi. Her parça kendi zaman damgasını (z) taşır, iki cihaz böyle birleşir.
 * Mühürler olay olarak tutulur: takvim, seri ve yol ilerlemesi bu listeden hesaplanır.
 */
export interface Muhur {
  q: string
  t: number
  /** geri alındığı an */
  sil?: number
}
export interface Plan {
  sev: Seviyeler
  duraklar: Durak[]
  /** bu andan sonraki mühürler sayılır, baştan başlatınca şimdiye çekilir */
  bas: number
  z: number
}
export interface Tercih {
  ad: string
  aktif: YolId | null
  /** yol izlemeden, sorularını kendi seçerek çalışıyor */
  serbest: boolean
  durdu: boolean
  palet: keyof typeof PALET
  yuzey: keyof typeof YUZEY
  gorunum: keyof typeof GORUNUM
  vakit: keyof typeof VAKIT
  duvar: keyof typeof DUVAR
  /** arka plandaki küçük hareketler */
  canli: boolean
  dock: keyof typeof DOCK
  yazi: keyof typeof YAZI
  boy: keyof typeof BOY
  teknik: boolean
  kapanistaSor: boolean
  /** sorunun hangi dilde sorulacağı, arayüz dilinden ayrıdır */
  soruDili: Dil
  z: number
}
export interface Kayit {
  v: 1
  muhurler: Record<string, Muhur>
  notlar: Record<string, { h: string; z: number }>
  kodlar: Record<string, { d: string; k: Record<string, string>; z: number }>
  planlar: Partial<Record<YolId, Plan>>
  /** Kitaplıktan seçilen sorular. Çıkarılan soru iz bırakır ki öbür cihazdan geri gelmesin. */
  liste: Record<string, { var: boolean; z: number }>
  tercih: Tercih
}

export const bosKayit = (): Kayit => ({
  v: 1,
  muhurler: {},
  notlar: {},
  kodlar: {},
  planlar: {},
  liste: {},
  tercih: {
    ad: '',
    aktif: null,
    serbest: false,
    durdu: false,
    palet: 'rei',
    yuzey: 'cam',
    gorunum: 'sistem',
    vakit: 'oto',
    duvar: 'sehir',
    canli: true,
    dock: 'buyutec',
    yazi: 'sistem',
    boy: 'normal',
    teknik: true,
    kapanistaSor: true,
    soruDili: DIL,
    z: 0,
  },
})

type Zamanli = { z: number }
function yeniOlan<T extends Zamanli>(a: Record<string, T>, b: Record<string, T>): Record<string, T> {
  const s = { ...a }
  for (const [k, v] of Object.entries(b)) if (!s[k] || v.z > s[k].z) s[k] = v
  return s
}

/** İki kaydı birleştirir. Sıra önemsizdir ve aynı kaydı yeniden birleştirmek bir şey değiştirmez. */
export function birlestir(a: Kayit, b: Kayit): Kayit {
  const muhurler = { ...a.muhurler }
  for (const [k, m] of Object.entries(b.muhurler)) {
    const e = muhurler[k]
    const sil = Math.max(e?.sil ?? 0, m.sil ?? 0)
    muhurler[k] = sil ? { q: m.q, t: m.t, sil } : { q: m.q, t: m.t }
  }
  return {
    v: 1,
    muhurler,
    notlar: yeniOlan(a.notlar, b.notlar),
    kodlar: yeniOlan(a.kodlar, b.kodlar),
    planlar: yeniOlan(a.planlar as Record<string, Plan>, b.planlar as Record<string, Plan>),
    liste: yeniOlan(a.liste, b.liste),
    tercih: b.tercih.z > a.tercih.z ? b.tercih : a.tercih,
  }
}

const nesne = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const sayi = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const secenek = <T extends string>(x: unknown, s: Record<T, string>, y: T) => (typeof x === 'string' && Object.hasOwn(s, x) ? (x as T) : y)

export const adGecerli = (ad: string) => /^[\p{L}\p{N}]{1,15}$/u.test(ad)
export const adSuz = (ad: string) =>
  [...ad]
    .filter((c) => /[\p{L}\p{N}]/u.test(c))
    .slice(0, 15)
    .join('')

/** Dışarıdan gelen veriye güvenilmez: dosya, eşitleme ve tarayıcı deposu buradan geçer. */
export function kayitOku(x: unknown): Kayit | null {
  if (!nesne(x) || x.v !== 1) return null
  const k = bosKayit()
  if (nesne(x.muhurler))
    for (const m of Object.values(x.muhurler))
      if (nesne(m) && typeof m.q === 'string' && soru(m.q) && sayi(m.t))
        k.muhurler[`${m.q}@${m.t}`] = sayi(m.sil) ? { q: m.q, t: m.t, sil: m.sil } : { q: m.q, t: m.t }
  if (nesne(x.notlar))
    for (const [id, n] of Object.entries(x.notlar))
      if (soru(id) && nesne(n) && typeof n.h === 'string' && sayi(n.z)) k.notlar[id] = { h: temizle(n.h), z: n.z }
  if (nesne(x.kodlar))
    for (const [id, n] of Object.entries(x.kodlar))
      if (soru(id) && nesne(n) && typeof n.d === 'string' && nesne(n.k) && sayi(n.z))
        k.kodlar[id] = {
          d: n.d,
          k: Object.fromEntries(Object.entries(n.k).filter((e): e is [string, string] => typeof e[1] === 'string')),
          z: n.z,
        }
  if (nesne(x.planlar))
    for (const y of YOL_IDLER) {
      const p = x.planlar[y]
      if (!nesne(p) || !nesne(p.sev) || !Array.isArray(p.duraklar) || !sayi(p.bas) || !sayi(p.z)) continue
      const duraklar = (p.duraklar as unknown[]).flatMap((d): Durak[] => {
        if (!nesne(d) || typeof d.konu !== 'string' || !Array.isArray(d.ids)) return []
        // İçerikten kalkan soru yolu kilitlemesin
        const ids = d.ids.filter((i): i is string => typeof i === 'string' && !!soru(i))
        return ids.length ? [{ konu: d.konu, ids, ...(d.devam ? { devam: true } : {}) }] : []
      })
      if (duraklar.length) k.planlar[y] = { sev: p.sev as Seviyeler, duraklar, bas: p.bas, z: p.z }
    }
  if (nesne(x.liste))
    for (const [id, n] of Object.entries(x.liste)) if (soru(id) && nesne(n) && sayi(n.z)) k.liste[id] = { var: n.var === true, z: n.z }
  if (nesne(x.tercih)) {
    const t = x.tercih
    const e = k.tercih
    k.tercih = {
      ad: typeof t.ad === 'string' && adGecerli(t.ad) ? t.ad : '',
      aktif: YOL_IDLER.includes(t.aktif as YolId) ? (t.aktif as YolId) : null,
      serbest: t.serbest === true,
      durdu: t.durdu === true,
      palet: secenek(t.palet, PALET, e.palet),
      yuzey: secenek(t.yuzey, YUZEY, e.yuzey),
      gorunum: secenek(t.gorunum, GORUNUM, e.gorunum),
      vakit: secenek(t.vakit, VAKIT, e.vakit),
      // 'sade' eski Van manzarasıydı, yerini Ankara aldı
      duvar: secenek(t.duvar === 'sade' ? 'ankara' : t.duvar, DUVAR, e.duvar),
      canli: t.canli !== false,
      dock: secenek(t.dock, DOCK, e.dock),
      yazi: secenek(t.yazi, YAZI, e.yazi),
      boy: secenek(t.boy, BOY, e.boy),
      teknik: t.teknik !== false,
      kapanistaSor: t.kapanistaSor !== false,
      soruDili: t.soruDili === 'en' || t.soruDili === 'tr' ? t.soruDili : DIL,
      z: sayi(t.z) ? t.z : 0,
    }
  }
  return k
}
