# Kapı 08 — Algoritmalar (sürekli, paralel)

> Durum: ☐ açık (hiç kapanmaz) · Kanıt: [`evidence/PATTERNS.md`](../evidence/PATTERNS.md) · Faz: Sistem neden böyle davranıyor

## Amaç

Yüzlerce soru çözmek değil, problemin erişim desenine doğru veri yapısını
eşleştirmek. **Bu kapı hiç kapanmıyor** — diğer kapılarla paralel yürür.

## Neden bu kapı

İki sebep. Birincisi pratik: iyi şirketlerin ilk teknik eleme adımı budur ve
bilgi eksikliğinden değil, pratik eksikliğinden elenilir.

İkincisi daha önemli: veri yapısı seçimi günlük işin içindedir. "Bu lookup'ı
dizide `find` ile yapıyorum ve liste 50 bin eleman" ile "bunu `Map`'e alayım"
arasındaki fark, LeetCode değil üretim farkıdır.

## Çalışma düzeni

- Her seansta **5 problem**. Hız değil, süreklilik.
- Her çözümden sonra dört soruyu **yazarak** cevapla:
  1. Neden bu veri yapısı?
  2. Neden bu algoritma?
  3. Zaman ve alan karmaşıklığı?
  4. Daha iyisi var mı, varsa neden onu seçmedim?
- 20 dakikada tıkanırsan çözüme bak — ama sonra **kapatıp sıfırdan tekrar yaz**.
  Okunan çözüm öğrenilmez, yazılan çözüm öğrenilir.
- Bir haftadır dokunmadığın bir problemi tekrar çöz. Hatırlamıyorsan o problem
  bitmemiştir.

Hedef: **40–60 kaliteli problem**. Sayı değil, desen tekrarı önemli.

## Konu anlatımı

<!-- Sıra geldikçe doldurulacak: her desen için "tanıma ipucu" + iskelet kod. -->

### Kapsanacak alan

| Alan | Konular |
| --- | --- |
| Temel | Big O, amortize analiz, array, hash map, set |
| Doğrusal | stack, queue, deque, linked list, two pointers, sliding window, prefix sum |
| Ağaç | binary tree, BST, traversal, heap / priority queue, trie |
| Graf | temsil (adjacency list), BFS, DFS, topological sort, union-find, kısa yol |
| Arama/sıralama | binary search (ve "cevap üzerinde binary search"), sort desenleri |
| DP | memoization → tabulation, 1D, 2D, knapsack, LIS |
| Greedy | ne zaman doğru, ne zaman aldatıcı; değişim argümanı |

### Desen tanıma tablosu (kendi versiyonunu kur)

| Problemde görürsen | Muhtemel araç |
| --- | --- |
| "var mı / kaç kez geçiyor / eşleştir" | hash map, set |
| "sıralı dizide iki eleman / üç eleman" | two pointers |
| "ardışık alt dizi / pencere" | sliding window |
| "aralık toplamı, çok kez sorgulanıyor" | prefix sum |
| "en büyük/küçük k tane" | heap |
| "en son eklenen önce" / "parantez, geçmiş" | stack |
| "en yakın, katman katman" | BFS |
| "tüm yolları dene, geri dön" | DFS + backtracking |
| "bağımlılık sırası" | topological sort |
| "gruplar, birleştir, aynı kümede mi" | union-find |
| "sıralı ve monoton, cevabı daralt" | binary search |
| "önek / kelime araması" | trie |
| "seçim yap, alt problemler örtüşüyor" | DP |
| "her adımda yerel en iyi yeterli (kanıtla!)" | greedy |

## Görevler

- [ ] Big O, array, hash map, set, stack, queue, linked list.
- [ ] Tree, heap, trie, graph.
- [ ] Binary search ve sorting desenleri.
- [ ] DFS / BFS.
- [ ] Two pointers, sliding window, prefix sum.
- [ ] Dynamic programming temel desenleri.
- [ ] Her seansta 5 problem; her çözümden sonra 4 soruyu yaz: neden bu veri yapısı, neden bu algoritma, zaman/alan karmaşıklığı, daha iyisi var mı?
- [ ] 40–60 kaliteli problem biriktir — sayı değil, desen tekrarı önemli.

## Kanıt dosyası

`evidence/PATTERNS.md` — bu bir çözüm arşivi **değil**, bir tanıma kılavuzu.
Her desen için:

```markdown
### Desen: Sliding window
**Tanıma ipucu:** ardışık alt dizi + "en uzun/en kısa/en fazla k" ifadesi
**İskelet:** <10 satırlık şablon kod>
**Örnek problem:** <ad + link>
**Tuzak:** pencereyi ne zaman daraltmalı — koşul bozulunca mı, boyut aşılınca mı
**Karmaşıklık:** O(n) zaman, O(1)–O(k) alan
```

Ayrıca bir ilerleme tablosu tut: tarih / problem / desen / kendi başıma mı çözdüm /
tekrar tarihi.

## Kapıyı geçme ölçütü

Yeni bir problemde "brute force yapabilirim" yerine "bu erişim deseni hash map
istiyor" diyebiliyorsun.

Bu kapı kapanmaz; ölçütü her ay yeniden uygula.

## Kaynaklar

- [NeetCode 150](https://neetcode.io/practice) — desen bazlı sıralı liste; bu roadmap için en uygun set.
- [Grokking Algorithms](https://www.manning.com/books/grokking-algorithms) — görsel, hızlı okunur giriş.
- [Algorithms, 4th Edition](https://algs4.cs.princeton.edu/home/) (Sedgewick) — referans derinlik.
- [VisuAlgo](https://visualgo.net/) — veri yapılarını adım adım görselleştirir.
- [Big-O Cheat Sheet](https://www.bigocheatsheet.com/)
- [LeetCode Patterns](https://seanprashad.com/leetcode-patterns/) — desen etiketli problem listesi.
