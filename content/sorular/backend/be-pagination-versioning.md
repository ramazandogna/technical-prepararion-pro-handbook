---
id: be-pagination-versioning
baslik: API’de kırıcı değişiklik gerekince nasıl versiyonlarsın, eski istemciyi nasıl korursun?
soru_en: How would you version an API when you need a breaking change, and how do you keep existing clients working?
konu: backend
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 5
etiketler: ["api-tasarimi","versioning","rest","geriye-uyumluluk"]
kaynaklar: ["ios:be-pagination-versioning","sbe:be-api-versioning"]
ilgili: ["be-int-cursor-pagination","be-api-openapi","be-api-rest"]
sahip: w5
---
## Soru

`GET /orders` yanıtında `total` alanının adı ve tipi değişecek. API’yi kullanan mobil uygulama ve dış müşteriler var.

Hangi değişiklik kırıcıdır? Versiyonu nerede taşırsın, eski sürümü nasıl kapatırsın?

## İpuçları

1. Yeni, isteğe bağlı bir alan eklemek istemciyi bozar mı? Alan silmek bozar mı?
2. Versiyon URL’de, header’da ya da query’de olabilir. Hangisini log’da ve önbellekte görmek kolaydır?
3. Yeni versiyon açmadan, yeni alanı eskinin yanına ekleyebilir misin?
4. Eski sürümü kapatmadan önce kimin kullandığını ölç ve tarihini HTTP header’ı ile duyur.

## Kısa cevap

==Önce kırıcı değişiklikten kaçınırım: yeni alanı ekler, eskisini bir süre birlikte dönerim.== Kaçınamıyorsam `/v2` açar, iki sürümü yan yana çalıştırırım. `Deprecation` ve `Sunset` header’larıyla tarihi duyurur, v1 trafiği bitince kaldırırım.

## Cevap

### Ne kırıcıdır?

| Güvenli | Kırıcı |
|---|---|
| Yanıta alan eklemek | Alan silmek ya da adını değiştirmek |
| İsteğe bağlı parametre eklemek | Parametreyi zorunlu yapmak |
| Yeni endpoint açmak | Alanın tipini ya da anlamını değiştirmek |

Enum’a yeni değer eklemek aradadır. Sunucu için ekleme gibi görünür, ama bütün değerleri tek tek ele alan istemciyi bozabilir.

İstemci de toleranslı okumalı, yani bilmediği alanı yok saymalı. Jackson 2’nin kendi varsayılanı bilinmeyen alanda hata verir, Jackson 3’te bu kapalıdır. Spring Boot ikisinde de hata vermez. Mapper’ı elle kuruyorsan ayarı açık yaz:

```java
@JsonIgnoreProperties(ignoreUnknown = true)
public record OrderView(long id, BigDecimal totalAmount) {}
```

### Versiyon açmadan geçiş

```json
{ "id": 42, "total": 1990, "totalAmount": { "value": "19.90", "currency": "EUR" } }
```

Yeni alanı ekle, istemciler geçsin, kullanım bitince eski alanı kaldır. ==Çoğu “versiyon ihtiyacı” böyle çözülür.==

### Versiyon nerede durur?

| Yer | Artısı | Eksisi |
|---|---|---|
| URL: `/v1/orders` | Görünür, yönlendirmesi ve önbelleği kolay | Aynı kaynağın iki adresi olur |
| Header: `Accept: application/vnd.acme.v2+json` | URL sabit kalır | Denemesi zor, önbellek için `Vary` gerekir |
| Tarih header’ı | İnce adımlarla ilerler | Sunucuda dönüşüm katmanı ister |
| Query: `?version=2` | Kolay | Unutulması da kolay |

Açık API için varsayılanım URL’dir. Yayılması ve hata ayıklaması en kolay olan odur.

### Eski sürümü kapatma

1. v1 ve v2’yi yan yana çalıştır. v1 handler’ı mümkünse v2 mantığını çağırıp sonucu eski biçime çevirsin. İş kuralını iki kez yazma.
2. v1 yanıtlarına header ekle:

```text
Deprecation: @1798761600
Sunset: Wed, 30 Jun 2027 23:59:59 GMT
Link: <https://docs.example.com/v2>; rel="successor-version"
```

`Deprecation` RFC 9745’te tanımlıdır ve Unix zamanı taşır. `Sunset` RFC 8594’tedir ve endpoint’in kapanacağı tarihi verir.

3. v1 trafiğini istemci bazında izle, kalanlara tek tek ulaş.
4. Kapattıktan sonra `410 Gone` dön.

## Aklında kalsın

- Alan eklemek güvenli, silmek ve anlam değiştirmek kırıcıdır.
- Önce ekle, geçir, sonra sil.
- Versiyon gerekiyorsa URL en pratik seçenektir.
- Kullanımı ölçmeden eski sürümü kapatma.

## Tuzaklar

- Yalnızca alan eklemek için yeni versiyon açmak.
- Mobil uygulamanın eski sürümlerinin aylarca yaşayacağını unutmak.

## Devamı sorulabilir

- v1 ve v2 aynı veritabanını kullanırken şema değişikliğini nasıl yaparsın?
- Kırıcı değişikliği CI’da nasıl yakalarsın?
