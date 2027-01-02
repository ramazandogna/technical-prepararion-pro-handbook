import { t } from '@/alan/dil'
import { ag } from './ag'
import { useKayit } from './kayit'
import { git } from './komutlar'
import { haber, oneCikan } from './haber'
import { muzik } from './muzik'
import { bildir, os } from './os'

/** Çentikten ara sıra çıkan küçük öneriler. İşi zaten yapana, başka bir şey açıkken ya da sekme arkadayken çıkmaz. */
interface Oneri {
  id: string
  uygun: () => boolean
  baslik: string
  alt: string
  dugme: { ad: string; is: () => void }
}
const ILK = 2 * 60_000
const ARA = 15 * 60_000
/** Aynı öneri en çok bu kadar gösterilir */
const EN_COK = 2
const ANAHTAR = 'temrin-oneri'

const ONERILER: Oneri[] = [
  {
    id: 'muzik',
    uygun: () => !muzik.sira.length,
    baslik: t('Müzikle çalışmak ister misin?'),
    alt: t('Bir YouTube şarkısı ya da çalma listesi ekle.'),
    dugme: { ad: t('Müziği aç'), is: () => (muzik.acik = true) },
  },
  {
    id: 'liste',
    uygun: () => !useKayit().liste.length,
    baslik: t('Kendi listeni kurabilirsin'),
    alt: t('Kitaplık’ta soruların yanındaki artıya bas.'),
    dugme: { ad: t('Kitaplık'), is: () => git('/kitaplik') },
  },
  {
    id: 'haber',
    uygun: () => haber.liste.length > 0,
    baslik: t('Yeni haberler var'),
    get alt() {
      return oneCikan(haber.liste, 1)[0]?.baslik ?? ''
    },
    dugme: { ad: t('Haberler'), is: () => git('/haberler') },
  },
  {
    id: 'esitle',
    uygun: () => !useKayit().kod && useKayit().gecerli.length > 4,
    baslik: t('Mühürlerin yalnızca bu cihazda'),
    alt: t('Bir şifre belirle, telefonunda da sürsün.'),
    dugme: { ad: t('Eşitleme'), is: () => git('/ayarlar/kimlik') },
  },
]
function sayilar(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(ANAHTAR) ?? '{}') as Record<string, number>
  } catch {
    return {}
  }
}
function goster() {
  const mesgul = document.hidden || !os.hazir || os.kapali || os.kurulum || os.rehber !== null || ag.kopuk
  if (mesgul || os.bildirim || os.iletisim || os.arama || os.sayfa || os.menu || !useKayit().kurulu) return
  const n = sayilar()
  const o = ONERILER.filter((x) => (n[x.id] ?? 0) < EN_COK && x.uygun()).sort((a, b) => (n[a.id] ?? 0) - (n[b.id] ?? 0))[0]
  if (!o) return
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify({ ...n, [o.id]: (n[o.id] ?? 0) + 1 }))
  } catch {
    // Saklanamazsa her açılışta yeniden çıkardı, hiç göstermemek daha iyi
    return
  }
  bildir(o.baslik, o.alt, o.dugme)
}
export function onerileriBaslat() {
  let z = setTimeout(function don() {
    goster()
    z = setTimeout(don, ARA)
  }, ILK)
  return () => clearTimeout(z)
}
