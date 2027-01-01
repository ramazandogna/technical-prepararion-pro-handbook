---
id: be-arch-saga
baslik: Ödeme alındı ama stok bitti: servisler arası transaction’ı nasıl yönetirsin?
soru_en: How do you manage a transaction that spans several microservices? Compare 2PC with the Saga pattern, and choreography with orchestration.
konu: sistem-tasarimi
zorluk: zor
onem: iyi
tur: karsilastirma
dakika: 8
etiketler: ["saga","2pc","microservices","temporal","transaction","java"]
kaynaklar: ["sbe:be-arch-saga"]
ilgili: ["be-arch-outbox","be-arch-consistency","siparis-stok-odeme-tasarimi","be-arch-monolith-micro"]
sahip: w6
---
## Soru

Sipariş, ödeme ve stok ayrı servisler, her birinin kendi veritabanı var. Ödeme alındı, stok ayrılamadı. Tek bir `ROLLBACK` mümkün değil. Ne yaparsın? 2PC ile Saga’yı, choreography ile orchestration’ı karşılaştır.

## İpuçları

1. Üç ayrı veritabanını kapsayan bir `COMMIT` var mı? Varsa koordinatör çökünce kilitlere ne olur?
2. Çekilmiş parayı geri alamıyorsan iş açısından karşılığı ne?
3. Adımları sırayla çağıran tek bir yönetici mi olsun, her servis öncekinin olayını mı dinlesin?
4. İade çağrısı da başarısız olursa?

## Kısa cevap

Saga kullanırım: işlem, her biri kendi veritabanında commit olan adımlara bölünür, hata olursa önceki adımlar telafi işlemiyle geri çevrilir. 2PC atomiktir ama katılımcıları kilitli bekletir. ==Saga’da izolasyon yoktur, ara durumlar dışarıdan görünür.==

## Cevap

### 2PC neden nadir?

```text
koordinatör: "hazır mısın?"  -> A hazır (kilitli), B hazır (kilitli)
koordinatör çöktü            -> A ve B ne commit ne rollback edebilir, kilit sürer
```

Ayrıca birçok mesaj kuyruğu, NoSQL ve dış ödeme API’si 2PC’ye katılmaz.

### Saga

```text
ileri:   sipariş PENDING -> stok ayır -> ödeme al -> sipariş CONFIRMED
telafi:                     stok bırak <- ödeme reddedildi -> sipariş CANCELLED
```

Sıralama önemlidir. ==Geri alması zor adımı sona koy.== Stoğu ayırmak kolay geri alınır, çekilen parayı iade etmek zaman ve komisyon maliyetidir. Bu yüzden önce stok, sonra ödeme. Sorudaki “ödeme alındı, stok bitti” durumu çoğu zaman yanlış sıradan doğar.

### Choreography ve orchestration

| | Choreography | Orchestration |
|---|---|---|
| Akış | Servisler birbirinin olayını dinler | Orkestratör adımları çağırır |
| Artısı | Merkez yok, gevşek bağlı | Akış tek yerde, durumu görünür |
| Eksisi | “Sipariş neden takıldı?” zor | Ek bileşen |
| Uygun | 2-3 adım | Çok adım, dallanma, zaman aşımı |

### Orkestratör, sade hali

```java
public void run(OrderId id) {
  stock.reserve(id);                       // adım 1
  try {
    payment.charge(id);                    // adım 2, idempotency key = orderId
  } catch (PaymentDeclined e) {
    stock.release(id);                     // telafi
    orders.markCancelled(id);
    return;
  }
  orders.markConfirmed(id);
}
```

Bu kod derste yeter, üretimde yetmez: `charge` ile `markConfirmed` arasında süreç çökerse saga yarım kalır. Çözüm, her adımdan sonra durumu **veritabanına yazmak** ve yarım kalanı sürdüren bir iş çalıştırmaktır. Temporal ve Camunda gibi araçlar bunu hazır verir: akışın nerede kaldığını saklar, yeniden başlayınca oradan devam eder.

Zaman aşımını da ayrı ele al. `PaymentDeclined` kesin rettir. Timeout ise belirsizdir, hemen telafi etme, önce sonucu sorgula.

### Telafi kuralları

- Telafi **idempotent** olmalı, iki kez çalışabilir.
- Telafi başarısız olursa bırakma: backoff ile dene, sonunda alarm ve elle çözüm.
- Telafi tam geri alma değildir. Gönderilmiş maili geri çekemezsin, düzeltme maili atarsın.

### İzolasyon eksikliği

Saga sürerken başkası yarım durumu görebilir. Önlemler:

- `PENDING` gibi açık ara durum (semantic lock). Arayüz “onay bekliyor” der.
- Stokta `available` ve `reserved` ayrı tutulur. Ayrılan stok süre dolunca geri bırakılır.

### Önce şunu sor

İki servis sürekli birlikte tutarlı olmak zorundaysa belki ayrı servis olmamalıydılar. Aynı veritabanında tek transaction, en iyi saga’dan daha basittir.

## Aklında kalsın

- Saga = yerel transaction’lar + telafi.
- Geri alması zor adım en sonda.
- Saga durumu kalıcı yazılır.
- Telafi idempotent ve izlenen bir iştir.

## Tuzaklar

- Timeout’u ret sayıp parayı çekilmiş siparişi iptal etmek.
- Her adımı ve telafiyi olayla yayınlarken outbox kullanmamak.

## Devamı sorulabilir

- Choreography’de takılan bir siparişi nasıl bulursun?
- Aynı ürün için yarışan iki saga ne yapar?
