import { t } from '@/alan/dil'
import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'
import { indir, kodDuzelt, kodUret, sifredenKod, yukle, EN_AZ_KOD } from '@/alan/esitleme'
import { eskidenCevir, eskiVeriOku } from '@/alan/goc'
import { birlestir, bosKayit, kayitOku, type Kayit, type Muhur, type Plan, type Tercih } from '@/alan/kayit'
import { ORNEK, ORNEK_NOT } from '@/alan/ornek'
import { PUAN, soru } from '@/alan/sorular'
import { hazirSeviyeler, LISTE, yolKur, type Seviyeler, type YolId } from '@/alan/yollar'
import { gunAnahtari, hafta, seriHesapla } from '@/alan/zaman'
import { bildir, os } from './os'

const ANAHTAR = 'temrin'
const KOD = 'temrin-kod'
const GOC = 'temrin-goc'
const depo = {
  al(k: string) {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  yaz(k: string, v: string | null) {
    try {
      if (v === null) localStorage.removeItem(k)
      else localStorage.setItem(k, v)
      return true
    } catch {
      return false
    }
  },
}
const cozumle = (s: string | null) => {
  try {
    return s ? kayitOku(JSON.parse(s)) : null
  } catch {
    return null
  }
}

export const useKayit = defineStore('kayit', () => {
  const k = reactive<Kayit>(bosKayit())
  const bugun = ref(new Date())
  /** Aynı veriyi yeniden koymaz, yoksa izleyici kendini tetikler */
  const koy = (y: Kayit) => {
    if (JSON.stringify(y) !== JSON.stringify(k)) Object.assign(k, y)
  }

  // ---- hesaplananlar: hepsi mühür listesinden ----
  const muhurlu = computed(() =>
    Object.values(k.muhurler)
      .filter((m) => !m.sil)
      .sort((a, b) => a.t - b.t),
  )
  /** Örnek sorunun mührü yalnızca öğretici sürerken sayılır, böylece ilerleme ekranı boş görünmez */
  const gecerli = computed(() => (os.rehber === null ? muhurlu.value.filter((m) => m.q !== ORNEK) : muhurlu.value))
  const gunler = computed(() => {
    const g = new Map<string, Muhur[]>()
    for (const m of gecerli.value) {
      const a = gunAnahtari(m.t)
      const l = g.get(a)
      if (l) l.push(m)
      else g.set(a, [m])
    }
    return g
  })
  const sonMuhur = computed(() => new Map(muhurlu.value.map((m) => [m.q, m.t])))
  const gun = (a: string) => gunler.value.get(a) ?? []
  const puan = (a: string) => gun(a).reduce((t, m) => t + PUAN[soru(m.q)!.zorluk], 0)
  const seri = computed(() => seriHesapla((a) => gunler.value.has(a), bugun.value))
  const bugunku = computed(() => gun(gunAnahtari(bugun.value)))
  const haftaPuani = computed(() => hafta(bugun.value).reduce((t, d) => t + puan(gunAnahtari(d)), 0))

  // ---- yollar ----
  const hazir = new Map<YolId, Plan>()
  /** Kayıtlı plan, yoksa hazır hali. Okumak hiçbir şeyi kaydetmez. */
  function plan(y: YolId): Plan {
    const p = k.planlar[y]
    if (p) return p
    let h = hazir.get(y)
    if (!h) {
      const sev = hazirSeviyeler(y)
      hazir.set(y, (h = { sev, duraklar: yolKur(y, sev), bas: 0, z: 0 }))
    }
    return h
  }
  const adimlar = (p: Plan) => p.duraklar.flatMap((d) => d.ids)
  const bittiMi = (p: Plan, id: string) => (sonMuhur.value.get(id) ?? -1) >= p.bas
  const biten = (p: Plan) => adimlar(p).filter((i) => bittiMi(p, i)).length
  const yuzde = (p: Plan) => Math.floor((biten(p) / adimlar(p).length) * 100)
  const sirada = (p: Plan) => adimlar(p).find((i) => !bittiMi(p, i))
  /** Seçilen sorular, eklenme sırasıyla. Yol gibi davranır: sıradaki soru ve yüzde buradan da hesaplanır. */
  const liste = computed(() =>
    Object.entries(k.liste)
      .filter(([, n]) => n.var)
      .sort((a, b) => a[1].z - b[1].z)
      .map(([id]) => id),
  )
  const listePlani = computed<Plan | null>(() =>
    liste.value.length ? { sev: {}, duraklar: [{ konu: LISTE, ids: liste.value }], bas: 0, z: 0 } : null,
  )
  const aktif = computed(() => (k.tercih.serbest ? listePlani.value : k.tercih.aktif ? plan(k.tercih.aktif) : null))
  const kurulu = computed(() => !!k.tercih.ad && (k.tercih.serbest || !!k.tercih.aktif))
  const aktifSirada = computed(() => aktif.value && sirada(aktif.value))
  /** Soru öğrenildiyse mühür zamanı. Yürünen yoldaki soru, yol baştan başladıysa yeniden açılır. */
  function ogrenildi(id: string): number | null {
    const t = sonMuhur.value.get(id) ?? null
    const p = aktif.value
    return p && t !== null && t < p.bas && adimlar(p).includes(id) ? null : t
  }

  // ---- değişiklikler ----
  const tercih = (d: Partial<Omit<Tercih, 'z'>>) => Object.assign(k.tercih, d, { z: Date.now() })
  function muhurle(q: string) {
    const t = Date.now()
    k.muhurler[`${q}@${t}`] = { q, t }
    bugun.value = new Date()
  }
  function muhurGeriAl(q: string) {
    const t = sonMuhur.value.get(q)
    const m = t !== undefined && k.muhurler[`${q}@${t}`]
    if (m) m.sil = Date.now()
  }
  const notYaz = (q: string, h: string) => (k.notlar[q] = { h, z: Date.now() })
  const kodYaz = (q: string, dil: string, metin: string) =>
    (k.kodlar[q] = { d: dil, k: { ...k.kodlar[q]?.k, [dil]: metin }, z: Date.now() })
  function planKaydet(y: YolId, sev: Seviyeler) {
    const p = plan(y)
    k.planlar[y] = { sev, duraklar: yolKur(y, sev, new Set(adimlar(p).filter((i) => bittiMi(p, i)))), bas: p.bas, z: Date.now() }
  }
  function yolSec(y: YolId) {
    // Seçilen yol dondurulur: içerik güncellense bile adımları değişmez
    if (!k.planlar[y]) k.planlar[y] = { ...plan(y), z: Date.now() }
    tercih({ aktif: y, serbest: false, durdu: false })
  }
  const serbestSec = () => tercih({ serbest: true, durdu: false })
  const listeDegistir = (id: string) => (k.liste[id] = { var: !k.liste[id]?.var, z: Date.now() })
  const bastanBaslat = (y: YolId) => (k.planlar[y] = { ...plan(y), bas: Date.now(), z: Date.now() })

  // ---- cihazda saklama ----
  let zaman: ReturnType<typeof setTimeout> | undefined
  let dolu = false
  let yazilan = ''
  function hemenYaz() {
    clearTimeout(zaman)
    zaman = undefined
    const s = JSON.stringify(k)
    if (s === yazilan) return
    if (depo.yaz(ANAHTAR, s)) {
      yazilan = s
      dolu = false
    } else if (!dolu) {
      dolu = true
      bildir(t('Kaydedilemedi'), t('Tarayıcının deposu dolu ya da kapalı. Ayarlar, Verilerim bölümünden yedek al.'))
    }
  }

  // ---- eşitleme ----
  const kod = ref<string | null>(depo.al(KOD))
  const esit = reactive({ durum: 'bos' as 'bos' | 'suruyor' | 'hata', hata: '', son: null as number | null })
  let esitZaman: ReturnType<typeof setTimeout> | undefined
  let suren: Promise<void> | null = null
  let gonderilen = ''
  async function birTur() {
    const c = kod.value
    if (!c) return
    esit.durum = 'suruyor'
    try {
      const uzak = await indir(c, false)
      if (kod.value !== c) return
      if (uzak) koy(birlestir(k, uzak))
      const s = JSON.stringify(k)
      if (s !== gonderilen && (!uzak || JSON.stringify(uzak) !== s)) await yukle(c, JSON.parse(s) as Kayit)
      gonderilen = s
      Object.assign(esit, { durum: 'bos', hata: '', son: Date.now() })
    } catch (e) {
      Object.assign(esit, { durum: 'hata', hata: e instanceof Error ? e.message : String(e) })
      esitZaman = setTimeout(esitle, 60_000)
    }
  }
  function esitle(): Promise<void> {
    clearTimeout(esitZaman)
    return (suren ??= birTur().finally(() => {
      suren = null
      // Gönderim sürerken yazılanlar sonraki tura kalır
      if (kod.value && esit.durum === 'bos' && JSON.stringify(k) !== gonderilen) esitZaman = setTimeout(esitle, 3000)
    }))
  }
  async function kodAl() {
    kod.value = kodUret(k.tercih.ad || 'TEMRIN')
    gonderilen = ''
    depo.yaz(KOD, kod.value)
    await esitle()
  }
  function bagla(c: string, uzak: Kayit | null) {
    // Kurulum bitmeden bağlanan cihazda öbür cihazın adı, yolu ve görünümü geçerli olsun
    if (!kurulu.value) k.tercih.z = 0
    if (uzak) koy(birlestir(k, uzak))
    kod.value = c
    gonderilen = ''
    depo.yaz(KOD, c)
    return esitle()
  }
  /** Bu ad ve şifreyle daha önce kayıt açılmış mı */
  const sifreyeBak = (ad: string, sifre: string) => indir(sifredenKod(ad, sifre), false)
  const sifreyleBagla = (ad: string, sifre: string, uzak: Kayit | null) => bagla(sifredenKod(ad, sifre), uzak)
  /** Başka cihazın kodunu bağlar. Kopya yoksa kod yanlış demektir, sessizce yeni kopya açmaz. */
  async function kodBagla(ham: string) {
    const c = kodDuzelt(ham)
    if (c.length < EN_AZ_KOD) throw new Error(t('Kod en az {0} karakter olmalı.', EN_AZ_KOD))
    const uzak = await indir(c, true)
    if (!uzak) throw new Error(t('Bu kodla kayıtlı bir kopya yok. Kodu kontrol et.'))
    await bagla(c, uzak)
  }
  function kodAyir() {
    clearTimeout(esitZaman)
    kod.value = null
    depo.yaz(KOD, null)
    Object.assign(esit, { durum: 'bos', hata: '', son: null })
  }

  // ---- yedek ----
  const yedek = () => JSON.stringify({ app: 'temrin', kayit: k })
  /** Temrin yedeği, not dosyası ya da eski Interview OS yedeği yükler, hepsini birleştirir. */
  function yedekYukle(metin: string): number {
    const v = JSON.parse(metin) as Record<string, unknown>
    let gelen: Kayit | null = null
    if (v.app === 'temrin') gelen = kayitOku(v.kayit)
    else if (v.app === 'interview-os') gelen = eskidenCevir(v)
    else if (v.app === 'temrin-not' && typeof v.notlar === 'object' && v.notlar) {
      const z = Date.now()
      gelen = kayitOku({
        v: 1,
        notlar: Object.fromEntries(
          Object.entries(v.notlar).map(([q, h]) => {
            const var_ = k.notlar[q]?.h ?? ''
            return [q, { h: !var_ ? h : var_.includes(String(h)) ? var_ : `${var_}<br><br>${h}`, z }]
          }),
        ),
      })
    }
    if (!gelen) throw new Error('biçim')
    koy(birlestir(k, gelen))
    return Object.keys(gelen.muhurler).length + Object.keys(gelen.notlar).length
  }
  async function hepsiniSil() {
    kodAyir()
    clearTimeout(zaman)
    koy(bosKayit())
    hemenYaz()
    for (const a of [ANAHTAR, 'temrin-konum']) depo.yaz(a, null)
    const { cizimleriSil } = await import('./cizim')
    await cizimleriSil()
  }

  /** Açılışta bir kez. Taşınan eski kayıt sayısını döner. */
  async function ac(): Promise<number> {
    const var_ = cozumle(depo.al(ANAHTAR))
    if (var_) koy(var_)
    let tasinan = 0
    if (!depo.al(GOC)) {
      const eski = await eskiVeriOku()
      if (eski) {
        const c = eskidenCevir(eski)
        tasinan = Object.keys(c.muhurler).length + Object.keys(c.notlar).length
        koy(birlestir(k, c))
      }
      depo.yaz(GOC, '1')
    }
    // z en eski: kullanıcının değiştirdiği ya da sildiği örnek not geri gelmez
    k.notlar[ORNEK] ??= { h: ORNEK_NOT, z: 1 }
    watch(
      k,
      () => {
        zaman ??= setTimeout(hemenYaz, 200)
        if (kod.value && !suren) {
          clearTimeout(esitZaman)
          esitZaman = setTimeout(esitle, 3000)
        }
      },
      { deep: true },
    )
    if (tasinan) hemenYaz()
    addEventListener('pagehide', hemenYaz)
    addEventListener('online', () => void esitle())
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) hemenYaz()
      else bugun.value = new Date()
      void esitle()
    })
    // Öbür sekmedeki değişiklik buraya da gelsin
    addEventListener('storage', (e) => {
      const y = e.key === ANAHTAR ? cozumle(e.newValue) : null
      if (y) koy(birlestir(k, y))
    })
    setInterval(() => {
      if (gunAnahtari(bugun.value) !== gunAnahtari(Date.now())) bugun.value = new Date()
    }, 30_000)
    void esitle()
    return tasinan
  }

  return {
    k,
    bugun,
    gecerli,
    gunler,
    gun,
    puan,
    seri,
    bugunku,
    haftaPuani,
    sonMuhur,
    plan,
    adimlar,
    bittiMi,
    biten,
    yuzde,
    sirada,
    aktif,
    aktifSirada,
    liste,
    listePlani,
    listeDegistir,
    serbestSec,
    kurulu,
    sifreyeBak,
    sifreyleBagla,
    ogrenildi,
    tercih,
    muhurle,
    muhurGeriAl,
    notYaz,
    kodYaz,
    planKaydet,
    yolSec,
    bastanBaslat,
    kod,
    esit,
    esitle,
    kodAl,
    kodBagla,
    kodAyir,
    yedek,
    yedekYukle,
    hepsiniSil,
    ac,
    hemenYaz,
  }
})
