---
id: db-mongo-when-not-to-use
baslik: MongoDB’yi ne zaman seçmezsin?
soru_en: When would you not choose MongoDB?
konu: veritabani
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 6
etiketler: ["mongodb","postgresql","jsonb","mimari-karar"]
kaynaklar: []
ilgili: ["be-data-sql-nosql","db-mongo-embed-vs-reference","db-mongo-transactions"]
sahip: w5
---
## Soru

Ekip yeni üründe MongoDB kullanmak istiyor: “şemasız, hızlı başlarız, kolay ölçeklenir”. Ne zaman karşı çıkarsın, ne zaman kabul edersin?

## İpuçları

1. Bu üç gerekçenin her birini tek tek sorgula.
2. Yeni raporlar ve filtreler geldikçe veriye kaç farklı açıdan bakılacak?
3. “Bu iki kayıt asla çelişmesin” dediğin kaç kural var? Onları kim koruyacak?

## Kısa cevap

Veri çok ilişkiliyse, kuralları veritabanı korumalıysa ya da sorgular önceden bilinmiyorsa MongoDB seçmem, PostgreSQL alırım. Kayıt tek parça okunuyorsa, biçimi türden türe değişiyorsa ya da sharding gerçekten gerekiyorsa MongoDB iyi bir seçimdir. ==Karar, verinin nasıl okunacağı ve hangi kuralların bozulmaması gerektiği üzerinden verilir.==

## Cevap

### Gerekçeleri sına

| Gerekçe | Gerçek |
|---|---|
| “Şemasız” | Şema koda taşınır, her okuyan eski biçimleri bilmek zorunda |
| “Hızlı başlarız” | İlk hafta evet. Modeli yanlış kurarsan değiştirmek zordur |
| “Kolay ölçeklenir” | Sharding hazır gelir, ama yanlış shard key tek makineyi boğar. Çoğu ürünün buna ihtiyacı yok |

### Seçmem

- **Çoka çok ilişkiler:** Öğrenci, ders, öğretmen, dönem. Her ekran farklı yönden bakar.
- **Birden çok kaydı bağlayan kurallar:** Muhasebe, stok, rezervasyon. Foreign key ve çok kayıtlı `CHECK` benzeri koruma MongoDB’de yok. Transaction var, ama kuralı her yazan kod hatırlamak zorunda.
- **Serbest raporlama:** İş birimi SQL ve BI araçlarıyla yeni sorular soracak.
- **Her okuma birkaç `$lookup` istiyorsa:** Veri aslında ilişkiseldir.

### Seçerim

- Ürün kataloğu: her türün alanları farklı, sayfa tek dokümandan açılır.
- İçerik yönetimi, form yanıtları, oyuncu profili.
- Olay ve cihaz verisi, time series koleksiyonlarıyla.
- Tek makineye sığmayan ve doğal bir shard key’i olan veri.

### Ara yol: PostgreSQL ve jsonb

Değişken alanların azınlıktaysa iki dünyayı birleştir:

```sql
CREATE TABLE products (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id bigint NOT NULL REFERENCES categories,
  price       integer NOT NULL CHECK (price >= 0),
  attrs       jsonb NOT NULL DEFAULT '{}'
);
```

==`jsonb` her güncellemede değerin tamamını yeniden yazar==, bu yüzden sık değişen büyük dokümanlarda MongoDB daha uygundur. Ayrıca `jsonb` içindeki alanlar için planlayıcının istatistiği sınırlıdır. Sık filtrelenen alanı gerçek kolona çıkar.

### Lisans ve işletme

MongoDB Community, SSPL lisanslıdır. Kendi ürününde kullanmak sorun değildir, MongoDB’yi hizmet olarak satmak kısıtlıdır. Ekip hangisini işletmeyi biliyorsa bu da gerçek bir artıdır.

### Kararı nasıl sunarım?

En sık 5 okumayı ve bozulmaması gereken 5 kuralı yazarım. İkisini de iki modelde çizerim. Tartışma genelde orada biter.

## Aklında kalsın

- İlişki, kural ve serbest sorgu: PostgreSQL.
- Tek parça okunan, değişken kayıt: MongoDB.
- Şema yok olmaz, koda taşınır.
- Arada kalınca `jsonb`.

## Tuzaklar

- “MongoDB’de transaction ve join yok” demek. İkisi de var.
- “İlişkisel veritabanı ölçeklenmez” demek.

## Devamı sorulabilir

- Yanlış seçtiğini altı ay sonra fark ettin. Nasıl geçersin?
- İyi bir shard key’in özellikleri nelerdir?
