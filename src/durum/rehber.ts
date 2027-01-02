import { t } from '@/alan/dil'
import { watch } from 'vue'
import { ORNEK, ORNEK_NOT } from '@/alan/ornek'
import { yonlendirici } from '@/yonlendirici'
import { useKayit } from './kayit'
import { git } from './komutlar'
import { bildir, konum, os } from './os'

/**
 * Öğretici: gerçek ekranların üstünde, örnek bir soruyla. Kullanıcı adımı kendi yapınca ilerler.
 * Örnek sorunun mührü yalnızca öğretici açıkken sayılır, kapanınca ilerlemeye karışmaz.
 */
interface RehberAdimi {
  baslik: string
  metin: string
  /** aydınlatılacak yer, ilk bulunan alınır. Yoksa kart ortada durur */
  hedef?: string[]
  /** adımın geçtiği ekran, başka yere gidilirse düğme buraya döndürür */
  yer?: string
  /** kullanıcı bunu yapınca kendiliğinden geçer */
  oldu?: () => boolean
  dugme?: string
}
const ORNEK_YOL = `/soru/${ORNEK}`
const yolda = (y: string) => yonlendirici.currentRoute.value.path.startsWith(y)
export function rehberAdimlari(): RehberAdimi[] {
  const s = useKayit()
  const y = s.k.tercih.aktif ?? 'ffs'
  const muhurlu = () => s.sonMuhur.has(ORNEK)
  return [
    {
      baslik: t('Hoş geldin{0}', s.k.tercih.ad ? `, ${s.k.tercih.ad}` : ''),
      metin: t('Sana iki dakikada nasıl çalışıldığını göstereyim. Örnek bir soruyu birlikte çözeceğiz.'),
      dugme: t('Başlayalım'),
    },
    {
      baslik: t('Bu senin yolun'),
      metin: t('Her durak bir konu. Noktalar sorular: yeşil kolay, sarı orta, kırmızı zor. Durağa dokununca soruları açılır.'),
      hedef: ['.durak.simdi', '.durak'],
      yer: `/yollar/${y}`,
    },
    {
      baslik: t('Kitaplıkta ise her kitap bir konu'),
      metin: t('Yol izlemek zorunda değilsin. Kitabı açıp istediğin soruyu seçebilir, artıyla listene ekleyebilirsin.'),
      hedef: ['.raf'],
      yer: '/kitaplik',
      dugme: t('Örnek soruyu aç'),
    },
    {
      baslik: t('Önce soruyu oku'),
      metin: t('Üstteki beş adım hep sırada ne olduğunu söyler. Rengi sorunun zorluğudur.'),
      hedef: ['.s-adimlar'],
      yer: ORNEK_YOL,
    },
    {
      baslik: t('Cevabını sen yaz'),
      metin: t('Örnek not burada hazır. Altına bir cümle de sen ekle. İstersen çizebilir ya da kod yazabilirsin.'),
      hedef: ['.cevaplar', '.cevabin'],
      yer: ORNEK_YOL,
      oldu: () => !!s.k.notlar[ORNEK]?.h && s.k.notlar[ORNEK].h !== ORNEK_NOT,
      dugme: t('Geç'),
    },
    {
      baslik: t('Takılırsan ipucu al'),
      metin: t('İpuçları cevabı söylemez, yolu gösterir. Birini aç.'),
      hedef: ['.eylem'],
      yer: ORNEK_YOL,
      oldu: () => konum.ipucu > 0,
    },
    {
      baslik: t('Cevabın kilidini aç'),
      metin: t('Düğmeye bas, beş saniye bekle, sonra onayla. Bekleme, hemen bakmadan bir daha düşünesin diye var.'),
      hedef: ['.kilit'],
      yer: ORNEK_YOL,
      oldu: () => konum.acik || muhurlu(),
    },
    {
      baslik: t('Öğrendiysen mührü bas'),
      metin: t('Kimse not vermez, kararı sen verirsin. Mühür bastığın soru öğrenilmiş sayılır.'),
      hedef: ['.son-dugmeler'],
      yer: ORNEK_YOL,
      oldu: muhurlu,
    },
    {
      baslik: t('Nerede olduğun burada yazar'),
      metin: os.dar
        ? t('Sol üstteki düğme seni geldiğin yere döndürür, nereye döneceği üstünde yazar.')
        : t('Yolun sol altta durur, her adına dokunabilirsin. Geri ve ileri okları pencerenin sol üstündedir.'),
      hedef: ['.yer', '.gezinti'],
      yer: ORNEK_YOL,
    },
    {
      baslik: t('Günün burada birikir'),
      metin: t('Bastığın her mühür takvime, puana ve serine işlenir. Az önceki de burada.'),
      hedef: ['.akis', '.gun'],
      yer: '/gecmis',
    },
    {
      baslik: t('Hazırsın'),
      metin: os.dar
        ? t('Örnek mühür ilerlemene sayılmaz, ilk gerçek mühür seni bekliyor. Bu turu Menü’den yine açabilirsin.')
        : t('Örnek mühür ilerlemene sayılmaz, ilk gerçek mühür seni bekliyor. Bu turu Temrin menüsünden yine açabilirsin.'),
      yer: '/',
      dugme: t('Bitir'),
    },
  ]
}
export function rehberAc() {
  const s = useKayit()
  // Örnek soru her turda baştan başlar
  while (s.sonMuhur.has(ORNEK)) s.muhurGeriAl(ORNEK)
  if (!s.k.notlar[ORNEK]?.h) s.notYaz(ORNEK, ORNEK_NOT)
  Object.assign(konum, { soru: ORNEK, ipucu: 0, acik: false })
  konum.arac.not = true
  os.menu = null
  os.rehber = 0
}
export function rehberKapat(bildirim = true) {
  os.rehber = null
  // Yarım kalan soru olarak örnek kalmasın
  if (konum.soru === ORNEK && !yolda(ORNEK_YOL)) Object.assign(konum, { soru: null, ipucu: 0, acik: false })
  if (bildirim)
    bildir(t('Öğretici kapandı'), os.dar ? t('Menü’den istediğinde yeniden açarsın.') : t('Temrin menüsünden istediğinde yeniden açarsın.'))
}
export const rehberDegis = () => (os.rehber === null ? rehberAc() : rehberKapat())
export function rehberIleri() {
  const l = rehberAdimlari()
  const n = (os.rehber ?? 0) + 1
  if (n >= l.length) return rehberKapat(false)
  os.rehber = n
  const { yer } = l[n]!
  if (yer && yonlendirici.currentRoute.value.path !== yer) git(yer)
}
/** Adımın işi yapıldıysa kısa bir beklemeyle geçer, kullanıcı ne olduğunu görsün */
export function rehberIzle() {
  let z: ReturnType<typeof setTimeout> | undefined
  return watch(
    () => os.rehber !== null && !!rehberAdimlari()[os.rehber]?.oldu?.(),
    (oldu) => {
      clearTimeout(z)
      const n = os.rehber
      if (oldu) z = setTimeout(() => os.rehber === n && rehberIleri(), 1400)
    },
    { immediate: true },
  )
}
