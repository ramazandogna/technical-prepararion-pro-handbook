import type { UygulamaId } from './simgeler'

export const UYGULAMALAR: { id: UygulamaId; ad: string; yol: string }[] = [
  { id: 'masa', ad: 'Masaüstü', yol: '/' },
  { id: 'calis', ad: 'Çalışma', yol: '/calis' },
  { id: 'yol', ad: 'Yollar', yol: '/yollar' },
  { id: 'kitap', ad: 'Kitaplık', yol: '/kitaplik' },
  { id: 'not', ad: 'Notlar', yol: '/notlar' },
  { id: 'gecmis', ad: 'Geçmiş', yol: '/gecmis' },
  { id: 'ayar', ad: 'Ayarlar', yol: '/ayarlar' },
]
export const uygulama = (id: UygulamaId) => UYGULAMALAR.find((u) => u.id === id)!

/** "Nasıl çalışıyor?" şeridi: her ekranın teknik kararı ve nedeni */
export const TEKNIK: Partial<Record<UygulamaId, [string, string, string]>> = {
  calis: [
    'Her sorunun sayfası yayına çıkmadan üretilir (SSG), açılınca yalnızca o sorunun dosyası iner.',
    'Notun, çizimin, kodun ve mührün tarayıcıda yazılır (CSR).',
    'İçerik herkese aynı, yazdıkların sana özel. İkisi ayrı durunca sayfa beklemez.',
  ],
  yol: [
    'Beş hazır yolun kuralları uygulamayla gelir.',
    'Ağırlıklarına göre duraklar cihazında kurulur ve kaydedilir (CSR).',
    'Kayıtlı yol sen “Kaydet” demeden değişmez, yarın aynı yerden sürer.',
  ],
  kitap: [
    'Başlık listesi derlemede çıkarılır, sorunun gövdesi listede yoktur.',
    'Arama ve süzme cihazında yapılır (CSR).',
    'Sunucuya sormadığı için her harfte anında süzer.',
  ],
  not: [
    'Ekran kabuğu hazır gelir.',
    'Notlar cihazında durur (CSR), kod varsa şifrelenip taşınır.',
    'Not sana özel olduğu için sunucuda sayfası yoktur.',
  ],
  gecmis: [
    'Ekran kabuğu hazır gelir.',
    'Takvim mühürlerinden hesaplanır (CSR): kolay 2, orta 3, zor 5 puan.',
    'Seri ve puan ayrıca saklanmaz, hep mühürlerle tutarlı kalır.',
  ],
  ayar: [
    'Renk paletleri rei-kit paketinden gelir.',
    'Seçimin cihazında saklanır (CSR).',
    'Renkler tek yerden değiştiği için sayfa yeniden yüklenmez.',
  ],
}
