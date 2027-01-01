---
id: lang-static-vs-dynamic-typing
baslik: Statik ve dinamik, güçlü ve zayıf tip farkı nedir? TypeScript nerede?
soru_en: Explain static vs dynamic and strong vs weak typing. Where does TypeScript fit, and what does "unsound" mean in practice?
konu: derleyiciler
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 6
etiketler: ["type-system","typescript","python","java"]
kaynaklar: ["ios:lang-static-vs-dynamic-typing"]
ilgili: ["lang-type-erasure-mcq","ts-runtime-vs-compile-time","ts-inference-structural-typing"]
sahip: w4
---
## Soru

İki ekseni ayır ve JavaScript, Python, Java, TypeScript’i yerleştir. “TypeScript’in tip sistemi unsound” cümlesini, derlenip çalışınca patlayan bir örnekle göster.

## İpuçları

1. Bir eksen tipin **ne zaman** kontrol edildiğini sorar.
2. Diğeri dilin **kendiliğinden** ne kadar dönüştürdüğünü sorar. `'5' * 2` Python’da ve JavaScript’te ne verir?
3. Boş bir dizinin ilk elemanının tipi TypeScript’e göre ne?

## Kısa cevap

Statik dil tipleri derlemede, dinamik dil çalışırken denetler. Güçlü ve zayıf ise örtük dönüşümün ne kadar serbest olduğunu anlatır. ==TypeScript statik ve yapısaldır ama bilerek unsound’dur: derlenen kodda değerin tipi, yazan tipten farklı olabilir.==

## Cevap

### İki eksen

| | Güçlü | Zayıf |
|---|---|---|
| Statik | Java, Rust | C |
| Dinamik | Python, Ruby | JavaScript |

- Python: `'5' + 2` `TypeError` verir.
- JavaScript: `'5' + 2` → `'52'`, `'5' * 2` → `10`.

“Güçlü” ve “zayıf” kesin tanımlı terimler değildir, kullanırken ne kastettiğini söyle.

### Nominal ve structural

Java’da tipin **adı** önemlidir: aynı alanlara sahip iki sınıf birbirinin yerine geçmez. TypeScript’te **şekil** önemlidir:

```ts
interface HasId { id: string }
const order = { id: 'o1', total: 500 }
const x: HasId = order            // şekli uyuyor, yeter
```

### TypeScript nerede?

Statik, yapısal ve aşamalıdır (gradual): tip yazmadığın yerde `any` ile devam edebilirsin. Kontrolden sonra tipler silinir, çalışan şey düz JavaScript’tir.

### Unsound ne demek?

Sound bir sistemde derlenen kodun tipi her zaman doğrudur. TypeScript kolaylık için bazı açıklara izin verir:

```ts
const xs: string[] = []
xs[0].toUpperCase()                       // derlenir, çalışınca TypeError

const user = JSON.parse(body) as User     // denetim yok

const dogs: Dog[] = []
const animals: Animal[] = dogs            // izinli
animals.push(cat)                         // dogs içinde artık kedi var
```

### Ne yaparsın?

- `strict` ve `noUncheckedIndexedAccess` aç. İkincisi `xs[0]` tipini `string | undefined` yapar.
- `any` yerine `unknown` kullan.
- ==Dışarıdan gelen her veriyi sınırda doğrula:== istek gövdesi, `localStorage`, üçüncü parti API. Zod ya da Valibot bunu tek şemayla yapar.

### Takas

Statik tip, hatayı erken bulur ve refactor’u güvenli kılar. Bedeli ek kod ve öğrenme süresidir. Kısa ömürlü bir script’te dinamik dil daha hızlıdır, çok kişinin yıllarca dokunacağı kodda statik tip kazanır.

## Aklında kalsın

- Statik: ne zaman. Güçlü: ne kadar dönüşüm.
- Java ad, TypeScript şekil karşılaştırır.
- TypeScript’in tipi çalışma anında garanti değildir.

## Tuzaklar

- “Statik tipli dil güçlü tiplidir” demek.

## Devamı sorulabilir

- Type inference nedir, dinamik tipten farkı ne?
- Branded type hangi sorunu çözer?
