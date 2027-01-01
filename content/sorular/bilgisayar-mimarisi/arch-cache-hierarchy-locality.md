---
id: arch-cache-hierarchy-locality
baslik: Aynı matrisi satır satır gezmek neden sütun sütun gezmekten hızlı?
soru_en: Describe the memory hierarchy, cache lines and locality. Why does traversing a 2D array row by row beat going column by column?
konu: bilgisayar-mimarisi
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 7
etiketler: ["cpu-cache","locality","performans","javascript"]
kaynaklar: ["ios:arch-cache-hierarchy-locality"]
ilgili: ["arch-arrays-vs-linked-lists","arch-latency-numbers","arch-false-sharing"]
sahip: w4
---
## Soru

İki döngü aynı sayıda toplama yapıyor ama A, B’den birkaç kat hızlı. Nedenini cache line, temporal locality ve spatial locality ile açıkla.

```js
const N = 4096
const grid = new Float64Array(N * N) // index = satır * N + sütun
let sum = 0

// A
for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) sum += grid[r * N + c]
// B
for (let c = 0; c < N; c++) for (let r = 0; r < N; r++) sum += grid[r * N + c]
```

## İpuçları

1. Big-O ikisinde de aynı. Fark işlem sayısında değil, belleğe erişim sırasında.
2. CPU bellekten tek sayı değil, 64 byte’lık blok alır.
3. A’da ardışık erişimler 8 byte arayla. B’de kaç byte?
4. B, aldığı bloktaki diğer 7 sayıyı kullanmadan önce kaç blok daha yükler?

## Kısa cevap

CPU belleği genelde 64 byte’lık cache line’lar halinde yükler. A bitişik sayıları okuduğu için bir yüklemeyle 8 sayı işler, B her adımda 32 KB atlayıp yeni bir line ister. ==Aynı Big-O, farklı cache davranışı demek olabilir.==

## Cevap

### Bellek hiyerarşisi

Değerler yaklaşıktır, önemli olan büyüklük sırasıdır.

| Katman | Boyut | Gecikme |
|---|---|---|
| L1 (çekirdek başına) | 32 ile 64 KB civarı | ~1 ns |
| L2 | 0,5 ile birkaç MB | birkaç ns |
| L3 (çoğunlukla ortak) | 8 ile 100+ MB | ~10 ile 20 ns |
| RAM | GB’lar | ~100 ns |
| NVMe SSD | TB’lar | ~20 ile 100 µs |

RAM’e gitmek, L1’e gitmekten yaklaşık 100 kat yavaştır. Cache bu farkı gizlemek için vardır.

### Locality

- **Temporal:** yeni kullanılan veri yakında yine kullanılır. Döngü değişkeni gibi.
- **Spatial:** kullanılan verinin komşusu yakında kullanılır. Dizi elemanları gibi.

Cache line spatial locality’ye oynanan bahistir. Bir `Float64` istersin, 7 komşusu da gelir. Donanımdaki prefetcher düzenli ilerlediğini fark edince sonraki line’ları önceden getirir.

### A ve B

```text
A: 0, 8, 16, 24 ...        8 elemanda bir yeni line, prefetcher yetişir
B: 0, 32768, 65536 ...     her erişimde yeni line
```

B bir sütunu bitirip ilk satıra döndüğünde, baştaki line çoktan cache’ten atılmış olabilir. Ayrıca her adım başka bir bellek sayfasına düştüğü için TLB (adres çevirisi cache’i) de zorlanır. Farkın kaç kat olduğu işlemciye bağlıdır, kendi makinende `performance.now()` ile ölç.

### Kod yazarken

- Sık gezilen veriyi bitişik tut: dizi, typed array.
- Veriyi bellekteki sırasıyla işle.
- Büyük matris işlemlerini cache’e sığan bloklara böl.
- Sıcak döngüde dağınık nesne zincirlerinden kaçın.
- Çok thread’li kodda **false sharing**’e dikkat et: farklı değişkenler aynı line’daysa iki çekirdek birbirini yavaşlatır.

==Bu ayar yalnız sıcak döngüde değer.== 100 elemanlık listede okunabilirlik kazanır.

## Aklında kalsın

- Cache line genelde 64 byte’tır.
- RAM, L1’den yaklaşık 100 kat yavaştır.
- Sırayla gez, atlama.
- Big-O cache’i görmez.

## Tuzaklar

- “İkisi de O(n²), aynı hızdadır” demek.

## Devamı sorulabilir

- Bir nesne dizisi yerine alan başına ayrı dizi tutmak (struct of arrays) ne kazandırır?
- PostgreSQL neden satırları 8 KB’lık sayfalarda saklar?
