import { t } from '@/alan/dil'
import { bildir, konum, os, sor } from './os'
import { useKayit } from './kayit'
import { SORULAR } from '@/alan/sorular'
import { YOLLAR } from '@/alan/yollar'
import { yonlendirici } from '@/yonlendirici'

/** Menü, dock, arama ve düğmelerin ortak komutları */
export const git = (yol: string) => {
  os.menu = null
  void yonlendirici.push(yol)
}
export const masayaDon = (kucult = false) => {
  os.kucultulen = kucult ? (yonlendirici.currentRoute.value.meta.uygulama ?? null) : null
  os.tamEkran = false
  git('/')
}
/** Yarım kalan soru yolun üstündeyse oradan, değilse yolun sıradaki adımından sürer. */
export function devamYolu(): string {
  const s = useKayit()
  const p = s.aktif
  const yarim = konum.soru
  // Kendi seçen için yarım kalan her soru önceliklidir
  if (s.k.tercih.serbest && yarim && !s.ogrenildi(yarim)) return `/soru/${yarim}`
  if (p && yarim && s.adimlar(p).includes(yarim) && !s.bittiMi(p, yarim)) return `/soru/${yarim}`
  if (s.aktifSirada) return `/soru/${s.aktifSirada}`
  if (s.k.tercih.serbest) return '/kitaplik'
  return p || !yarim ? '/yollar' : `/soru/${yarim}`
}
/** Henüz öğrenilmemiş bir soru açar, konu verilirse o konudan */
export function rastgele(konu = '') {
  const s = useKayit()
  const l = SORULAR.filter((q) => (!konu || q.konu === konu) && !s.ogrenildi(q.id) && q.id !== konum.soru)
  const q = l[Math.floor(Math.random() * l.length)]
  git(q ? `/soru/${q.id}` : '/kitaplik')
}
export function listeyeKoy(id: string) {
  const s = useKayit()
  s.listeDegistir(id)
  if (!s.k.liste[id]?.var) return bildir(t('Listenden çıkarıldı'))
  bildir(
    t('Listene eklendi'),
    t('Listende {0} soru var.', s.liste.length),
    s.k.tercih.serbest ? undefined : { ad: t('Listemle çalış'), is: listeyleCalis },
  )
}
export function listeyleCalis() {
  useKayit().serbestSec()
  bildir(t('Kendi listenle çalışıyorsun'), t('Yolların duruyor, istediğinde dönersin.'), { ad: t('Masaüstü'), is: () => git('/') })
}
export function devamEt() {
  const s = useKayit()
  if (s.k.tercih.durdu) s.tercih({ durdu: false })
  git(devamYolu())
}
export function kurulumuAc() {
  os.kurulum = true
  git('/')
}
export function duraklat() {
  useKayit().tercih({ durdu: true })
  bildir(t('Yol duraklatıldı'), t('Serin ve mühürlerin yerinde.'))
}
export function teknikKapat() {
  useKayit().tercih({ teknik: false })
  bildir(t('“Nasıl çalışıyor?” kapandı'), t('Yeniden açmak için Ayarlar, Davranış bölümünü kullan.'), {
    ad: t('Ayarları aç'),
    is: () => git('/ayarlar/davranis'),
  })
}
export function yolAdi() {
  const { aktif: a, serbest } = useKayit().k.tercih
  return serbest ? t('Kendi listem') : a ? YOLLAR[a].ad : ''
}
export function kapat() {
  const s = useKayit()
  const son = () => {
    s.hemenYaz()
    os.kapali = true
  }
  const n = s.bugunku.length
  os.menu = null
  sor({
    baslik: 'Temrin’i kapatmak istiyor musun?',
    metin: t(
      '{0} Yazdıkların kayıtlı, açınca kaldığın yerden sürer.',
      n ? t('Bugün {0} mühür bastın.', n) : t('Bugün henüz mühür basmadın.'),
    ),
    secimler: [{ ad: t('Vazgeç') }, { ad: t('Kapat'), tur: 'ana', is: son }],
    geriSayim: { saniye: 30, is: son },
  })
}
export async function kopyala(metin: string, mesaj: string) {
  try {
    await navigator.clipboard.writeText(metin)
    bildir(mesaj)
  } catch {
    bildir(t('Kopyalanamadı'), t('Tarayıcı izin vermedi.'))
  }
}
