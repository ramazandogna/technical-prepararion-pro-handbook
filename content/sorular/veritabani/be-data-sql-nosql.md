---
id: be-data-sql-nosql
baslik: SQL ve NoSQL arasında nasıl seçersin? ACID ve BASE farkı nedir?
soru_en: How do you choose between SQL and NoSQL, and what is the difference between ACID and BASE?
konu: veritabani
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["sql","nosql","acid","base","cap","mongodb","postgresql"]
kaynaklar: ["sbe:be-data-sql-nosql"]
ilgili: ["be-data-acid","db-mongo-when-not-to-use","db-normalization-mongo-modelling"]
sahip: w5
---
## Soru

Yeni bir projede SQL mi NoSQL mi seçersin? Neye bakarsın? ACID ve BASE ne demek?

## İpuçları

1. “NoSQL” tek bir şey değil. Kaç farklı türünü sayabilirsin?
2. Verini hangi sorularla okuyacaksın? Baştan belli mi, yoksa değişecek mi?
3. Eski veri okunursa ne olur: beğeni sayısında, banka bakiyesinde?

## Kısa cevap

Seçimi etikete değil okuma biçimine ve tutarlılık ihtiyacına göre yaparım. ==Varsayılanım ilişkisel veritabanıdır; ölçülmüş bir ihtiyaç çıkınca yanına özel bir depo eklerim.== ACID işlemin doğruluğunu garanti eder, BASE ise erişilebilirlik için kısa süreli tutarsızlığı kabul eden yaklaşımdır.

## Cevap

![SQL vs NoSQL](img/41-be-sql-nosql.gif)

### NoSQL türleri

| Tür | Örnek | İyi olduğu iş |
|---|---|---|
| Doküman | MongoDB | Tek parça okunan, biçimi değişken kayıt |
| Anahtar değer | Redis, DynamoDB | Cache, oturum, bilinen anahtarla okuma |
| Geniş kolon | Cassandra | Çok yüksek yazma, zaman serisi |
| Graf | Neo4j | Çok adımlı ilişki: kim kimi tanıyor |

### Karar soruları

1. **İlişkiler:** Veri birbirine bağlı ve farklı açılardan sorgulanacaksa SQL.
2. **Değişmezler:** “Stok eksiye düşmesin”, “iki kayıt birlikte yazılsın” gibi kurallar varsa SQL.
3. **Okuma biçimi:** Hep aynı anahtarla, tek parça okunuyorsa doküman ya da anahtar değer olabilir.
4. **Ölçek:** Yazma tek makineye gerçekten sığmıyor mu? Çoğu ürün için sığar.
5. **Ekip:** Yedekleme, izleme ve sürüm yükseltmeyi kim bilecek?

### ACID ve BASE

- **ACID:** Atomicity, Consistency, Isolation, Durability. Bir transaction’ın garantileri.
- **BASE:** Basically Available, Soft state, Eventually consistent. Kopyalar bir süre farklı olabilir, sonunda eşitlenir.

==CAP ile ACID aynı eksende değildir.== CAP’teki C, kopyaların hepsinin en son yazılanı göstermesidir. ACID’deki C, verinin kurallara uymasıdır. Bir sistem tek düğümde ACID transaction sunarken okuma kopyasında eski veri verebilir. PostgreSQL’in asenkron replikası buna örnektir.

### Sınır artık keskin değil

- PostgreSQL `jsonb` ile doküman saklar ve index’ler.
- MongoDB çok dokümanlı transaction destekler.
- Cassandra’da tutarlılık düzeyini sorgu başına seçersin.

```sql
CREATE TABLE products (
  id    bigint PRIMARY KEY,
  name  text NOT NULL,
  price numeric(12,2) NOT NULL CHECK (price >= 0),
  attrs jsonb NOT NULL DEFAULT '{}'      -- ürün türüne göre değişen alanlar
);
CREATE INDEX ON products USING gin (attrs jsonb_path_ops);
SELECT * FROM products WHERE attrs @> '{"renk": "mavi"}';
```

Birçok “esnek şema lazım” gerekçesi bununla çözülür.

### Birlikte kullanım

PostgreSQL ana veri, Redis cache, Elasticsearch arama: yaygın bir düzen. Her ek depo eşitleme, yedek ve izleme işi getirir. Ana kaynağın hangisi olduğu açık olmalı, diğerleri ondan yeniden kurulabilmeli.

## Aklında kalsın

- Önce okuma biçimi ve tutarlılık.
- Varsayılan ilişkisel, gerekirse ek depo.
- ACID’in C’si ile CAP’in C’si farklı.
- `jsonb` esnek alanları karşılar.

## Tuzaklar

- “NoSQL daha hızlı” ya da “SQL ölçeklenmez” demek.
- Şemasız veritabanında kuralların kendiliğinden korunacağını sanmak.

## Devamı sorulabilir

- Aynı veriyi PostgreSQL ve arama motorunda nasıl eşit tutarsın?
- Hangi belirti seni Cassandra gibi bir sisteme götürür?
