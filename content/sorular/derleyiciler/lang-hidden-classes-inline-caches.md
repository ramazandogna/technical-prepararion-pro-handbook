---
id: lang-hidden-classes-inline-caches
baslik: Aynı alanlara sahip iki nesne V8’i neden yavaşlatır?
soru_en: Both factories create objects with x and y. Why is len() slower on a mixed array? Explain hidden classes and inline caches.
konu: derleyiciler
zorluk: zor
onem: iyi
tur: hata-bul
dakika: 7
etiketler: ["v8","hidden-class","inline-cache","performans"]
kaynaklar: ["ios:lang-hidden-classes-inline-caches"]
ilgili: ["lang-v8-pipeline","arch-cache-hierarchy-locality"]
sahip: w4
---
## Soru

İki fonksiyon da `x` ve `y` alanlı nesne üretiyor. Karışık dizide `len`, yalnız `makeA` kullanıldığı duruma göre neden yavaş?

```js
function makeA(x, y) { return { x, y } }
function makeB(x, y) { const p = {}; p.y = y; p.x = x; return p }

function len(p) { return Math.sqrt(p.x * p.x + p.y * p.y) }

const points = []
for (let i = 0; i < 1e6; i++) points.push(i % 2 ? makeA(i, i) : makeB(i, i))

let s = 0
for (const p of points) s += len(p)
```

## İpuçları

1. Alan adları aynı, eklenme sırası aynı mı?
2. V8 `p.x`’i her seferinde adıyla aramak istemez. Neyi hatırlayabilir?
3. Hatırladığı bilgi iki farklı nesne düzeni için de geçerli mi?

## Kısa cevap

V8 her nesneye alanlarını, sıralarını ve yerlerini anlatan bir hidden class verir. ==Alanlar farklı sırada eklenince hidden class da farklı olur.== `len` iki düzen gördüğü için her erişimde hangisi olduğunu denetler, tek düzen olsaydı değeri doğrudan okurdu.

## Cevap

### Hidden class

V8’in içinde “Map”, genel olarak “shape” denir. Alan eklendikçe nesne yeni bir shape’e geçer:

```text
makeA: {x, y}               x → 1. yuva, y → 2. yuva
makeB: {} → {y} → {y, x}    y → 1. yuva, x → 2. yuva
```

Aynı sırada üretilen nesneler aynı shape’i paylaşır, yani düzen bilgisi bir kez tutulur.

### Inline cache

Koddaki her `p.x` noktası son gördüğünü hatırlar: “shape S1 ise x birinci yuvada”.

| Durum | Görülen shape | Hız |
|---|---|---|
| Monomorphic | 1 | En hızlı: tek kontrol, doğrudan okuma |
| Polymorphic | 2 ile 4 | Birkaç kontrol |
| Megamorphic | Daha fazla | Genel arama, en yavaş |

Örnekteki `len` polymorphic’tir. Farkı kendi makinende ölç, kat sayısı sürüme ve koda göre değişir.

### Düzeltme

```js
function makeB(x, y) { return { x, y } }   // aynı alan, aynı sıra
```

Alışkanlıklar:

- Tüm alanları baştan ve aynı sırada ver. Sınıf constructor’ı bunu doğal olarak sağlar.
- Sonradan alan ekleme. Değer yoksa `null` ile başlat.
- Sıcak nesnede `delete` kullanma. Nesneyi yavaş sözlük moduna düşürebilir.
- Sıcak dizide tam sayı, kesirli sayı ve nesneyi karıştırma.

### Ne zaman önemser?

Parser, oyun döngüsü, sanal liste ya da büyük veri işleyen kodda. ==Günlük uygulama kodunda okunabilirliği buna feda etme, önce profil al.==

## Aklında kalsın

- Shape = alanlar + sıra + yer.
- Tek shape hızlı, çok shape yavaş.
- Nesneyi tek seferde, aynı sırada kur.

## Tuzaklar

- “Alan adları aynı, o halde shape aynı” demek.

## Devamı sorulabilir

- TypeScript tipi aynı olan iki nesnenin shape’i farklı olabilir mi? (Evet.)
- `{ ...obj, extra: 1 }` neyi değiştirir?
