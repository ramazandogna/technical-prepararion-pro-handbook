---
id: fe-react-useeffect
baslik: useEffect ne işe yarar, ne zaman ona ihtiyacın yoktur?
soru_en: What is useEffect for, how do dependencies and cleanup work, and when do you not need an effect?
konu: react
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["react","useeffect","cleanup"]
kaynaklar: ["sbe:fe-react-useeffect"]
ilgili: ["react-useeffect-pitfalls","react-uselayouteffect-tooltip","fe-react-lifecycle"]
sahip: w1
---
## Soru

`useEffect` ne yapar? Dependency listesi ve cleanup nasıl çalışır? Hangi durumlarda effect yazmaman gerekir?

## İpuçları

1. Effect’in işi “mount olunca çalışmak” değil. Bileşeni neyle eşitliyor?
2. Dependency listesinin üç hali var: hiç yok, boş dizi, dolu dizi.
3. Cleanup iki anda çalışır. Biri unmount, diğeri ne?
4. Bir değeri başka bir state’ten hesaplayabiliyorsan effect’e gerek var mı?

## Kısa cevap

==`useEffect`, commit’ten sonra bileşeni React dışındaki bir sistemle eşitler: abonelik, timer, DOM API’si, ağ.== Dependency değişince önce eski cleanup, sonra yeni effect çalışır. Veri türetmek ya da kullanıcı olayına tepki vermek için effect gerekmez.

## Cevap

### Ne zaman çalışır?

| Yazım | Çalıştığı an |
|---|---|
| `useEffect(fn)` | Her commit’ten sonra |
| `useEffect(fn, [])` | Mount’tan sonra |
| `useEffect(fn, [a, b])` | Mount’ta ve `a` ya da `b` değiştiğinde |

Karşılaştırma `Object.is` ile yapılır. Her render’da yeniden oluşan nesne ya da fonksiyon dependency ise effect de her render’da çalışır.

### Cleanup sırası

```jsx
useEffect(() => {
  const socket = connect(roomId)
  return () => socket.close()
}, [roomId])
```

`roomId` “a”dan “b”ye geçince:

```text
1. yeni render (roomId = "b")
2. cleanup: "a" bağlantısı kapanır
3. effect:  "b" bağlantısı açılır
```

StrictMode geliştirme ortamında mount sırasında bu döngüyü bir kez fazladan çalıştırır. Amaç eksik cleanup’ı göstermektir, üretimde olmaz.

### Effect gerekmeyen üç durum

**1. Türetilmiş veri.** Render sırasında hesapla:

```jsx
// Gereksiz: fazladan bir render ve eski değerin göründüğü bir an
const [fullName, setFullName] = useState('')
useEffect(() => setFullName(`${first} ${last}`), [first, last])

// Doğru
const fullName = `${first} ${last}`
```

**2. Kullanıcı olayı.** “Satın al” isteğini butonun handler’ında gönder. Effect neden çalıştığını bilmez, handler bilir.

**3. Prop değişince state sıfırlamak.** Bileşene `key={userId}` ver.

### Veri çekmek

Effect ile olur ama race condition’a karşı iptal gerekir:

```jsx
useEffect(() => {
  const controller = new AbortController()
  fetch(`/api/users/${id}`, { signal: controller.signal })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then(setUser)
    .catch((e) => { if (e.name !== 'AbortError') setError(e) })
  return () => controller.abort()
}, [id])
```

Üretimde cache, tekrar deneme ve istek birleştirme için TanStack Query ya da framework’ün veri katmanı daha uygundur.

### `useLayoutEffect` farkı

`useLayoutEffect` tarayıcı ekranı boyamadan önce senkron çalışır. Yalnızca ölçüm yapıp titremeyi önlemek için kullan.

## Aklında kalsın

- ==Dependency bir zamanlama ayarı değil, okunan değerlerin listesidir.==
- Cleanup, sonraki effect’ten önce ve unmount’ta çalışır.
- Hesaplanabilen değer için effect yazma.
- Olayın mantığı handler’da durur.

## Tuzaklar

- Effect fonksiyonunu `async` yapmak. Promise döner, React cleanup fonksiyonu bekler. İçeride ayrı bir async fonksiyon tanımla.
- Eksik dependency bayat değer, her render’da yenilenen nesne sonsuz döngü üretebilir.

## Devamı sorulabilir

- Effect neden iki kez çalışıyor ve bunu nasıl ele alırsın?
- Vue’daki `watch` ile farkı nedir?
