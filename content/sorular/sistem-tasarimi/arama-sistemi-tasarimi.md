---
id: arama-sistemi-tasarimi
baslik: Ürün araması tasarla: index, sıralama ve güncellik
soru_en: Design product search for an e-commerce site with filters, ranking and typo tolerance. How does the index stay fresh?
konu: sistem-tasarimi
zorluk: zor
onem: iyi
tur: tasarim
dakika: 35
etiketler: ["search","elasticsearch","postgresql","indexing","cdc","ranking"]
kaynaklar: ["repo:software-engineering-roadmap/gates/09-system-design.md"]
ilgili: ["autocomplete-tasarimi","be-arch-cqrs","be-arch-outbox","ai-hybrid-search-rerank"]
sahip: w6
---
## Soru

Bir e-ticaret sitesi için ürün araması tasarla: metin araması, filtre (marka, fiyat, stok), sıralama ve yazım hatası toleransı. 10 milyon ürün, tepede 2.000 arama/sn, fiyat ve stok sık değişiyor. Arama index’i nasıl güncel kalır?

## İpuçları

1. “Hangi belgede bu kelime var?” sorusuna hızlı cevap veren veri yapısı hangisi?
2. Ana veritabanı ile arama index’ine aynı istekte yazarsan hangi eski sorun geri gelir?
3. Aramada stok “var” görünüyor ama ürün az önce bitti. Kararı nerede doğrularsın?
4. Alan yapısını değiştirmen gerekti. 10 milyon ürünü kesinti olmadan nasıl yeniden index’lersin?

## Kısa cevap

PostgreSQL gerçek kaynak kalır, değişiklikler outbox ya da CDC ile arama motoruna akar, sorgular oradan döner. Sıralama metin eşleşmesini satış ve stok sinyaliyle birleştirir. ==Arama index’i türetilmiş bir kopyadır: geriden gelebilir ve her zaman baştan kurulabilmelidir.==

## Cevap

### Hesap

```text
10M ürün x ~2 KB         ≈ 20 GB index, kopyalarıyla 40-60 GB
2.000 arama/sn           okuma kopyaları ile dağılır
fiyat/stok değişimi      günde 5M ≈ 60/sn, kampanyada binlerce
```

### Önce PostgreSQL yeter mi?

Birkaç yüz bin ürün ve basit filtre için tam metin araması yeterlidir, ikinci sistem gerekmez:

```sql
ALTER TABLE products ADD COLUMN tsv tsvector
  GENERATED ALWAYS AS (to_tsvector('turkish', coalesce(title, '') || ' ' || coalesce(description, ''))) STORED;
CREATE INDEX products_tsv ON products USING gin (tsv);

SELECT id, title FROM products
WHERE tsv @@ websearch_to_tsquery('turkish', 'kablosuz kulaklık')
ORDER BY ts_rank(tsv, websearch_to_tsquery('turkish', 'kablosuz kulaklık')) DESC
LIMIT 20;
```

Yazım hatası, çok sayıda filtre sayacı (facet), dil çözümleme ve ince ayarlı sıralama gerekince Elasticsearch ya da OpenSearch’e geç.

### Inverted index

```text
"kablosuz"  -> [ürün 3, 17, 42]
"kulaklık"  -> [ürün 17, 42, 90]
ikisi       -> kesişim: [17, 42]
```

Metin index’e girmeden önce çözümlenir: küçük harf, Türkçe karakter kuralı, ek atma (`kulaklıklar` → `kulaklık`). Sorgu da **aynı** çözümleyiciden geçmeli, yoksa eşleşmez.

### Mimari

```text
admin/API -> PostgreSQL [ürün + outbox] -> relay/CDC -> index worker -> arama kümesi
kullanıcı -> search API -> arama kümesi -> id listesi + özet alanlar
                       \-> cache (popüler sorgu, 30-60 sn)
```

Worker olayı “ürün 42 değişti” olarak alır, **güncel hali veritabanından okuyup** yazar. Böylece sırasız gelen olay eski veriyi geri getirmez. Değişiklikleri topla, toplu (bulk) gönder.

### API

```text
GET /search?q=kulaklık&brand=acme&minPrice=100&sort=relevance&cursor=...
-> { items, facets: { brand: [{ value, count }] }, nextCursor }
```

### Sıralama

```text
puan = metin eşleşmesi (BM25, başlık > açıklama)
     x iş sinyali (satış, puan, yenilik)
     stokta yoksa aşağı it
```

Filtreler puanı etkilemez, yalnız eler ve cache’lenebilir. Sıralamayı “bana iyi göründü” ile değiştirme: gerçek sorgulardan etiketli küçük bir küme kur, değişikliği onunla ve A/B testiyle ölç.

### Güncellik

| Veri | Kabul edilen gecikme | Çözüm |
|---|---|---|
| Başlık, açıklama | Dakikalar | Olağan akış |
| Fiyat | Saniyeler | Öncelikli kuyruk, sepette doğrula |
| Stok adedi | Index’e koyma | Yalnız “var/yok” tut |

==Satın alma kararını arama sonucuna göre verme, sepet ve ödeme veritabanından okur.==

### Kesintisiz yeniden index’leme

```text
1. products_v2 index'ini yeni yapıyla aç
2. olayları hem v1'e hem v2'ye yaz
3. bütün ürünleri veritabanından v2'ye aktar (eski sürüm yenisini ezmesin)
4. sayıları ve örnek sorguları karşılaştır
5. "products" alias'ını v2'ye çevir, v1'i bir süre sakla
```

### Hata senaryoları

- **Arama kümesi kapalı**: kategori listelemeyi veritabanından sun, aramada basit sonuç ya da açık hata ver.
- **Worker durdu**: sonuç eskir ama çalışır. En eski işlenmemiş olayın yaşına alarm kur.
- **Kaçan olay**: gece karşılaştırması farkları bulup düzeltir.

### İzle

Gecikme p95, **sonuçsuz arama oranı**, ilk beş sonuca tıklama oranı, index gecikmesi. Sonuçsuz aramalar listesi, eş anlamlı sözlüğü için hazır iş listesidir.

## Aklında kalsın

- Veritabanı gerçek, index kopya.
- Outbox ya da CDC ile besle, güncel hali oku.
- Sorgu ve belge aynı çözümleyiciden geçer.
- Alias ile yeniden index’le.
- Sıralamayı ölçerek değiştir.

## Tuzaklar

- İstek içinde iki sisteme birden yazmak.
- Derin sayfalamayı offset ile yapmak.
- Her projeye Elasticsearch eklemek.

## Devamı sorulabilir

- Anlam araması (embedding) ekleyip kelime aramasıyla nasıl birleştirirsin?
- Kullanıcıya özel sıralama cache’i nasıl etkiler?
