---
id: ai-hybrid-search-rerank
baslik: RAG doğru parçayı bulamıyor: chunking, hibrit arama ve re-ranking nasıl kurulur?
soru_en: Your RAG assistant misses exact error codes and returns half-relevant chunks. How would you improve chunking, add hybrid search and re-ranking, and prove it got better?
konu: yapay-zeka
zorluk: zor
onem: sart
tur: kod
dakika: 15
etiketler: ["ai","rag","chunking","hybrid-search","rerank","bm25","pgvector","postgresql"]
kaynaklar: []
ilgili: ["ai-rag-system-design","ai-evals-testing","ai-prompt-caching"]
sahip: w7
---
## Soru

RAG asistanın iki şikâyet alıyor:

- “`ERR_4012` nedir?” sorusuna ilgisiz hata sayfaları geliyor.
- “İade süresi kaç gün?” sorusunda parça doğru, ama hangi ürüne ait olduğu belli değil.

**Parçalamayı, aramayı ve sıralamayı nasıl düzeltirsin?** İki sonuç listesini birleştiren kodu yaz. İyileştiğini nasıl kanıtlarsın?

## İpuçları

1. Embedding anlam yakınlığını yakalar. `ERR_4012` ile `ERR_4021` anlamca ne kadar farklı?
2. “Bu sürede iade edilebilir” cümlesi tek başına okununca hangi bilgi eksik kalır?
3. Vektör puanı ile full-text puanı aynı ölçekte değil. Puan yerine neyi birleştirebilirsin?
4. Önce ucuz yöntemle çok aday topla, sonra pahalı yöntemle az aday seç.

## Kısa cevap

Parçaları başlık sınırından böler, her birine ait olduğu dokümanı anlatan kısa bir bağlam eklerim. Vektör ve full-text sonuçlarını Reciprocal Rank Fusion ile birleştirir, ilk adayları re-ranker’dan geçiririm. ==Her adımı recall@k ile ölçer, kazandırmayanı çıkarırım.==

## Cevap

### 1. Parçalama

- Sabit karakter sayısından değil, başlık ve paragraf sınırından böl. Tabloyu ve kod bloğunu ortadan kesme.
- Parçaya bağlam ekle. En ucuzu başlık yolu: `Acme Pro > İade > Süre`. Daha güçlüsü, modele her parça için 50–100 token’lık bir açıklama yazdırıp embed etmeden önce parçanın başına koymaktır (**contextual retrieval**).

### 2. Hibrit arama

- **Vektör araması** eş anlamlıyı ve başka kelimelerle sorulanı bulur.
- **Full-text / BM25** tam kelimeyi bulur: hata kodu, ürün adı, sürüm.

İki listenin puanları farklı ölçekte olduğundan **sıraları** birleştir. Reciprocal Rank Fusion (RRF) her sonuca `1 / (k + sıra)` puanı verir ve toplar:

```ts
export function rrf<T extends { id: string }>(lists: T[][], k = 60): T[] {
  const scores = new Map<string, { item: T; score: number }>()
  for (const list of lists) {
    list.forEach((item, index) => {
      const entry = scores.get(item.id) ?? { item, score: 0 }
      entry.score += 1 / (k + index + 1)
      scores.set(item.id, entry)
    })
  }
  return [...scores.values()].sort((a, b) => b.score - a.score).map((e) => e.item)
}

const [semantic, lexical] = await Promise.all([
  vectorSearch(question, { tenantId, limit: 50 }),
  fullTextSearch(question, { tenantId, limit: 50 }),
])
const candidates = rrf([semantic, lexical]).slice(0, 50)
```

İki listede de üst sıralarda olan parça öne çıkar. `k` büyüdükçe ilk sıranın ağırlığı azalır, 60 yaygın bir başlangıç değeridir.

PostgreSQL’in full-text araması BM25 değildir: `ts_rank_cd` ile puanlar. Çoğu dahili doküman araması için yeterli bir başlangıçtır.

### 3. Re-ranking

Embedding soruyu ve parçayı **ayrı ayrı** kodlar. Re-ranker (cross-encoder) ikisini **birlikte** okuyup ilgiyi puanlar. Daha isabetli ama yavaştır, bu yüzden yalnız 50–150 adaya uygulanır:

```ts
const ranked = await reranker.rank({ query: question, documents: candidates.map((c) => c.content) })
const context = ranked.slice(0, 8).map((r) => candidates[r.index])
```

### 4. Kanıtla

30–50 gerçek soruya doğru parçanın id’sini yaz ve her değişiklikten sonra ölç:

```ts
const recallAtK = (found: string[], expected: string[], k: number) =>
  expected.filter((id) => found.slice(0, k).includes(id)).length / expected.length
```

Anthropic kendi deneyinde ilk 20 sonuçta doğru parçayı kaçırma oranını şöyle raporladı: yalnız embedding %5,7, bağlamlı embedding ve bağlamlı BM25 birlikte %2,9, re-ranking eklenince %1,9. ==Bu sayılar onların verisine ait, senin kazancını kendi setin söyler.==

### Küçük veri setinde

Bilgi tabanı yaklaşık 200 bin token’dan küçükse RAG kurmadan hepsini prompt’a koymak ve prompt caching kullanmak daha basit olabilir.

## Aklında kalsın

- Parça tek başına okununca anlamlı olmalı, bağlam ekle.
- Vektör anlamı, full-text tam kelimeyi bulur.
- RRF puanı değil sırayı birleştirir.
- Re-ranker az adayda, en sonda çalışır.

## Tuzaklar

- Vektör ve full-text puanını doğrudan toplamak.
- Tenant filtresini aramalardan yalnızca birine koymak.
- Arama kötüyken prompt’u düzeltmeye çalışmak.

## Devamı sorulabilir

- Re-ranker 300 ms ekliyor. Buna değip değmediğine nasıl karar verirsin?
- Kullanıcı Türkçe soruyor, dokümanlar İngilizce. Hangi kısım bozulur?

## Kaynaklar

- [Anthropic: Contextual Retrieval](https://www.anthropic.com/engineering/contextual-retrieval)
- [pgvector: Hybrid search](https://github.com/pgvector/pgvector#hybrid-search)
- [PostgreSQL: Controlling Text Search](https://www.postgresql.org/docs/current/textsearch-controls.html)
