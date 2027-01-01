---
id: fe-react-state-props
baslik: Props ile state farkı nedir, state ne zaman yukarı taşınır?
soru_en: What is the difference between props and state, and when do you lift state up?
konu: react
zorluk: kolay
onem: sart
tur: kavram
dakika: 5
etiketler: ["react","props","state","batching"]
kaynaklar: ["sbe:fe-react-state-props"]
ilgili: ["react-state-snapshot-batching","fe-react-prop-drilling","react-usereducer-ne-zaman"]
sahip: w1
---
## Soru

Props ile state’in farkını anlat. İki kardeş bileşen aynı veriyi kullanacaksa ne yaparsın? Hangi veriyi state’e hiç koymazsın?

## İpuçları

1. İkisini “sahibi kim?” sorusuyla ayır.
2. Child, prop’u değiştiremez. Parent’taki değeri değiştirmek isterse ne çağırır?
3. Kardeşler birbirini görmez. İkisini de gören en yakın yer neresi?
4. `firstName` ve `lastName` state’teyse `fullName` de state mi olmalı?

## Kısa cevap

Props parent’tan gelen salt okunur girdidir, state bileşenin kendi yönettiği ve değişince yeni render başlatan veridir. Kardeşler aynı veriyi paylaşıyorsa state’i en yakın ortak parent’a taşırım. ==Veri props ile aşağı, olaylar callback ile yukarı akar.==

## Cevap

### Karşılaştırma

| | Props | State |
|---|---|---|
| Sahibi | Parent | Bileşenin kendisi |
| Kim değiştirir? | Yalnızca parent | Bileşen, setter ile |
| Değişince | Parent’ın render’ıyla gelir | Render başlatır |

![Props ile veri geçirme](img/42-fe-props.gif)

### State’i yukarı taşımak

Filtre kutusu ve liste aynı metne ihtiyaç duyuyor. Metni ikisinin parent’ına koy:

```jsx
function ProductPage({ products }) {
  const [query, setQuery] = useState('')
  const visible = products.filter((p) => p.name.includes(query))

  return (
    <>
      <SearchBox value={query} onChange={setQuery} />
      <ProductList items={visible} />
    </>
  )
}

function SearchBox({ value, onChange }) {
  return <input value={value} onChange={(e) => onChange(e.target.value)} />
}
```

`SearchBox` prop’unu değiştirmez, parent’ın verdiği fonksiyonu çağırır. Tek doğruluk kaynağı `ProductPage` olur.

![Parent state’inin child’a props olarak geçmesi](img/44-fe-state-to-props.gif)

### Türetilebilen veriyi state yapma

Yukarıda `visible` state değil, çünkü `products` ve `query` değerinden hesaplanıyor. ==Hesaplayabildiğin değeri state’e koyarsan iki kopyayı eşitlemek zorunda kalırsın.==

### State’i nereye koymalı?

İhtiyaç duyulan **en alt** ortak noktaya. Gereğinden yukarıda duran state, ilgisiz bileşenleri de yeniden render ettirir.

### Setter’ın davranışı

Setter değeri hemen değiştirmez, sonraki render’ı planlar. Aynı olaydaki güncellemeler toplanır (batching). Eski değere bağlı güncellemede fonksiyon ver:

```jsx
setCount(count + 1); setCount(count + 1); setCount(count + 1) // +1
setCount((c) => c + 1); setCount((c) => c + 1); setCount((c) => c + 1) // +3
```

İki satırı ayrı olaylar olarak düşün.

## Aklında kalsın

- Props dışarıdan gelir ve salt okunurdur, state içeride yaşar.
- Ortak veri en yakın ortak parent’a taşınır.
- Türetilebilen değer render sırasında hesaplanır.
- Eski değere bağlı güncelleme fonksiyon ister.

## Tuzaklar

- Prop’u state’e kopyalamak. Parent yeni değer gönderse de kopya eski kalır.
- Child içinde prop olarak gelen nesneyi değiştirmek. React fark etmez, hata bulmak zorlaşır.

## Devamı sorulabilir

- Prop değişince state’i sıfırlamak istersen ne yaparsın?
- State’i çok yukarı taşımak hangi sorunu doğurur?
