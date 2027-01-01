---
id: cs-warm-debounce
baslik: debounce ve throttle fonksiyonlarını sıfırdan nasıl yazarsın?
soru_en: Implement debounce and throttle from scratch. What is the difference, and when do you use each?
konu: javascript
zorluk: orta
onem: sart
tur: kod
dakika: 12
etiketler: ["debounce","throttle","closure","timer"]
kaynaklar: ["ios:cs-warm-debounce","sbe:fe-coding-debounce"]
ilgili: ["js-debounce-throttle-race","js-usedebounce-render-bug","fe-js-closure","fe-coding-react-component"]
sahip: w2
---
## Soru

`debounce(fn, wait)` ve `throttle(fn, interval)` yaz.

- `debounce` son çağrıdan `wait` ms sonra bir kez, **en son argümanlarla** çalışsın ve `cancel()` sunsun.
- `throttle` her `interval` içinde en fazla bir kez çalışsın, son çağrıyı da kaçırmasın.
- Dönen fonksiyon `fn` ile aynı parametreleri kabul etsin.

## İpuçları

1. Çağrılar arasında neyi hatırlaman gerekiyor? Bu değişken dönen fonksiyonun içinde mi, dışında mı durmalı?
2. `debounce`: her çağrıda eski zamanlayıcıyı sil, yenisini kur.
3. `throttle`: en son ne zaman çalıştığını sakla. Süre dolmadıysa kalan süre için tek bir zamanlayıcı kur.
4. Parametre tiplerini korumak için demet üzerinde generic kullan: `<A extends unknown[]>(fn: (...args: A) => void, ...)`.

## Kısa cevap

`debounce` çağrılar durunca bir kez çalışır, arama kutusu için uygundur. `throttle` belirli aralıkta en fazla bir kez çalışır, scroll için uygundur. ==İkisi de durumunu closure içinde saklar.==

## Cevap

### debounce

```ts
function debounce<A extends unknown[]>(fn: (...args: A) => void, wait: number) {
  let timer: ReturnType<typeof setTimeout> | undefined

  function debounced(this: unknown, ...args: A) {
    clearTimeout(timer) // geri sayımı baştan başlat
    timer = setTimeout(() => {
      timer = undefined
      fn.apply(this, args) // son argümanlar geçerli
    }, wait)
  }

  debounced.cancel = () => {
    clearTimeout(timer)
    timer = undefined
  }
  return debounced
}
```

`timer` dıştaki fonksiyonda durur, bu yüzden çağrılar arasında yaşar. İçeride tanımlasaydın her çağrı kendi zamanlayıcısını görür, hiçbiri iptal olmazdı.

```ts
const search = debounce((q: string) => console.log('ara:', q), 300)
search('v')
search('vu')
search('vue') // 300 ms sonra tek çıktı: "ara: vue"
```

### throttle

```ts
function throttle<A extends unknown[]>(fn: (...args: A) => void, interval: number) {
  let last = -Infinity
  let timer: ReturnType<typeof setTimeout> | undefined
  let run: () => void

  function throttled(this: unknown, ...args: A) {
    run = () => {
      last = Date.now()
      timer = undefined
      fn.apply(this, args)
    }
    const remaining = interval - (Date.now() - last)
    if (remaining <= 0) {
      clearTimeout(timer)
      run() // ilk çağrı hemen
    } else if (!timer) {
      timer = setTimeout(() => run(), remaining) // son çağrı aralık bitince
    }
  }

  throttled.cancel = () => {
    clearTimeout(timer)
    timer = undefined
  }
  return throttled
}
```

==Zamanlayıcı ilk bastırılan çağrının değil, en son çağrının argümanlarını kullanmalı.== `run` her çağrıda yenilendiği için bu sağlanır. Scroll’da bu, kullanıcının durduğu son konum demektir.

![debounce ve throttle için kısa karşılaştırma](img/fe-debounce.png)

### Hangisi nerede?

| Durum | Seçim |
| --- | --- |
| Arama kutusu, otomatik kaydetme, resize bittikten sonra hesap | `debounce` |
| Scroll, sürükleme, ilerleme bildirimi | `throttle` |
| Ekrana çizim yapan iş | `requestAnimationFrame` |

### Söylemen gereken ayrıntılar

- **`this`:** dönen fonksiyon arrow olsaydı çağıranın `this` değeri kaybolurdu. `function` ve `apply` bunu korur.
- **Zamanlayıcı tipi:** `ReturnType<typeof setTimeout>` tarayıcıda da Node’da da doğrudur.
- **Temizlik:** bileşen kaldırılırken `cancel()` çağır.
- **Seçenekler:** `leading` ilk çağrıyı hemen yapar, `flush` bekleyeni hemen çalıştırır.
- **Yarış:** debounce istek sayısını azaltır, yanıtların sırasını garanti etmez.

İki fonksiyon da çağrı başına O(1) zaman ve O(1) ek bellek kullanır.

## Aklında kalsın

- debounce sessizlik bekler, throttle hız sınırlar.
- Zamanlayıcı closure’da yaşar.
- En son argümanlar kazanır.
- Bileşen kapanırken `cancel()` çağır.

## Tuzaklar

- `timer` değişkenini dönen fonksiyonun içinde tanımlamak.
- React’te debounce’lu fonksiyonu her render’da yeniden oluşturmak.
- Zamanlayıcıyı `number` diye tiplemek. Node’da derlenmez.

## Devamı sorulabilir

- `leading: true` seçeneğini nasıl eklersin?
- Bu fonksiyonu sahte zamanlayıcıyla nasıl test edersin?
