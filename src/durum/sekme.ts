import { soru } from '@/alan/sorular'
import { t } from '@/alan/dil'
import { useKayit } from './kayit'
import { konum, os } from './os'

/** Başka sekmeye geçilince başlık geri çağırır, dönünce eskisi gelir. Ne yazacağı o anki duruma bağlıdır. */
export function sekmeBasliginiIzle() {
  const s = useKayit()
  let eski = ''
  function cagri() {
    const q = soru(konum.soru)
    if (q && !s.ogrenildi(q.id) && location.pathname.includes('/soru/'))
      return konum.acik ? t('Mührün hazır, basmaya gel') : t('Cevabın yarım kaldı…')
    if (s.seri && !s.bugunku.length) return t('{0} günlük serin seni bekliyor', s.seri)
    if (s.bugunku.length) return t('Bir soru daha? Isınmıştın')
    return t('Bir soru, beş dakika. Bekliyorum')
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (!s.kurulu || os.kapali) return
      eski = document.title
      document.title = `⏳ ${cagri()}`
    } else if (eski) {
      document.title = eski
      eski = ''
    }
  })
}
