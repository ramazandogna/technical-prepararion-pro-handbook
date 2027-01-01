---
id: react-performance-transitions
baslik: Büyük tabloyu filtrelerken yazma takılıyor: ne yaparsın?
soru_en: Typing in a filter above a 5,000-row table is laggy. How do you diagnose it and what are your options, including useTransition and useDeferredValue?
konu: react
zorluk: orta
onem: iyi
tur: tasarim
dakika: 7
etiketler: ["react","performans","usetransition","usedeferredvalue","concurrent"]
kaynaklar: ["ios:react-performance-transitions","sbe:fe-react-concurrent"]
ilgili: ["react-memo-callback-ref","react-hangi-bilesen-render-olur","react-custom-hook-search"]
sahip: w1
---
## Soru

5.000 satırlı bir tablonun üstündeki filtre kutusuna yazarken harfler geç çıkıyor. Nasıl teşhis edersin, seçeneklerin ne? Concurrent rendering burada nasıl yardım eder?

## İpuçları

1. Kodu değiştirmeden önce: hangi araç neyin, neden ve ne kadar sürede render olduğunu gösterir?
2. Ekranda 30 satır görünüyor. DOM’da kaç satır var?
3. Harfin hemen görünmesi şart, tablonun 100 ms gecikmesi sorun değil. Bu iki güncellemeyi nasıl ayırırsın?
4. `useTransition` güncellemeyi, `useDeferredValue` değeri erteler.

## Kısa cevap

Önce üretim build’inde React Profiler ile ölçerim. Sonra en büyük maliyeti keserim: listeyi sanallaştırır, filtre state’ini input’a yaklaştırırım. ==Input güncellemesi acil, tablo güncellemesi acil değildir; `useDeferredValue` ya da `useTransition` ile ikisini ayırırım.==

## Cevap

### 1. Ölç

- **React DevTools Profiler:** yazarken kaydet. Hangi bileşen, ne kadar sürdü, neden render oldu?
- **Chrome Performance:** 50 ms’yi aşan uzun görevleri bul. Bunlar INP’yi (etkileşimden sonraki boyamaya kadar geçen süre) bozar.
- Üretim build’inde doğrula. Geliştirme build’i belirgin biçimde yavaştır.

### 2. Çözümler, etkisine göre

1. **Sanallaştır.** TanStack Virtual ya da react-window yalnızca görünen satırları çizer.
2. **State’i yakınlaştır.** Filtre metni sayfanın tepesindeyse her tuş bütün sayfayı render eder.
3. **Acil olanı ayır.** Aşağıdaki hook’lar.
4. **Satırı memo’la** ya da React Compiler’ı aç.
5. **İşi taşı.** Çok büyük veride filtrelemeyi sunucuda ya da Web Worker’da yap.

### useDeferredValue

```jsx
function ProductPage({ products }) {
  const [text, setText] = useState('')
  const deferredText = useDeferredValue(text)
  const isStale = text !== deferredText

  return (
    <>
      <input value={text} onChange={(e) => setText(e.target.value)} />
      <div style={{ opacity: isStale ? 0.6 : 1 }}>
        <ProductTable products={products} filter={deferredText} />
      </div>
    </>
  )
}

const ProductTable = memo(function ProductTable({ products, filter }) {
  const rows = products.filter((p) => p.name.includes(filter))
  return <ul>{rows.map((p) => <li key={p.id}>{p.name}</li>)}</ul>
})
```

==Burada `memo` şarttır.== Acil render’da `filter` eski değerinde kalır ve tablo atlanır. Memo olmasaydı tablo her tuşta yine çizilirdi.

### useTransition

Güncellemeyi sen başlatıyorsan kullan:

```jsx
const [isPending, startTransition] = useTransition()
const selectTab = (next) => startTransition(() => setTab(next))
```

| | `useTransition` | `useDeferredValue` |
|---|---|---|
| Neyi erteler? | Setter çağrısını | Bir değeri |
| Ne zaman? | Setter elindeyse | Değer dışarıdan geliyorsa |
| Bekleme bilgisi | `isPending` | Eski ve yeni değeri karşılaştır |

### Neden işe yarar?

Transition render’ı **kesilebilir**. Yeni tuş gelince React yarım kalan tablo render’ını bırakır, önce input’u günceller. Kesme bileşenler arasında olur. Tek bir bileşen 300 ms süren bir döngü çalıştırıyorsa o döngü bölünmez.

### Debounce’tan farkı

Debounce her cihazda sabit süre bekler. Deferred değerde sabit bekleme yoktur: hızlı cihazda hemen, yavaşta uygun olunca güncellenir. Ama ağ isteği sayısını azaltmaz, istek için debounce kullan.

## Aklında kalsın

- Önce ölç, üretim build’inde.
- Uzun listede ilk çözüm sanallaştırmadır.
- Input acil, tablo değildir.
- `useDeferredValue`, memo’lu alt ağaçla işe yarar.

## Tuzaklar

- Kontrollü input’un kendi `setText` çağrısını transition içine almak. Input yazıyı geç gösterir.
- Ölçmeden her yere `useMemo` eklemek.

## Devamı sorulabilir

- Transition içinde Suspense fallback’i neden görünmez?
- Sanallaştırma erişilebilirlik ve sayfa içi arama için ne bozar?
