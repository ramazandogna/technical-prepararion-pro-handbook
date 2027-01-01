---
id: js-usedebounce-render-bug
baslik: Bu useDebounce hook’u neden her tuşta istek atıyor?
soru_en: This useDebounce hook still fires once per keystroke. Why, and how do you fix it?
konu: javascript
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 7
etiketler: ["react","debounce","useref","closure"]
kaynaklar: ["repo:hands-on-build-drills/1-write-debounce-and-throttle/src/utils/helpers.ts"]
ilgili: ["cs-warm-debounce","fe-js-closure","js-debounce-throttle-race"]
sahip: w2
---
## Soru

Bileşen her tuşta state güncelliyor. Debounce’a rağmen her harf için bir istek gidiyor. Nedenini bul ve düzelt.

```tsx
function useDebounce<Args extends unknown[]>(func: (...args: Args) => void, delay: number) {
  let timer = 0
  return (...args: Args) => {
    clearTimeout(timer)
    timer = setTimeout(() => func(...args), delay)
  }
}

function Search() {
  const [text, setText] = useState('')
  const search = useDebounce((q: string) => fetchResults(q), 300)
  return <input value={text} onChange={(e) => { setText(e.target.value); search(e.target.value) }} />
}
```

## İpuçları

1. Bu kod React dışında, tek kez çağrılsa doğru çalışır. React bileşeni kaç kez çağırır?
2. Her render’da `let timer = 0` satırı yeniden çalışır. Önceki zamanlayıcının kimliği nerede?
3. Render’lar arasında yaşayan ama değişince render tetiklemeyen değer nerede tutulur?
4. Zamanlayıcıyı `useRef` içine al. Son `func` değerini de bir ref’te tut ve kapanırken temizle.

## Kısa cevap

`timer` hook gövdesinde tanımlı, yani her render yeni bir `timer` ve yeni bir fonksiyon üretiyor. Önceki zamanlayıcı hiç iptal edilmiyor. ==Render’lar arasında yaşaması gereken değer `useRef` içinde durmalı.==

## Cevap

### Ne oluyor?

```text
"r"  render 1, timer A kuruldu, setText yeni render istedi
"e"  render 2, yeni closure, timer = 0, clearTimeout(0) boşa gitti, timer B kuruldu
300 ms sonra A da B de çalışır
```

Debounce’un dayandığı closure her render’da sıfırlanıyor. Yani debounce değil, yalnızca gecikme var.

### Düzeltilmiş hook

```tsx
function useDebouncedCallback<Args extends unknown[]>(
  func: (...args: Args) => void,
  delay: number,
) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const latest = useRef(func)

  useEffect(() => {
    latest.current = func // her render'dan sonra son fonksiyonu sakla
  })

  useEffect(() => () => clearTimeout(timer.current), []) // kapanırken temizle

  return useCallback(
    (...args: Args) => {
      clearTimeout(timer.current)
      timer.current = setTimeout(() => latest.current(...args), delay)
    },
    [delay],
  )
}
```

- `timer` ref’i bütün render’larda aynı nesnedir, eski zamanlayıcı gerçekten iptal olur.
- ==`latest` ref’i stale closure’ı önler:== gecikme dolunca en son props ve state’i gören fonksiyon çalışır.
- Temizlik, kapanan bileşen için istek gitmesini engeller.

### Daha basit seçenek: değeri debounce et

Çoğu arama kutusunda fonksiyon yerine değeri geciktirmek yeterlidir:

```tsx
const debouncedText = useDebouncedValue(text, 300)
useEffect(() => {
  if (debouncedText) fetchResults(debouncedText)
}, [debouncedText])
```

`useDebouncedValue`, değeri `setTimeout` ile state’e yazan ve temizlikte `clearTimeout` çağıran kısa bir hook’tur.

### useThrottle’da aynı ders

Throttle hook’unda son çalışma zamanını `useRef` içinde tutmak doğrudur. Ama `func` her render’da değişiyorsa `useCallback([func, delay])` de her render’da yeni fonksiyon üretir ve ona bağlı effect listener’ı sürekli söküp takar. Çözüm yine `latest` ref’idir.

## Aklında kalsın

- Hook gövdesindeki `let` her render’da sıfırlanır.
- Kalıcı ama render istemeyen değer: `useRef`.
- Son callback’i ref’te tut.
- Zamanlayıcıyı unmount sırasında temizle.

## Tuzaklar

- `useMemo(() => debounce(fn, 300), [])` yazıp `fn` içindeki eski state’i görmek.
- Ref’i render sırasında yazmak. React bunu önermez, effect içinde yaz.

## Devamı sorulabilir

- `useDeferredValue` bu sorunu çözer mi? İstek sayısını azaltır mı?
- Bu hook’u sahte zamanlayıcıyla nasıl test edersin?
