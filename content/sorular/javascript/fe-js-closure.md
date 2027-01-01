---
id: fe-js-closure
baslik: Closure nedir ve React’te neden “stale closure” hatasına yol açar?
soru_en: What is a closure? Give real uses, then explain the stale closure problem in React.
konu: javascript
zorluk: orta
onem: sart
tur: kavram
dakika: 5
etiketler: ["closure","react","stale-closure"]
kaynaklar: ["sbe:fe-js-closure"]
ilgili: ["js-closures-scope-hoisting","cs-warm-debounce","js-mc-curry-memoize","react-useeffect-pitfalls"]
sahip: w2
---
## Soru

Closure’ı tanımla ve iki gerçek kullanım örneği ver. Sonra aşağıdaki sayacın neden 1’de takıldığını açıkla ve düzelt.

```jsx
function Timer() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setCount(count + 1), 1000)
    return () => clearInterval(id)
  }, [])

  return <p>{count}</p>
}
```

## İpuçları

1. Bir fonksiyon, tanımlandığı yerdeki değişkenlere dıştaki fonksiyon bittikten sonra da erişebilir mi?
2. Her render `Timer` fonksiyonunu baştan çalıştırır. Kaç farklı `count` sabiti oluşur?
3. Dependency array boş. Interval callback’i hangi render’da oluşturuldu, hangi `count` değerini görüyor?
4. `setCount` bir fonksiyon da alır. Güncel değeri sana React verebilir.

## Kısa cevap

==Closure, bir fonksiyonun tanımlandığı kapsamdaki değişkenlere erişimini korumasıdır.== Private state, debounce ve memoize bununla çalışır. React’te eski render’da oluşmuş bir callback o render’ın değerini görmeye devam eder, buna stale closure denir.

## Cevap

### Tanım

```js
function createCounter() {
  let count = 0 // dışarıdan erişilemez
  return {
    inc: () => ++count,
    get: () => count,
  }
}

const c = createCounter()
c.inc()
c.inc()
console.log(c.get()) // 2
console.log(c.count) // undefined
```

`createCounter` bitti ama `inc` ve `get` hâlâ `count` değişkenine bağlı. Değişken, ona erişen bir fonksiyon yaşadığı sürece bellekte kalır.

### Nerede kullanırsın?

- **Veri gizleme:** yukarıdaki sayaç gibi.
- **Fonksiyon fabrikası:** `const withTax = (rate) => (price) => price * (1 + rate)`.
- **Çağrılar arasında durum saklama:** debounce zamanlayıcısı, memoize cache’i.
- **Event handler’lar:** React ve Vue’da props ya da state okuyan her callback.

### Sayaç neden 1’de takılır?

İlk render’da `count` 0’dır. Effect yalnızca bir kez çalışır ve interval callback’i o `count` sabitini tutar. Her saniye `setCount(0 + 1)` çağrılır. Yeni render’ların `count` değerleri başka sabitlerdir, eski callback onları görmez.

### Düzeltme

Yeni değer eskisine bağlıysa ==fonksiyon biçimi en temiz çözümdür, çünkü güncel değeri React verir.==

```jsx
useEffect(() => {
  const id = setInterval(() => setCount((c) => c + 1), 1000)
  return () => clearInterval(id)
}, [])
```

Callback içinde state’i okuman gerekiyorsa iki seçenek daha var:

- `count` değerini dependency array’e ekle. Interval her değişimde yeniden kurulur.
- Effect’in yeniden çalışmasını istemiyorsan React 19.2 ile gelen `useEffectEvent` kullan. Effect içinden çağrılan bu fonksiyon hep son değerleri görür.

ESLint’in `react-hooks/exhaustive-deps` kuralı bu hatayı daha kod yazarken gösterir.

## Aklında kalsın

- Closure, fonksiyon ile tanımlandığı kapsamın birlikte yaşamasıdır.
- Her render kendi props ve state sabitlerini üretir.
- Eski callback eski render’ın değerini görür.
- Öncekine bağlı güncellemede `setX((x) => ...)` yaz.

## Tuzaklar

- Uyarıyı susturmak için `exhaustive-deps` kuralını kapatmak. Hata gizlenir, çözülmez.
- Closure’ın büyük bir nesneyi bellekte tuttuğunu unutmak. Uzun yaşayan callback, yakaladığı veriyi de yaşatır.

## Devamı sorulabilir

- Vue’da `setInterval(() => count.value++)` neden bu hatayı vermez?
- Closure ile `#private` alan arasında nasıl seçim yaparsın?
