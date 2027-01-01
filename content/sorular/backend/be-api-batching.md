---
id: be-api-batching
baslik: İstekleri toplu göndermek ne zaman işe yarar, bedeli nedir?
soru_en: What is request batching, and when does it help on the client and on the server?
konu: backend
zorluk: orta
onem: ek
tur: kavram
dakika: 5
etiketler: ["batching","bff","jdbc","hibernate","performans"]
kaynaklar: ["sbe:be-api-batching"]
ilgili: ["db-n-plus-one-prisma","be-api-rest"]
sahip: w5
---
## Soru

Request batching nedir? İstemcide ve sunucuda ne zaman yarar sağlar, hangi sorunları getirir?

## İpuçları

1. 100 küçük istekte veriden çok ne taşınıyor?
2. Aynı fikir üç yerde var: tarayıcı ile API, API ile veritabanı, tüketici ile kuyruk.
3. 100 kayıttan 3’ü hatalıysa bütün istek mi başarısız olmalı?

## Kısa cevap

Çok sayıda küçük işi tek gidiş dönüşte birleştirmektir; ağ, bağlantı ve yetki kontrolü maliyeti azalır. Bedeli kısmi hata yönetimi ve en yavaş parçayı beklemektir. ==Kazanç veriden değil, tekrar eden gidiş dönüşlerin kalkmasından gelir.==

## Cevap

### İstemci ile API arasında

Bir ekran dört ayrı çağrı yapıyorsa o ekran için tek bir uç açabilirsin (BFF, yani arayüze özel sunucu katmanı). Toplu işlem için ise:

```text
POST /products/batch-update
{ "items": [ { "id": 1, "price": 10 }, { "id": 2, "price": -5 } ] }

200 OK
{ "results": [
  { "id": 1, "status": "ok" },
  { "id": 2, "status": "error", "error": "price must be positive" }
] }
```

Ya hepsi ya hiçbiri mi, yoksa tek tek sonuç mu döneceğine baştan karar ver ve belgele. Öğe sayısına sınır koy.

HTTP/2’de paralel küçük istekler ucuzdur. Yalnızca istek sayısını azaltmak için birleştirmek artık daha az kazandırır ve tek tek önbelleğe almayı bozar.

### API ile veritabanı arasında

Asıl kazanç genelde buradadır:

```sql
SELECT * FROM users WHERE id = ANY ($1);                 -- N sorgu yerine 1

INSERT INTO events (type, at) VALUES ($1, $2), ($3, $4); -- çok satırlı ekleme
```

Hibernate’te:

```text
spring.jpa.properties.hibernate.jdbc.batch_size=50
spring.jpa.properties.hibernate.order_inserts=true
spring.jpa.properties.hibernate.order_updates=true
```

==`GenerationType.IDENTITY` kullanan entity’de Hibernate toplu ekleme yapamaz==, çünkü id’yi öğrenmek için her satırı hemen eklemek zorundadır. PostgreSQL’de `SEQUENCE` kullan:

```java
@Id
@GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "event_seq")
@SequenceGenerator(name = "event_seq", sequenceName = "event_seq", allocationSize = 50)
private Long id;
```

Büyük partide bellekte biriken entity’ler için her 50 kayıtta `flush()` ve `clear()` çağır. Çok büyük import’ta PostgreSQL `COPY` daha hızlıdır.

### Kuyrukta

Tüketici mesajları tek tek değil 500’lük gruplar halinde yazabilir. Bir mesaj bozuksa grubu bölüp sorunluyu ayır, yoksa 499 sağlam mesaj da tekrar eder.

### Bedeli

- Kısmi başarı, karmaşık hata yönetimi.
- Yanıt süresi en yavaş parçaya bağlı.
- Büyük parti uzun kilit ve bellek demektir.
- Küçük partiyi beklemek gecikme ekler. “50 kayıt ya da 20 ms, hangisi önce gelirse” gibi bir sınır koy.

## Aklında kalsın

- Gidiş dönüş sayısını azalt.
- En büyük kazanç çoğu zaman veritabanında.
- Hibernate toplu ekleme için `SEQUENCE`.
- Kısmi hatayı ve parti boyutunu baştan belirle.

## Tuzaklar

- Sınırsız parti boyutu kabul etmek.
- `batch_size` verip `IDENTITY` yüzünden etkisiz kaldığını fark etmemek.

## Devamı sorulabilir

- Toplu isteği tekrar gönderilebilir hale nasıl getirirsin?
- DataLoader bu fikri nasıl kullanır?
