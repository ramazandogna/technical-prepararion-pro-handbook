---
id: be-http-methods-idempotency
baslik: HTTP metotlarında safe ve idempotent ne demek? PUT ile PATCH farkı nedir?
soru_en: Which HTTP methods are safe and which are idempotent, and how do PUT and PATCH differ?
konu: backend
zorluk: orta
onem: sart
tur: kavram
dakika: 5
etiketler: ["http","rest","idempotency","api-tasarimi"]
kaynaklar: ["ios:be-http-methods-idempotency","sbe:be-api-methods-idempotency"]
ilgili: ["be-api-idempotency","be-api-status-codes","be-api-rest"]
sahip: w5
---
## Soru

`GET`, `POST`, `PUT`, `PATCH` ve `DELETE` ne için kullanılır? Hangileri **safe**, hangileri **idempotent**? Bir istemci yanıt alamadığı isteği tekrar gönderirse hangi metotta sorun çıkar?

## İpuçları

1. Safe: istek sunucudaki veriyi değiştirmeyi amaçlamaz.
2. Idempotent: aynı istek bir kez de gitse beş kez de gitse sunucunun son durumu aynıdır.
3. İkinci `DELETE` 404 dönerse bu, idempotent olmadığı anlamına mı gelir?
4. `PUT` kaynağın tamamını yazar. “Fiyatı 10 artır” diyen bir `PATCH` iki kez çalışırsa ne olur?

## Kısa cevap

`GET`, `HEAD` ve `OPTIONS` safe’tir, yani veri değiştirmez. Bunlara ek olarak `PUT` ve `DELETE` idempotent’tir, `POST` değildir, `PATCH` ise garanti vermez. ==Idempotent, yanıtın aynı olması değil, sunucudaki son durumun aynı kalmasıdır.==

## Cevap

### Metotlar

| Metot | Ne yapar | Safe | Idempotent |
|---|---|---|---|
| `GET`, `HEAD`, `OPTIONS` | Okur | Evet | Evet |
| `PUT` | Kaynağın tamamını yazar, yoksa verilen id ile oluşturabilir | Hayır | Evet |
| `DELETE` | Siler | Hayır | Evet |
| `POST` | Yeni kaynak oluşturur ya da bir işlem başlatır | Hayır | Hayır |
| `PATCH` | Kaynağın bir bölümünü değiştirir | Hayır | Garanti değil |

İlk `DELETE` 204, ikincisi 404 dönebilir. Kaynak iki durumda da yoktur, yani işlem idempotent’tir.

### PUT ile PATCH

`PUT` kaynağın yeni halini bütün olarak gönderir. Göndermediğin alan silinmiş ya da varsayılan değere dönmüş sayılır. `PATCH` yalnızca değişikliği gönderir.

```text
Kayıt:  { "ad": "Ada", "telefon": "555" }

PUT   /users/7  { "ad": "Ada L." }   sonuç: telefon artık yok
PATCH /users/7  { "ad": "Ada L." }   sonuç: telefon duruyor
```

Bu `PATCH` bir değer atadığı için tekrarlansa da sonuç aynıdır. “Bakiyeye 10 ekle” diyen bir `PATCH` ise her tekrarda sonucu değiştirir.

### Neden önemli?

Ağ koptuğunda istemci, isteğin sunucuya ulaşıp ulaşmadığını bilemez. Tarayıcı, proxy ya da HTTP kütüphanesi idempotent istekleri güvenle yeniden deneyebilir. ==`POST` tekrarlanırsa ikinci sipariş ya da ikinci ödeme oluşabilir.== Çözümü, istemcinin her işlem için bir `Idempotency-Key` üretmesidir.

İki kişinin aynı kaydı ezmesini önlemek için `ETag` kullanabilirsin. İstemci okuduğu sürümü `If-Match` ile geri gönderir, sürüm değişmişse sunucu `412 Precondition Failed` döner.

Metodun anlamını koda sen verirsin. Her çağrıda sayaç artıran bir `GET /unsubscribe` yazarsan standart bunu engellemez, ama önbellekler ve link tarayıcıları istemeden o işlemi çalıştırır.

## Aklında kalsın

- Safe metot veri değiştirmeyi amaçlamaz.
- Idempotent metot tekrarlanınca son durumu değiştirmez.
- `PUT` bütünü, `PATCH` farkı gönderir.
- Tekrarlanan `POST` için idempotency key gerekir.

## Tuzaklar

- `PUT`’un idempotent olmadığını ya da `POST`’un olduğunu söylemek.
- Yanıt kodu farklı diye ikinci `DELETE`’i idempotent saymamak.

## Devamı sorulabilir

- `POST /payments` isteğini tekrar gönderilebilir hale nasıl getirirsin?
- Bir arama isteği çok uzunsa `GET` yerine `POST` kullanmanın bedeli nedir?
