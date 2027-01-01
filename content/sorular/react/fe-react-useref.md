---
id: fe-react-useref
baslik: useRef ne zaman useState’in yerini alır?
soru_en: What is useRef for, and how does it differ from useState?
konu: react
zorluk: kolay
onem: iyi
tur: kavram
dakika: 4
etiketler: ["react","useref","dom"]
kaynaklar: ["sbe:fe-react-useref"]
ilgili: ["react-memo-callback-ref","fe-react-forms","react-state-snapshot-batching"]
sahip: w1
---
## Soru

`useRef` ne işe yarar? Aşağıdaki sayaç neden ekranda artmıyor? Bir değeri ref’e mi state’e mi koyacağına nasıl karar verirsin?

```jsx
function Counter() {
  const count = useRef(0)
  return <button onClick={() => { count.current++ }}>{count.current}</button>
}
```

## İpuçları

1. `useRef` bir kutu verir: `{ current: ... }`. Kutunun içini değiştirince React’in haberi olur mu?
2. Değer ekranda görünüyor mu? Cevap seçimi belirler.
3. Timer kimliği ve DOM düğümü ekranda görünmez.

## Kısa cevap

`useRef`, render’lar arasında kaybolmayan ve ==değişince render başlatmayan== bir kutu verir. Ekranda görünen değer state’tir, görünmeyen değer (DOM düğümü, timer kimliği) ref olabilir. Soruda sayı artar ama yeni render olmadığı için ekran değişmez.

## Cevap

### Fark

| | `useState` | `useRef` |
|---|---|---|
| Değişince render | Evet | Hayır |
| Güncelleme | Setter, sonraki render’da görünür | `ref.current = x`, hemen |
| Render’da okumak | Güvenli | Yapma |
| Kullanım | Ekranı belirleyen veri | DOM, timer, son değer |

### DOM’a erişmek

```tsx
function SearchBox() {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <>
      <input ref={inputRef} />
      <button onClick={() => inputRef.current?.focus()}>Aramaya git</button>
    </>
  )
}
```

### Render’ı ilgilendirmeyen değer

```jsx
function Stopwatch() {
  const [seconds, setSeconds] = useState(0)
  const timer = useRef(null)

  const stop = () => {
    clearInterval(timer.current)
    timer.current = null
  }
  const start = () => {
    if (timer.current) return
    timer.current = setInterval(() => setSeconds((s) => s + 1), 1000)
  }
  useEffect(() => stop, [])

  return <p>{seconds} sn <button onClick={start}>Başlat</button><button onClick={stop}>Dur</button></p>
}
```

Saniye ekranda, state’te. Interval kimliği ekranda değil, ref’te.

### Render sırasında neden dokunmuyoruz?

Render saf olmalı. ==Ref’i render’da okursan çıktı React’in bilmediği bir değere bağlanır.== Event handler ve effect içinde okuyup yazmak güvenlidir. Tek istisna, pahalı bir nesneyi bir kez kurmaktır: `if (ref.current === null) ref.current = new Editor()`.

### React 19: ref artık sıradan prop

```jsx
function TextField({ ref, ...props }) {
  return <input ref={ref} {...props} />
}
```

`forwardRef` sarmalayıcısı gerekmez. Ref callback’i de cleanup fonksiyonu döndürebilir.

## Aklında kalsın

- Ekranda görünüyorsa state, görünmüyorsa ref.
- Ref değişince render olmaz.
- Ref’i render’da değil, handler ve effect’te kullan.

## Tuzaklar

- Ekrandaki veriyi “render azalsın” diye ref’e koymak. Ekran eski kalır.
- Mount’tan önce `ref.current` değerini dolu sanmak.

## Devamı sorulabilir

- React Hook Form neden az render eder? Alanları ref ile okur, her tuşta state güncellemez.
