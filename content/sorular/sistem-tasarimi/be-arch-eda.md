---
id: be-arch-eda
baslik: Event-driven mimaride olayın içine ne koyarsın: id mi, bütün veri mi?
soru_en: What is event-driven architecture? Compare event notification, event-carried state transfer and event sourcing.
konu: sistem-tasarimi
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["event-driven","kafka","event-sourcing","messaging","architecture"]
kaynaklar: ["sbe:be-arch-eda"]
ilgili: ["be-arch-outbox","be-arch-cqrs","be-arch-saga","be-api-kafka-rabbit"]
sahip: w6
---
## Soru

Sipariş oluşunca stok, fatura ve mail servisleri haberdar olmalı. Event-driven mimari bunu nasıl çözer? Event notification, event-carried state transfer ve event sourcing arasındaki farkı aynı örnekle anlat.

## İpuçları

1. Sipariş servisi üç servisi tek tek çağırırsa, dördüncü dinleyici gelince hangi kod değişir?
2. Olayda yalnız `orderId` varsa tüketici gerisini nereden öğrenir?
3. Bugünkü durumu saklamak yerine bütün olayları saklasan ne kazanırsın, ne zorlaşır?

## Kısa cevap

Üretici olanı yayınlar, kimin dinlediğini bilmez; bu gevşek bağlılık ve asenkron ölçek sağlar. Notification yalnız haber ve id verir, state transfer gerekli veriyi taşır, event sourcing durumu olay dizisi olarak saklar. ==İlk ikisi iletişim biçimi, event sourcing ise saklama biçimidir.==

## Cevap

### Çağrı mı, olay mı?

```text
çağrı:  sipariş -> stok, sipariş -> fatura, sipariş -> mail   (her yeni servis = kod değişikliği)
olay:   sipariş -> [OrderPlaced] <- stok, fatura, mail, analitik
```

**Komut** birine iş yaptırır (`ReserveStock`), alıcısı bellidir ve reddedilebilir. **Olay** olmuş bir şeyi bildirir (`OrderPlaced`), geçmiş zamandır ve reddedilmez.

### 1. Event notification

```json
{ "type": "OrderPlaced", "orderId": 42 }
```

Küçük ve sade. Ama tüketici ayrıntı için geri sorar: sipariş servisine yük biner, o kapalıysa tüketici ilerleyemez. Sorduğunda sipariş değişmiş de olabilir.

### 2. Event-carried state transfer

```json
{
  "id": "0198c1e0-7c1e-7e6a-9b7a-3f1f0e6d2a11",
  "type": "OrderPlaced",
  "version": 2,
  "occurredAt": "2027-01-01T10:00:00Z",
  "data": {
    "orderId": 42,
    "customerId": 7,
    "lines": [{ "sku": "A1", "qty": 2, "price": "49.90" }],
    "total": "99.80"
  }
}
```

Tüketici kendi kopyasını tutar, üretici kapalıyken çalışır. Bedeli: veri çoğalır, eventual consistent olur, şema sözleşmeye dönüşür ve kişisel veri birçok yere yayılır.

### 3. Event sourcing

```text
OrderPlaced -> LineAdded -> PaymentReceived -> OrderShipped
mevcut durum = olayları sırayla uygula
```

Kazanç: tam denetim izi, geçmiş bir andaki durumu kurma. Bedel: “bu ayki açık siparişler” sorgusu için projection gerekir (çoğunlukla CQRS), eski olay biçimleri sonsuza kadar okunmalıdır, kişisel veri silmek zorlaşır. Muhasebe ve denetim ağırlıklı alanlara uyar, her servise değil.

### Seçim

| Durum | Seç |
|---|---|
| Tüketici nadir, ayrıntı az gerekli | Notification |
| Tüketici bağımsız çalışmalı | State transfer |
| Geçmişin kendisi iş değeri | Event sourcing |

### EDA’nın gerçek zorlukları

- **Sıra**: Kafka’da sıra yalnız partition içindedir. Aynı siparişin olaylarını `orderId` ile aynı partition’a gönder.
- **Tekrar**: olay iki kez gelir, tüketici `id` ile tekilleştirir.
- **Şema**: alan eklemek güvenli, silmek ve anlam değiştirmek değil. Schema registry ile uyumluluğu denetle.
- **Görünürlük**: “bu olayı kim dinliyor?” Katalog tut, trace id’yi mesaj header’ında taşı.
- **Yayın**: veritabanına yazıp ayrı yayınlamak çift yazma sorunudur, outbox kullan.

==Cevaba hemen ihtiyacın varsa olay değil çağrı kullan.== Stok yeterli mi sorusunun cevabı sepette beklenir.

## Aklında kalsın

- Üretici tüketiciyi bilmez.
- Küçük olay geri sordurur, büyük olay kopya üretir.
- Event sourcing saklama kararıdır.
- Sıra, tekrar, şema ve görünürlük planlanır.

## Tuzaklar

- `OrderUpdated` gibi belirsiz olay. Ne değiştiğini tüketici tahmin eder.
- Olayın adını taşıyan komut: `SendEmailEvent` aslında emirdir.

## Devamı sorulabilir

- Var olan bir olaya zorunlu alan eklemen gerekirse ne yaparsın?
- Yeni bir tüketici geçmiş siparişleri nasıl alır?
