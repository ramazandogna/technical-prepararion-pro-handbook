---
id: be-api-rest
baslik: REST nedir? İyi bir sipariş API’sini hangi kurallarla tasarlarsın?
soru_en: What is REST, and which principles do you follow when you design a RESTful API?
konu: backend
zorluk: kolay
onem: sart
tur: kavram
dakika: 5
etiketler: ["rest","http","api-tasarimi"]
kaynaklar: ["sbe:be-api-rest"]
ilgili: ["be-http-methods-idempotency","be-api-status-codes","be-pagination-versioning","be-int-rest-graphql-trpc"]
sahip: w5
---
## Soru

REST nedir? Bir sipariş API’si üzerinden endpoint’leri, metotları, hata biçimini ve sayfalamayı nasıl tasarlayacağını anlat.

## İpuçları

1. REST bir protokol ya da kütüphane değil, bir mimari stildir.
2. URL neyi göstermeli: eylemi mi, kaynağı mı? Eylemi zaten ne anlatıyor?
3. Sunucu iki istek arasında istemciye ait bir şey hatırlamazsa ölçeklemek neden kolaylaşır?
4. “Siparişi iptal et” düz bir alan güncellemesi değil. Onu nasıl bir adrese koyarsın?

## Kısa cevap

REST, kaynakları URL ile, eylemleri HTTP metoduyla ifade eden bir mimari stildir. ==Her istek kendi başına anlaşılırdır, sunucu istekler arasında istemci durumu tutmaz.== Çoğul isimler, doğru durum kodları, tek bir hata biçimi, sayfalama ve OpenAPI belgesiyle tasarlarım.

## Cevap

### Temel kısıtlar

- **İstemci ve sunucu ayrı:** İkisi bağımsız gelişir.
- **Stateless:** İstek kimlik dahil her şeyi taşır. Herhangi bir sunucu cevap verebilir, yatay ölçekleme kolaylaşır.
- **Önbelleğe alınabilir:** Yanıt ne kadar saklanabileceğini söyler.
- **Tek tip arayüz:** Kaynak, metot, temsil. Her endpoint aynı mantıkla okunur.
- **Katmanlı:** Arada proxy ya da CDN olduğunu istemci bilmez.

HATEOAS, yani yanıtta sonraki adımların linklerini vermek de REST’in parçasıdır, ama çoğu API uygulamaz.

### Sipariş API’si

```text
GET    /orders?status=paid&sort=-createdAt&limit=20&cursor=...
POST   /orders                 201 + Location: /orders/42
GET    /orders/42
PATCH  /orders/42              kısmi güncelleme
DELETE /orders/42              204
GET    /orders/42/items        bu siparişe ait alt kaynak
POST   /orders/42/cancel       kaynağa sığmayan iş eylemi
```

- URL’de isim kullan, fiil kullanma: `/createOrder` değil `POST /orders`.
- İç içe geçmeyi bir iki seviyede tut. `/users/7/orders/42/items/3` yerine `/order-items/3` yeter.
- ==İş eylemi bir alanı değiştirmekten fazlaysa ayrı bir alt adres aç.== İptal; iade, stok ve bildirim de tetikler. `PATCH { status: "cancelled" }` bunu gizler.

### Tek hata biçimi

RFC 9457 hazır bir biçim verir: `application/problem+json`.

```json
{
  "type": "https://api.example.com/errors/out-of-stock",
  "title": "Ürün stokta yok",
  "status": 409,
  "detail": "SKU-123 için 2 adet istendi, 1 adet var",
  "instance": "/orders/42"
}
```

İstemci ekranda göstereceği metne göre değil, `type` değerine göre karar verir. Spring’de karşılığı `ProblemDetail` sınıfıdır.

### Diğer kararlar

- Liste uçlarında baştan sayfalama koy. Sonradan eklemek kırıcı değişikliktir.
- Tarihleri ISO 8601 ve UTC ver. Parayı ondalık metin ya da en küçük birim olarak taşı, `float` kullanma.
- Yetkiyi her kaynakta kontrol et. Tahmin edilmesi zor id, yetki kontrolünün yerini tutmaz.
- Sözleşmeyi OpenAPI ile yayınla.

İstemciler çok farklı veri şekilleri istiyorsa GraphQL, servisler arası hızlı çağrı için gRPC seçenek olur.

## Aklında kalsın

- REST bir stildir: kaynak URL’de, eylem metotta.
- Stateless istek yatay ölçeklemeyi kolaylaştırır.
- Hata biçimi bütün API’de aynı olsun.
- Sayfalamayı ilk günden koy.

## Tuzaklar

- Her şeyi 200 ile dönüp hatayı gövdeye gizlemek.
- Veritabanı tablolarını birebir dışarı açmak. Şema değişince API kırılır.

## Devamı sorulabilir

- Toplu işlem endpoint’ini nasıl tasarlarsın? Yarısı başarısız olursa ne dönersin?
- Uzun süren bir işi REST’te nasıl gösterirsin?
