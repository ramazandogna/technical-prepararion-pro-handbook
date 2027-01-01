---
id: fe-browser-web-workers
baslik: Web Worker ile Service Worker farkı nedir?
soru_en: What are Web Workers and Service Workers, and when would you use each?
konu: tarayici
zorluk: orta
onem: ek
tur: karsilastirma
dakika: 5
etiketler: ["web-workers","service-worker","pwa","performance"]
kaynaklar: ["sbe:fe-browser-web-workers"]
ilgili: ["fe-browser-architecture","fe-inp-debugging","js-event-loop-order"]
sahip: w3
---
## Soru

Kullanıcı 50 MB’lık bir CSV seçince arayüz donuyor. Ayrıca uygulamanın bağlantı kopunca da açılması isteniyor. Hangisini Web Worker, hangisini Service Worker çözer, nasıl?

## İpuçları

1. Biri CPU işini ana thread’den alır, öbürü ağ isteğinin önüne geçer.
2. Worker DOM’a dokunamaz. Sonucu sayfaya nasıl verir?
3. Sayfa kapalıyken bile uyanabilen hangisi? Push bildirimi buradan gelir.

## Kısa cevap

Web Worker ağır hesabı ayrı thread’de yapar, CSV’yi o çözer. ==Service Worker sayfa ile ağ arasında duran bir proxy’dir, offline açılışı o çözer.== İkisi de DOM’a erişemez ve sayfayla mesajlaşarak konuşur.

## Cevap

### Fark

| | Web Worker | Service Worker |
|---|---|---|
| Görev | CPU işi | İstek yakalama, cache, push |
| Ömür | Açan sayfa kadar | Sayfadan bağımsız, boşta kalınca durdurulur |
| Adet | İstediğin kadar | Kapsam (scope) başına bir etkin sürüm |
| Şart | Yok | HTTPS (localhost hariç) |

### Web Worker: CSV

```ts
// main.ts
const worker = new Worker(new URL('./parse.worker.ts', import.meta.url), { type: 'module' })
worker.onmessage = (e: MessageEvent<Row[]>) => setRows(e.data)
worker.onerror = () => showError('Dosya okunamadı')
input.onchange = () => input.files?.[0] && worker.postMessage(input.files[0])

// parse.worker.ts
self.onmessage = async (e: MessageEvent<File>) => {
  const rows = parseCsv(await e.data.text())
  self.postMessage(rows)
}
```

`postMessage` veriyi kopyalar (structured clone). Büyük sonuçta kopyanın kendisi pahalı olabilir: veriyi parça parça gönder ya da `ArrayBuffer`’ı transfer et, sahiplik geçer ve kopya oluşmaz.

```js
self.postMessage(buffer, [buffer]) // gönderen taraf artık kullanamaz
```

Comlink, mesajlaşmayı normal fonksiyon çağrısı gibi yazdırır.

### Service Worker: offline

```js
const CACHE = 'app-v3'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/app.css', '/app.js'])))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))))
})

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  e.respondWith(caches.match(e.request).then((hit) => hit ?? fetch(e.request)))
})
```

Bu, cache-first stratejisidir. Sürümlü statik dosyaya uyar. HTML ve API için network-first daha güvenlidir. Gerçek projede Workbox kullanmak yaygındır.

==Yeni Service Worker, eskisinin yönettiği bütün sekmeler kapanana kadar bekler.== “Deploy ettim ama eski sürüm görünüyor” şikâyetinin olağan sebebi budur.

## Aklında kalsın

- Web Worker hesap, Service Worker ağ.
- İkisinde de DOM yok, `postMessage` var.
- Büyük veride kopya maliyetini düşün.
- Service Worker’da güncelleme planı olmadan yayın yapma.

## Tuzaklar

- Küçük işi Worker’a taşımak. Mesajlaşma işten uzun sürebilir.
- `index.html`’i süresiz cache-first vermek. Kullanıcı eski sürümde kilitlenir.

## Devamı sorulabilir

- Hatalı bir Service Worker yayınladın, kullanıcıları nasıl kurtarırsın?
- Worker havuzu ne zaman gerekir?
