import { t } from '@/alan/dil'
import type { UygulamaId } from './simgeler'

export const UYGULAMALAR: { id: UygulamaId; ad: string; yol: string }[] = [
  { id: 'masa', ad: t('Masaüstü'), yol: '/' },
  { id: 'calis', ad: t('Çalışma'), yol: '/calis' },
  { id: 'yol', ad: t('Yollar'), yol: '/yollar' },
  { id: 'kitap', ad: t('Kitaplık'), yol: '/kitaplik' },
  { id: 'not', ad: t('Notlar'), yol: '/notlar' },
  { id: 'gecmis', ad: t('Geçmiş'), yol: '/gecmis' },
  { id: 'haber', ad: t('Haberler'), yol: '/haberler' },
  { id: 'ayar', ad: t('Ayarlar'), yol: '/ayarlar' },
]
export const uygulama = (id: UygulamaId) => UYGULAMALAR.find((u) => u.id === id)!

/** "Nasıl çalışıyor?" şeridi: her ekranın teknik kararı ve nedeni */
export const TEKNIK: Partial<Record<UygulamaId, [string, string, string]>> = {
  calis: [
    t('Her sorunun sayfası yayına çıkmadan üretilir (SSG), açılınca yalnızca o sorunun dosyası iner.'),
    t('Notun, çizimin, kodun ve mührün tarayıcıda yazılır (CSR).'),
    t('İçerik herkese aynı, yazdıkların sana özel. İkisi ayrı durunca sayfa beklemez.'),
  ],
  yol: [
    t('Beş hazır yolun kuralları uygulamayla gelir.'),
    t('Ağırlıklarına göre duraklar cihazında kurulur ve kaydedilir (CSR).'),
    t('Kayıtlı yol sen “Kaydet” demeden değişmez, yarın aynı yerden sürer.'),
  ],
  kitap: [
    t('Başlık listesi derlemede çıkarılır, sorunun gövdesi listede yoktur.'),
    t('Arama ve süzme cihazında yapılır (CSR).'),
    t('Sunucuya sormadığı için her harfte anında süzer.'),
  ],
  not: [
    t('Ekran kabuğu hazır gelir.'),
    t('Notlar cihazında durur (CSR), kod varsa şifrelenip taşınır.'),
    t('Not sana özel olduğu için sunucuda sayfası yoktur.'),
  ],
  gecmis: [
    t('Ekran kabuğu hazır gelir.'),
    t('Takvim mühürlerinden hesaplanır (CSR): kolay 2, orta 3, zor 5 puan.'),
    t('Seri ve puan ayrıca saklanmaz, hep mühürlerle tutarlı kalır.'),
  ],
  haber: [
    t('Kaynakları altı saatte bir Rust ile yazılmış bir toplayıcı okur, açık kaynak bir model Türkçeye çevirir.'),
    t('Dosya tarayıcına iner ve saklanır, süzgeç cihazında çalışır (CSR).'),
    t('Yeni haber için site yeniden yayınlanmaz, bağlantı yoksa son liste görünür.'),
  ],
  ayar: [
    t('Renk paletleri rei-kit paketinden gelir.'),
    t('Seçimin cihazında saklanır (CSR).'),
    t('Renkler tek yerden değiştiği için sayfa yeniden yüklenmez.'),
  ],
}
