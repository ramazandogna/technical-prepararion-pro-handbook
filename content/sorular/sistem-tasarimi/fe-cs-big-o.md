---
id: fe-cs-big-o
baslik: Big-O nedir, arayüz kodunda O(n²) nereye saklanır?
soru_en: What is Big-O notation? Give examples of where complexity matters in frontend code.
konu: sistem-tasarimi
zorluk: kolay
onem: iyi
tur: kod
dakika: 6
etiketler: ["big-o","javascript","performance","set","map"]
kaynaklar: ["sbe:fe-cs-big-o"]
ilgili: ["cs-big-o-analysis","be-dsa-bigo","fe-js-collections","fe-arch-performance"]
sahip: w6
---
## Soru

Big-O neyi ölçer? Bu bileşen 5.000 ürün ve 2.000 seçili id ile yazarken takılıyor. Karmaşıklığını söyle ve düzelt.

```tsx
function ProductList({ products, selectedIds, query }: Props) {
  const visible = products
    .filter((p) => selectedIds.includes(p.id))
    .filter((p) => p.name.includes(query))
    .sort((a, b) => a.name.localeCompare(b.name))
  return <ul>{visible.map((p) => <li key={p.id}>{p.name}</li>)}</ul>
}
```

## İpuçları

1. `includes` bir dizide nasıl arar? Bunu her ürün için yaptığında kaç karşılaştırma olur?
2. Hangi veri yapısı “var mı?” sorusuna ortalama sabit sürede cevap verir?
3. Kullanıcı her tuşa bastığında hangi adımların gerçekten yeniden çalışması gerekir?

## Kısa cevap

Big-O, girdi büyüdükçe işin nasıl büyüdüğünü anlatır, sabitleri atar. Buradaki `filter` içindeki `includes` O(n·m)’dir, en kötü durumda 10 milyon karşılaştırma eder. ==`selectedIds`’i `Set`’e çevirmek aramayı O(n + m)’ye indirir.==

## Cevap

![JavaScript yapılarının Big-O tablosu](img/fe-js-bigo.png)

### Büyüme sınıfları

| Sınıf | Örnek | n = 10.000 için kabaca |
|---|---|---|
| O(1) | `Map.get`, `Set.has` (ortalama) | 1 |
| O(log n) | Sıralı dizide binary search | 14 |
| O(n) | Tek döngü, `includes`, `find` | 10.000 |
| O(n log n) | `sort` | 130.000 |
| O(n²) | Döngü içinde `find` | 100.000.000 |

Üç ayrıntı:

- **En kötü ve ortalama durum** farklı olabilir. Hash tablosunda arama ortalama O(1), kötü dağılımda daha yavaştır.
- **Alan karmaşıklığı** da sayılır. `Set` hız için O(m) ek bellek kullanır.
- Küçük n’de sabitler baskındır. 10 elemanlı dizide `includes` gayet iyidir.

### Düzeltme

```tsx
function ProductList({ products, selectedIds, query }: Props) {
  // yalnız products ya da selectedIds değişince: O(m + n + k log k)
  const selected = useMemo(() => {
    const ids = new Set(selectedIds)
    return products
      .filter((p) => ids.has(p.id))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [products, selectedIds])

  // her tuşta: O(k)
  const visible = selected.filter((p) => p.name.includes(query))

  return <ul>{visible.map((p) => <li key={p.id}>{p.name}</li>)}</ul>
}
```

Üç değişiklik var: dizi araması `Set`’e geçti, sıralama tuş vuruşundan çıktı, her tuşta yalnız ucuz süzme kaldı. `filter` yeni dizi döndürdüğü için `sort` prop’u değiştirmez. React Compiler açıksa `useMemo`’yu elle yazman gerekmeyebilir, ama compiler O(n²)’yi O(n)’e çevirmez.

Hâlâ takılıyorsa darboğaz hesap değil DOM’dur: binlerce `<li>`. Listeyi sanallaştır.

### Arayüzde sık görülen O(n²)

```js
// her sipariş için kullanıcı aramak: O(n*m)
orders.map((o) => ({ ...o, user: users.find((u) => u.id === o.userId) }))

// önce Map kur: O(n+m)
const byId = new Map(users.map((u) => [u.id, u]))
orders.map((o) => ({ ...o, user: byId.get(o.userId) }))

// reduce içinde spread: her adımda kopyalar, O(n²)
items.reduce((acc, x) => ({ ...acc, [x.id]: x }), {})
Object.fromEntries(items.map((x) => [x.id, x]))   // O(n)

// benzersizleştirme
const yavas = arr.filter((x, i) => arr.indexOf(x) === i)   // O(n²)
const hizli = [...new Set(arr)]                            // O(n)
```

==Kural: döngü içinde `find`, `includes` ya da `indexOf` gördüğünde dur ve `Map` ya da `Set` düşün.==

### Ölçmeden karar verme

Chrome Performance panelinde uzun görevi bul. 50 elemanlı listede iki katlı döngü kimseyi yavaşlatmaz, kodu okunmaz hale getirmeye değmez.

## Aklında kalsın

- Big-O büyüme hızıdır, süre değildir.
- Döngü içinde arama: `Set` ya da `Map`.
- Pahalı hesabı değişmeyen veriye bağla.
- Hesap hızlıysa sıradaki şüpheli DOM.

## Tuzaklar

- Her render’da `new Set(...)` kurup kazancı azaltmak.
- Küçük listede erken iyileştirme yapmak.

## Devamı sorulabilir

- `query` de ağırlaşırsa `useDeferredValue` ne sağlar?
- Aynı aramayı sunucuya taşımak ne zaman doğru olur?
