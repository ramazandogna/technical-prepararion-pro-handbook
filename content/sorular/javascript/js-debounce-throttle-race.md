---
id: js-debounce-throttle-race
baslik: Debounce’lu arama kutusu neden hâlâ eski sonucu gösterebiliyor?
soru_en: A debounced search box still sometimes shows results for an older query. Why, and how do you fix it?
konu: javascript
zorluk: orta
onem: sart
tur: hata-bul
dakika: 8
etiketler: ["abortcontroller","race-condition","fetch","debounce"]
kaynaklar: ["ios:js-debounce-throttle-race"]
ilgili: ["cs-warm-debounce","js-mc-fetch-retry-timeout","fe-coding-react-component","react-useeffect-pitfalls"]
sahip: w2
---
## Soru

Arama 300 ms debounce’lu. Kullanıcı “rea” yazıp duruyor, sonra “react” yazıyor. Ekranda bazen “rea” sonuçları kalıyor. Neden? İki farklı düzeltme yaz.

```js
const onInput = debounce(async (q) => {
  const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
  render(await res.json())
}, 300)
```

## İpuçları

1. Debounce neyi azaltır: istek sayısını mı, yanıt süresini mi?
2. Yolda iki istek var. Hangisinin önce biteceğini kim belirler?
3. Yeni istek başlarken eskisini durdurmanın ya da yanıtını yok saymanın bir yolu gerekir.
4. `controller?.abort()` ile eskisini iptal et ve `AbortError` hatasını yut. Ya da `const id = ++latest` tut, `id !== latest` ise yanıtı at.

## Kısa cevap

Debounce kaç istek gideceğini azaltır, yanıtların hangi sırayla geleceğini belirlemez. ==Geç gelen eski yanıt, yeni yanıtın üstüne yazar: bu bir race condition.== Yeni istekte eskisini `AbortController` ile iptal et ya da istek numarasıyla eski yanıtı yok say.

## Cevap

### Ne oluyor?

```text
t=0     "rea"   isteği gider    (yavaş, 900 ms)
t=400   "react" isteği gider    (hızlı, 100 ms)
t=500   "react" yanıtı gelir    ekran doğru
t=900   "rea"   yanıtı gelir    ekran yanlış
```

Debounce süresini uzatmak hatayı seyrekleştirir, yok etmez.

### Çözüm 1: eski isteği iptal et

```ts
let controller: AbortController | undefined

async function search(q: string) {
  controller?.abort()
  const current = (controller = new AbortController())
  try {
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
      signal: current.signal,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    render(await res.json())
  } catch (err) {
    if (current.signal.aborted) return // bilerek iptal ettik
    throw err
  }
}
```

İptal, gövde okunurken gelirse `res.json()` da reject olur. Böylece eski veri ekrana ulaşmaz. Sunucu işi durdurmak zorunda değildir ama tarayıcı bağlantıyı boşa çıkarır.

### Çözüm 2: istek numarası

İş iptal edilemiyorsa, örneğin bir SDK sinyal kabul etmiyorsa:

```ts
let latest = 0

async function searchById(q: string) {
  const id = ++latest
  const items = await sdk.search(q)
  if (id !== latest) return // daha yeni bir arama başladı
  render(items)
}
```

Bu yol eski yanıtı yok sayar ama istek yine de tamamlanır.

### Framework’te yeri

==İptal kodunun doğal yeri framework’ün temizlik fonksiyonudur.==

- **React:** `useEffect` içinden `return () => controller.abort()` döndür.
- **Vue 3.5+:** watcher içinde `onWatcherCleanup(() => controller.abort())` çağır.
- **TanStack Query:** query fonksiyonuna gelen `signal` değerini `fetch` çağrısına ver. Her sorgu kendi anahtarıyla saklandığı için eski yanıt yeni sorgunun yerine geçmez.

## Aklında kalsın

- Debounce sayıyı azaltır, sırayı garanti etmez.
- İptal edilebiliyorsa `AbortController` kullan.
- İptal edilemiyorsa istek numarasıyla eski yanıtı at.
- İptal hatasını kullanıcıya hata gibi gösterme.

## Tuzaklar

- Çözüm diye debounce süresini artırmak.
- `AbortError` yüzünden ekranda hata mesajı göstermek.
- Yükleniyor durumunu iptal edilen isteğin `finally` bloğunda kapatmak. Yeni istek hâlâ sürüyor olabilir.

## Devamı sorulabilir

- Aynı sorgu tekrar yazılırsa sonucu nasıl cache’lersin?
- Bu yarışı testte nasıl tekrar üretirsin?
