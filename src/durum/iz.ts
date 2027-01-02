import { t } from '@/alan/dil'
import { computed } from 'vue'
import { useRoute, type RouteLocationNormalizedLoaded } from 'vue-router'
import type { UygulamaId } from '@/alan/simgeler'
import { ORNEK } from '@/alan/ornek'
import { KONU, soru } from '@/alan/sorular'
import { uygulama } from '@/alan/uygulamalar'
import { durakAdi, LISTE, YOL_IDLER, YOLLAR, type YolId } from '@/alan/yollar'
import { AY } from '@/alan/zaman'
import { yonlendirici } from '@/yonlendirici'
import { useKayit } from './kayit'
import { konum, os } from './os'

/** Pencerenin altındaki yol: Ramazan / Kitaplık / React / soru. Her basamak tıklanır, geri bir üst basamağa çıkar. */
export interface Basamak {
  ad: string
  yol: string
  simge?: UygulamaId
}
export const AYAR_BOLUM = {
  kimlik: t('Kimlik ve eşitleme'),
  dil: t('Dil'),
  gorunum: t('Görünüm'),
  davranis: t('Davranış#ayar'),
  veri: t('Verilerim'),
  surumler: t('Sürümler'),
  hakkinda: t('Hakkında'),
}
/** Süzgeçle açılan kitabın adı */
export const HEPSI = 'hepsi'

/** Adresteki yol: hazır yol, kendi listesi ya da hiçbiri */
export function yolPlani(ad: string) {
  const s = useKayit()
  return ad === LISTE ? s.listePlani : YOL_IDLER.includes(ad as YolId) ? s.plan(ad as YolId) : null
}
export const yolunAdi = (ad: string) => (ad === LISTE ? t('Kendi listem') : YOLLAR[ad as YolId].ad)

/** Masaüstünden ya da doğrudan bağlantıdan açılan sorunun ait olduğu yer */
export function soruYeri(id: string): string {
  const s = useKayit()
  const no = s.aktif?.duraklar.findIndex((d) => d.ids.includes(id)) ?? -1
  if (no < 0) return `/kitaplik/${soru(id)?.konu ?? ''}`
  return s.k.tercih.serbest ? `/yollar/${LISTE}` : `/yollar/${s.k.tercih.aktif}/${no + 1}`
}

function ekranIzi(r: Pick<RouteLocationNormalizedLoaded, 'meta' | 'params' | 'query' | 'fullPath'>): Basamak[] {
  const id = r.meta.uygulama ?? 'masa'
  if (id === 'masa') return []
  const p = (k: string) => String(r.params[k] ?? '')
  const kok: Basamak = { ad: uygulama(id).ad, yol: uygulama(id).yol, simge: id }
  switch (id) {
    case 'kitap': {
      const konu = p('konu')
      if (konu in KONU) return [kok, { ad: KONU[konu]!, yol: r.fullPath }]
      if (konu || Object.keys(r.query).length)
        return [kok, { ad: r.query.ara ? `“${String(r.query.ara)}”` : t('Bütün sorular'), yol: r.fullPath }]
      return [kok]
    }
    case 'yol': {
      const plan = yolPlani(p('yol'))
      if (!plan && p('yol') !== LISTE) return [kok]
      const d = plan?.duraklar[Number(p('durak')) - 1]
      const y = { ad: yolunAdi(p('yol')), yol: `/yollar/${p('yol')}` }
      return d && p('durak') ? [kok, y, { ad: durakAdi(d), yol: r.fullPath }] : [kok, y]
    }
    case 'not':
      return soru(p('id')) ? [kok, { ad: soru(p('id'))!.baslik, yol: r.fullPath }] : [kok]
    case 'gecmis': {
      const [, ay, gun] = p('gun').split('-').map(Number)
      return gun ? [kok, { ad: `${gun} ${AY[ay! - 1]}`, yol: r.fullPath }] : [kok]
    }
    case 'haber':
      return [kok]
    case 'ayar': {
      const b = p('bolum') as keyof typeof AYAR_BOLUM
      return b in AYAR_BOLUM ? [kok, { ad: AYAR_BOLUM[b], yol: r.fullPath }] : [kok]
    }
    case 'calis': {
      const q = soru(p('id'))
      if (!q) return []
      if (q.id === ORNEK && !konum.nereden?.startsWith('/notlar'))
        return [
          { ad: t('Öğretici'), yol: '/' },
          { ad: q.baslik, yol: r.fullPath },
        ]
      const ust = ekranIzi(yonlendirici.resolve(konum.nereden ?? soruYeri(q.id)))
      // Notun sayfası ile sorusu aynı adı taşır
      return [...ust, { ad: ust.at(-1)?.ad === q.baslik ? t('Soru') : q.baslik, yol: r.fullPath }]
    }
  }
}

export function useIz() {
  const s = useKayit()
  const r = useRoute()
  const iz = computed<Basamak[]>(() => [{ ad: s.k.tercih.ad || t('Masaüstü'), yol: '/', simge: 'masa' }, ...ekranIzi(r)])
  const ust = computed(() => iz.value.at(-2) ?? iz.value[0]!)
  function git(b: Basamak) {
    os.geri = true
    // Az önce oradan gelindiyse tarayıcı geçmişi de geri sarılır, üst üste birikmez
    if (history.state?.back === b.yol) yonlendirici.back()
    else void yonlendirici.push(b.yol)
  }
  // Yönlendirici önce geçmişi yazar, sonra adresi değiştirir: adrese bağlanınca güncel değer okunur
  const ileriVar = computed(() => !!r.fullPath && !!history.state?.forward)
  function ileri() {
    os.geri = true
    yonlendirici.forward()
  }
  return { iz, ust, git, geri: () => git(ust.value), ileri, ileriVar }
}
