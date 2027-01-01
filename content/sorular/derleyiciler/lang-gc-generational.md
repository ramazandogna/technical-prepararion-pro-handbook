---
id: lang-gc-generational
baslik: V8’de garbage collection nasıl çalışır? Neden reference counting değil?
soru_en: How does garbage collection work in V8? Explain reachability, mark-sweep-compact and the generational hypothesis. Why not reference counting?
konu: derleyiciler
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["garbage-collection","v8","node","memory"]
kaynaklar: ["ios:lang-gc-generational"]
ilgili: ["lang-memory-leak-debugging","js-memory-gc-weak-collections","be-jvm-gc"]
sahip: w4
---
## Soru

V8 bir nesnenin silinebileceğini nasıl anlar? Heap neden young ve old olarak ikiye ayrılır? Her nesne için kaç referans olduğunu saymak neden yetmez?

## İpuçları

1. “Kullanılmıyor” ile “ulaşılamıyor” farklıdır. GC hangisini bilebilir?
2. `map` içinde ürettiğin geçici dizi ne kadar yaşar? Çoğu nesne öyledir.
3. `a.b = b; b.a = a` yaz, sonra ikisini de bırak. Sayaçlar kaç kalır?

## Kısa cevap

GC root’lardan başlayıp referansları izler, ulaşamadığını siler. Çoğu nesne genç öldüğü için young generation sık ve ucuz, old generation seyrek temizlenir. ==Reference counting döngüsel referansları asla silemez, tracing GC siler.==

## Cevap

### Ulaşılabilirlik

Root’lar stack, global nesne ve motorun tuttuğu referanslardır. Root’tan ulaşılan her nesne yaşar, bir daha hiç kullanmayacak olsan bile. Memory leak’in kaynağı budur.

### Mark, sweep, compact

1. **Mark:** root’lardan başlar, ulaşılan her nesneyi işaretler.
2. **Sweep:** işaretsizlerin yerini boş listesine ekler.
3. **Compact:** parçalanmış bölgede yaşayanları yan yana taşır ve adresleri günceller.

### İki kuşak

- **Young generation:** küçüktür. Yeni nesne, bir pointer ilerletilerek ayrılır. Alan dolunca Scavenger yaşayanları diğer yarıya kopyalar, geri kalan bir seferde boşalır. ==Maliyet çöpe değil, hayatta kalana bağlıdır.== İki turdan sağ çıkan nesne old’a geçer.
- **Old generation:** uzun yaşayanlar. Mark-sweep-compact ile seyrek temizlenir.
- **Write barrier:** old’dan young’a yazılan referansı not eder. Böylece küçük GC tüm old alanı taramaz.

Büyük GC’nin işaretleme işi çoğunlukla arka plan thread’lerinde ve küçük adımlarla yapılır, JavaScript’in durduğu süre kısalır.

### Neden reference counting değil?

```js
function leak() {
  const parent = {}
  const child = { parent }
  parent.child = child
} // ikisine de ulaşılamaz, ama sayaçları 1’de kalır
```

Her referans atamasında sayaç güncellemek de ek maliyettir. CPython sayaç kullanır ve döngüler için ayrıca bir toplayıcı çalıştırır. Swift’te döngüyü sen `weak` ile kırarsın.

### Node’da izleme

```bash
node --trace-gc server.js                 # her GC’nin türü ve süresi
node --max-old-space-size=1024 server.js  # old generation sınırı, MB
```

Sınıra dayanınca `JavaScript heap out of memory` ile process düşer. Container’da bu sınırı bellek limitinin altında tut.

## Aklında kalsın

- Ölçüt ulaşılabilirliktir.
- Young ucuz ve sık, old pahalı ve seyrek.
- Döngüsel referansı tracing GC temizler.
- `WeakMap` anahtarı yaşatmaz.

## Tuzaklar

- “GC kullanılmayan nesneleri siler” demek.
- Modern motorların reference counting kullandığını söylemek.

## Devamı sorulabilir

- `WeakMap` ile `WeakRef` farkı nedir?
- JVM’de G1’in yaklaşımı V8’inkinden nasıl ayrılır?
