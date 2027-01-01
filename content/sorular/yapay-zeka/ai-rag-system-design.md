---
id: ai-rag-system-design
baslik: Ürün dokümanları üzerinde cevap veren bir RAG sistemini pgvector ile tasarla
soru_en: Design an assistant that answers customer questions from your B2B product docs and each customer's private knowledge base, with citations. You have about 200 customers, 50k documents updated daily, and PostgreSQL.
konu: yapay-zeka
zorluk: zor
onem: sart
tur: tasarim
dakika: 40
etiketler: ["ai","rag","embedding","pgvector","postgresql","sistem-tasarimi","multi-tenant"]
kaynaklar: ["ios:ai-rag-system-design"]
ilgili: ["ai-hybrid-search-rerank","ai-prompt-injection-data-leak","ai-evals-testing","ai-prompt-caching"]
sahip: w7
---
## Soru

Müşteri sorularını **B2B ürününün dokümanlarından ve her müşterinin özel bilgi tabanından** cevaplayan, kaynak gösteren bir asistan tasarla.

Yaklaşık 200 müşteri ve toplam 50 bin doküman var, dokümanlar her gün güncelleniyor. PostgreSQL zaten çalışıyor.

## İpuçları

1. İki pipeline’a böl: biri doküman değişince, diğeri her soruda çalışır.
2. Müşteri sınırını nerede uygularsın: prompt’ta mı, SQL sorgusunda mı?
3. Salt vektör araması hata kodunu ve ürün adını kaçırabilir. Onu ne tamamlar?
4. Sorgu iskeleti: soruyu embed et, müşteri filtresiyle hibrit ara, yeniden sırala, numaralı kaynaklarla cevaplat.
5. Kaliteyi iki ayrı yerde ölç: doğru parça geldi mi, cevap o parçaya sadık mı?

## Kısa cevap

RAG, modele cevaptan önce ilgili metin parçalarını bulup vermektir. PostgreSQL ve pgvector üzerinde iki pipeline kurarım: doküman işleme ve soru cevaplama. ==Müşteri izolasyonunu prompt’ta değil SQL’de uygularım== ve her değişikliği bir değerlendirme setiyle sınarım.

## Cevap

### Önce netleştir

Tazelik beklentisi, diller, gecikme bütçesi, doküman başına erişim kuralı var mı? 50 bin doküman kabaca birkaç yüz bin parça eder. Bu ölçekte ayrı bir vektör veritabanına gerek yok.

### 1. Doküman işleme (değişince, kuyruktan)

1. Metni ayıkla, başlıkları ve URL’leri koru.
2. **Parçala (chunking):** başlık ve paragraf sınırlarından, yaklaşık 300–800 token. Küçük parça bağlamı kaybeder, büyük parça konuyu sulandırır. Bu bir ayar değeridir, ölçerek seç.
3. Her parçayı **embed** et. Embedding, metnin anlamını taşıyan sayı dizisidir. Model adını da sakla: model değişirse hepsini yeniden embed etmen gerekir.
4. İçerik hash’i aynıysa embed etme, yalnız değişeni yaz.

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE chunks (
  id           bigserial PRIMARY KEY,
  tenant_id    uuid NOT NULL,          -- ortak dokümanlar için ayrı bir "public" tenant
  doc_id       uuid NOT NULL,
  chunk_no     int  NOT NULL,
  heading      text,
  content      text NOT NULL,
  url          text,
  content_hash text NOT NULL,
  embed_model  text NOT NULL,
  embedding    vector(1024) NOT NULL,  -- boyut modelinle aynı olmalı
  tsv tsvector GENERATED ALWAYS AS (to_tsvector('english', content)) STORED,
  UNIQUE (doc_id, chunk_no)
);
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX ON chunks USING gin (tsv);
CREATE INDEX ON chunks (tenant_id);
```

Doküman kısalırsa artan `chunk_no` satırlarını sil. Yoksa silinmiş metin cevaplarda yaşamaya devam eder.

### 2. Soru cevaplama

```sql
SELECT id, heading, content, url
FROM chunks
WHERE tenant_id IN ($1, $2)          -- oturumdaki tenant ve public
ORDER BY embedding <=> $3            -- cosine uzaklığı
LIMIT 20;
```

- Aynı filtreyle **full-text arama** da çalıştır ve iki listeyi birleştir. Hata kodu ve ürün adı kelime olarak eşleşir.
- İstersen **re-ranker** ile sırala, en iyi 5–8 parçayı tut.
- Parçaları numaralı kaynak olarak ver: “Yalnız bu kaynaklardan cevapla, `[n]` ile göster, yoksa bilmiyorum de.”
- Arayüzde kaynakları tıklanabilir link yap.

### 3. İzolasyon ve güvenlik

- `tenant_id` oturumdan gelir, modelden asla gelmez.
- İkinci kat olarak PostgreSQL row-level security ekle.
- Bulunan metin güvenilmezdir, içinde modele yazılmış talimat olabilir.

### 4. Filtreli HNSW’ye dikkat

HNSW, yaklaşık en yakın komşu index’idir ve filtre index taramasından **sonra** uygulanır. Seçici bir tenant filtresinde 20 yerine 3 satır dönebilir. pgvector bunu iterative scan ile çözer: yeterli satır bulunana kadar index’i taramayı sürdürür. ==pgvector 1.0’da (Aralık 2026) HNSW için varsayılan olarak açık.== 0.8 sürümlerinde `SET hnsw.iterative_scan = strict_order;` ile sen açarsın. Küçük tenant’ta `tenant_id` index’iyle tam tarama zaten hızlıdır.

### 5. Değerlendirme

Gerçek sorulardan bir golden set kur ve beklenen kaynak dokümanı yaz. İki şeyi ayrı ölç:

- **Arama:** doğru parça ilk k sonuçta mı? (recall@k)
- **Cevap:** kaynağa sadık mı, doğru mu?

Parçalama, embedding ya da prompt değişince çalıştır. Canlıda beğeni, “bilmiyorum” oranı ve kaynak tıklamasını izle.

## Aklında kalsın

- İki pipeline: doküman değişince ve her soruda.
- Tenant filtresi oturumdan SQL’e gider.
- Vektör araması ile full-text birlikte daha güçlü.
- Aramayı ve cevabı ayrı ölç, önce aramayı düzelt.
- Embedding modeli değişirse bütün parçalar yeniden embed edilir.

## Tuzaklar

- Tenant ayrımını prompt’a yazmak.
- Sorun aramadayken prompt’la uğraşmak.
- `vector` tipinde HNSW index’i en çok 2.000 boyut destekler. Daha büyük embedding için `halfvec` (4.000) ya da boyut küçültme gerekir.

## Devamı sorulabilir

- Silinen dokümanı ve değişen erişim hakkını nasıl yansıtırsın?
- Ne zaman pgvector’den ayrılırsın?
- Bilgi tabanı çok küçükse RAG’e gerek var mı?

## Kaynaklar

- [pgvector README](https://github.com/pgvector/pgvector)
- [pgvector CHANGELOG (1.0.0)](https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md)
- [PostgreSQL: Full Text Search](https://www.postgresql.org/docs/current/textsearch.html)
