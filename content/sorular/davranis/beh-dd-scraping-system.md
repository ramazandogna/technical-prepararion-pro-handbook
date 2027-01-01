---
id: beh-dd-scraping-system
baslik: Kurduğun scraping sisteminde bir iş yarıda kalınca ne oluyordu?
soru_en: Tell me about the automated scraping system. How were jobs scheduled, what happened when something failed halfway, and how did matching over thousands of records work?
konu: davranis
zorluk: zor
onem: sart
tur: proje
dakika: 15
etiketler: ["proje-anlatimi","scraping","redis","guvenilirlik","idempotency","kuyruk"]
kaynaklar: ["ios:beh-dd-scraping-system"]
ilgili: ["beh-dd-accessibility-platform","beh-failure-mistake","ip-explaining-tradeoffs","ai-debug-generated-retry"]
sahip: w7
---
## Soru

*“Otomatik scraping sistemini anlat. İşler nasıl zamanlanıyordu, yarıda kalınca ne oluyordu, binlerce kayıt üzerinde eşleştirme nasıl çalışıyordu?”*

## İpuçları

1. Sistemi aşamalara böl: zamanla, getir, ayrıştır, eşleştir, sakla.
2. Her aşamaya iki soru sor: “Hata alırsa?” ve “İki kez çalışırsa?”
3. Yarıda kalan iş nereden devam edeceğini nereden biliyordu?
4. Her yeni kaydı her eski kayıtla karşılaştırmak kaç işlem eder? Nasıl azaltırsın?

## Kısa cevap

Sistemi aşamaları olan bir pipeline olarak anlatır, zamanın çoğunu hata durumlarına ayırırım. ==Zamanlanmış her iş yarıda çökecek ve bazen iki kez çalışacak diye tasarlanır.== Kayıtlı ilerlemeden devam, idempotent yazma ve normalleştirilmiş anahtarla eşleştirme bunun üç parçasıdır.

## Cevap

### Pipeline’ı çiz

```text
[scheduler] ─> [worker: tarayıcı otomasyonu] ─> [ayrıştır] ─> [eşleştir] ─> [veritabanı]
                        │
                     [Redis: kuyruk / ilerleme / kilit?]
```

Redis’i tam olarak ne için kullandığını söyle. “Redis kullandık” cevabı hemen takip sorusu getirir.

### Hata durumları cevabın kalbi

- **Yarıda çökme.** İlerleme kalıcı bir yere yazılır, yeniden başlayan iş oradan devam eder.
- **Çift çalışma.** Kilit süresi dolabilir, iş tekrar denenebilir. Asıl güvence yazmanın idempotent olmasıdır:

```sql
INSERT INTO items (source, external_id, title, price, seen_at)
VALUES ($1, $2, $3, $4, now())
ON CONFLICT (source, external_id)
DO UPDATE SET title = EXCLUDED.title, price = EXCLUDED.price, seen_at = now();
```

Aynı kayıt iki kez gelse de tek satır kalır.

- **Site değişti.** Seçici boş dönerse hata vermeyebilir. ==Sessiz bozulma, çökmeden tehlikelidir.== Sonuç sayısı olağandan çok düşükse alarm üret.
- **Yavaş sayfa.** Sayfa başına süre sınırı koy, aynı anda açık tarayıcı sayısını bellek için sınırla.
- **Yanlış eşleşme.** Düşük güvenli eşleşmeyi ayır, nasıl bulup düzelttiğini anlat.

### Eşleştirme ve karmaşıklık

Her yeni kaydı her eski kayıtla karşılaştırmak O(n·m) olur. Önce alanı normalleştir ve anahtara göre grupla, pahalı benzerlik hesabını yalnız grup içinde yap:

```ts
const key = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')

const byKey = Map.groupBy(existing, (r) => key(r.name))
const candidates = (item: Item) => byKey.get(key(item.name)) ?? [] // önce kesin anahtar
```

Kesin eşleşme yoksa bulanık karşılaştırmayı daha geniş ama yine sınırlı bir grupta, bir eşik değeriyle yap.

### Sonuç ve değişiklik

Yalnız arkasında durabileceğin rakamı söyle. Değişiklik için güçlü adaylar: BullMQ gibi hazır bir iş kuyruğu, aşama başına metrik, düşük güvenli eşleşmeler için inceleme ekranı.

## Aklında kalsın

- Aşamalar net, her aşamanın hata cevabı hazır.
- Baştan başlama yerine kayıtlı ilerlemeden devam.
- Çift çalışmaya karşı idempotent yazma.
- Anahtarla gruplama O(n·m)’yi kırar.

## Tuzaklar

- Yalnızca her şeyin yolunda gittiği akışı anlatmak.
- Redis’te ne durduğunu söyleyememek.
- Tarayıcıların bellek kullanımını unutmak.

## Devamı sorulabilir

- Bir işi tekrar denemeye güvenli hale nasıl getirirsin?
- Bir çalışmanın sessizce yanlış veri ürettiğini nasıl anlardın?
- On kat fazla kaynağa nasıl ölçeklerdin?

## Kaynaklar

- [Redis documentation](https://redis.io/docs/)
- [PostgreSQL: INSERT … ON CONFLICT](https://www.postgresql.org/docs/current/sql-insert.html)
