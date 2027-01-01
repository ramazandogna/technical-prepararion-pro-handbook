---
id: be-arch-monolith-micro
baslik: Monolith, modular monolith, microservice: ne zaman hangisi?
soru_en: Compare a monolith, a modular monolith and microservices. When would you move to microservices?
konu: sistem-tasarimi
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 7
etiketler: ["monolith","microservices","modular-monolith","architecture"]
kaynaklar: ["sbe:be-arch-monolith-micro"]
ilgili: ["be-arch-ddd","be-arch-saga","be-arch-fallacies","be-arch-api-gateway"]
sahip: w6
---
## Soru

Üç mimariyi karşılaştır. Microservice’e hangi koşulda geçersin, nasıl geçersin?

## İpuçları

1. Her birinde kaç dağıtım birimi var?
2. Modüller arasındaki çağrı fonksiyon çağrısı mı, ağ çağrısı mı? Ağ hangi yeni hataları getirir?
3. Microservice teknik bir sorunu mu, yoksa ekiplerin birbirini beklemesi sorununu mu çözer?
4. Servisler aynı veritabanını paylaşırsa gerçekten bağımsız olurlar mı?

## Kısa cevap

Monolith tek dağıtım birimidir, modular monolith içeride net modül sınırları koyar, microservice’ler ayrı dağıtılır ve kendi verisine sahiptir. Çoğu ürün modular monolith ile başlamalıdır. ==Microservice önce bir organizasyon ölçekleme aracıdır.==

## Cevap

![Monolith ve microservice karşılaştırması](img/38-be-monolith-micro.gif)

### Üç yapı

```text
monolith           [ sipariş + ödeme + stok iç içe ]        1 deploy, 1 DB
modular monolith   [ sipariş | ödeme | stok ]               1 deploy, modül başına şema
                     yalnız public API ile konuşur
microservice       [sipariş]->ağ->[ödeme]->ağ->[stok]       3 deploy, 3 DB
```

| | Monolith | Modular monolith | Microservice |
|---|---|---|---|
| Transaction | Tek ACID | Tek ACID mümkün | Dağıtık, Saga gerekir |
| Hata ayıklama | Tek stack trace | Tek stack trace | Distributed tracing |
| Ölçekleme | Hepsi birlikte | Hepsi birlikte | Servis bazında |
| Ekip bağımsızlığı | Düşük | Orta | Yüksek |
| İşletme yükü | Düşük | Düşük | Yüksek |

Büyüyen monolith’in sorunu boyut değil, **sınırsızlıktır**: her kod her tabloya dokunur, build uzar, ekipler birbirinin değişikliğine takılır.

### Modular monolith sınırı nasıl korunur?

Modül dışarıya yalnız bir arayüz açar, diğerinin tablosuna dokunmaz:

```java
// payment modülünün dışa açtığı tek şey
public interface PaymentApi {
  PaymentId authorize(OrderId orderId, Money amount);
}
```

Sınırı yalnız anlaşmaya bırakma. Spring Modulith ya da ArchUnit testiyle, Node tarafında lint kuralıyla denetle. Sınır temizse o modülü yarın ayrı servise çıkarmak kolaydır.

### Microservice’e geçiş ölçütleri

- Birden çok ekip aynı kod ve aynı dağıtım sırası yüzünden birbirini bekliyor.
- Bir parça çok farklı ölçekleniyor (video işleme ile kullanıcı profili gibi).
- Domain sınırları oturmuş, sık değişmiyor.
- CI/CD, log, metrik ve tracing altyapın hazır.

Bunlar yoksa bedelini öder, faydasını görmezsin.

### Geçiş: Strangler Fig

```text
client -> yönlendirici --/orders/*----> yeni sipariş servisi
                       --diğer her şey-> monolith
```

Önüne bir yönlendirici koy, en net sınırlı parçayı çıkar, trafiği ona ver, çalışınca monolith’teki eskisini sil. Tekrar et. Her adımda sistem çalışır durumda kalır.

En zor kısım ortak veritabanını ayırmaktır. JOIN’lerin yerini API çağrısı ya da olayla taşınan kopya veri alır. Kimlik bilgisinin servisler arası taşınması da planlanmalı.

### En kötü sonuç: distributed monolith

==Birlikte dağıtılmak zorunda olan servisler microservice değildir.== Yanlış sınırla bölünce ağ gecikmesini ve dağıtık transaction’ı alırsın, bağımsızlığı alamazsın. Belirtisi: tek özellik için dört servisi aynı gün, sırayla dağıtmak. Conway yasası da hatırlatır, sistem ekiplerin iletişim yapısına benzer.

## Aklında kalsın

- Başlangıç: modular monolith.
- Geçiş nedeni: bağımsız ekip ve bağımsız ölçek.
- Servis başına veri sahipliği şart.
- Strangler Fig ile parça parça geç.

## Tuzaklar

- “Netflix kullanıyor” diye başlamak.
- Servisleri ayırıp veritabanını ortak bırakmak.

## Devamı sorulabilir

- Hangi modülü ilk çıkarırsın, neden?
- Ayırdığın servisteki veriyle eskiden yaptığın JOIN’i nasıl karşılarsın?
