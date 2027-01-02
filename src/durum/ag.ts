import { reactive } from 'vue'
import { t } from '@/alan/dil'
import { useKayit } from './kayit'
import { bildirAg, os } from './os'

/** İnternet bağlantısı. Koparsa çentik büyükçe haber verir, sonra bağlantı gelene dek küçük bir işaret taşır. */
export const ag = reactive({ kopuk: !navigator.onLine })
function koptu() {
  ag.kopuk = true
  bildirAg(
    'kopuk',
    t('İnternet bağlantısı kayboldu'),
    useKayit().kod
      ? t('Çalışmaya devam et. Değişikliklerin bu tarayıcıya kaydediliyor, bağlantı gelince öbür cihazlarına da gidecek.')
      : t('Çalışmaya devam et. Değişikliklerin bu tarayıcıya kaydediliyor.'),
  )
}
function geldi() {
  if (!ag.kopuk) return
  ag.kopuk = false
  bildirAg(
    'geldi',
    t('Bağlantı geri geldi'),
    useKayit().kod ? t('Bekleyen değişikliklerin şimdi eşitleniyor.') : t('Kaldığın yerden devam.'),
  )
}
export function agiIzle() {
  addEventListener('offline', koptu)
  addEventListener('online', geldi)
  if (ag.kopuk && os.hazir) koptu()
}
/** Uygulama ve bütün sorular tarayıcıda saklanır, bağlantı olmadan da açılır */
export function cevrimdisiHazirla() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const tasarruf = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
  navigator.serviceWorker
    .register(`${import.meta.env.BASE_URL}sw.js`)
    .then(() => navigator.serviceWorker.ready)
    .then((r) => {
      if (!tasarruf) r.active?.postMessage('paket')
    })
    .catch(() => null)
}
