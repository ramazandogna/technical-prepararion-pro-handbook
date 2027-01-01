---
id: fe-integ-file-upload
baslik: Kullanıcı 2 GB video yükleyecek: frontend’i nasıl tasarlarsın?
soru_en: How do you design large file uploads on the frontend, with progress, cancellation and resume?
konu: frontend
zorluk: zor
onem: ek
tur: tasarim
dakika: 8
etiketler: ["file-upload","presigned-url","s3","progress"]
kaynaklar: ["sbe:fe-integ-file-upload"]
ilgili: ["be-int-file-uploads-presigned","fe-integ-fetch-axios","fe-browser-web-workers","sec-broken-access-control"]
sahip: w3
---
## Soru

Kullanıcılar 2 GB’a kadar video yükleyecek. İlerleme görünsün, iptal edilebilsin, bağlantı kopunca baştan başlamasın. Dosya uygulama sunucundan geçmeli mi? Akışı ve istemci kodunu anlat.

## İpuçları

1. 2 GB’lık dosya API sunucundan geçerse bellek, süre ve bant genişliği kime yazılır?
2. Sunucu dosyaya dokunmadan kullanıcıya kısa süreli yazma izni verebilir mi?
3. Yüzde 90’da kopan yüklemede yalnızca eksik kısmı göndermek için dosyayı nasıl bölersin?

## Kısa cevap

Dosya sunucumdan geçmez: API kısa ömürlü imzalı adres verir, tarayıcı doğrudan depolamaya yükler. ==Büyük dosyayı parçalara böler, düşen parçayı yeniden denerim; böylece kopma baştan başlatmaz.== Son doğrulama her zaman sunucudadır.

## Cevap

### Akış

```text
1 İstemci -> API       ad, boyut, tip
2 API                  yetki, kota, tip kontrolü; kaydı "bekliyor" yaz
3 API -> İstemci       uploadId + parça başına imzalı URL
4 İstemci -> Depolama  parçaları PUT et, ETag'leri topla
5 İstemci -> API       "bitti" + ETag listesi
6 API                  birleştir; arka planda tara, sonra "hazır" yap
```

Birkaç MB’lık avatar için bu fazladır. `FormData` ile tek istek yeter.

### Parça yükleme

`fetch` yükleme ilerlemesi olayı vermez, bu yüzden `XMLHttpRequest`:

```ts
function putPart(url: string, blob: Blob, onProgress: (sent: number) => void, signal: AbortSignal) {
  return new Promise<string>((resolve, reject) => {
    signal.throwIfAborted()
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.upload.onprogress = (e) => onProgress(e.loaded)
    xhr.onload = () => {
      const etag = xhr.getResponseHeader('ETag')
      if (xhr.status === 200 && etag) resolve(etag)
      else reject(new Error(`Parça yüklenemedi: ${xhr.status}`))
    }
    xhr.onerror = () => reject(new Error('Ağ hatası'))
    xhr.onabort = () => reject(signal.reason)
    signal.addEventListener('abort', () => xhr.abort(), { once: true })
    xhr.send(blob)
  })
}
```

```ts
const PART = 10 * 1024 * 1024 // S3'te son parça dışında en az 5 MiB

export async function upload(file: File, urls: string[], onPercent: (p: number) => void, signal: AbortSignal) {
  const sent = new Array<number>(urls.length).fill(0)
  const etags = new Array<string>(urls.length)
  let next = 0

  async function worker() {
    while (next < urls.length) {
      const i = next++
      const blob = file.slice(i * PART, (i + 1) * PART) // dosya belleğe alınmaz
      etags[i] = await retry(() => putPart(urls[i], blob, (n) => {
        sent[i] = n
        onPercent(Math.min(100, Math.round((sent.reduce((a, b) => a + b, 0) / file.size) * 100)))
      }, signal), { times: 3, signal })
    }
  }
  await Promise.all([worker(), worker(), worker()]) // aynı anda 3 parça
  return etags
}
```

`retry`, artan beklemeyle deneyen küçük bir yardımcıdır. Depolamanın CORS ayarında `PUT` izni ve `ExposeHeaders: ETag` bulunmalı, yoksa ETag okunamaz.

### Sayfa yenilenince devam

`uploadId`’yi sakla, açılışta sunucudan biten parçaları iste, kalanını yükle. Tarayıcı dosyaya kendiliğinden yeniden erişemez, kullanıcı aynı dosyayı tekrar seçer. Hazır çözüm istersen tus protokolü ve Uppy bunu yapar.

### Güvenlik

- İstemcideki tip ve boyut kontrolü kolaylıktır. ==`file.type` uzantıdan tahmin edilir, güvenilmez.==
- Sunucu gerçek içeriği okuyup tipi denetler, zararlı yazılım taraması yapar, tarama bitmeden dosyayı yayınlamaz.
- Nesne adını sunucu üretir. Kullanıcının dosya adını yola koyma.
- İmzalı adres kısa ömürlüdür ve tek nesneye yazar.
- Yarım kalan yüklemeleri silen bir yaşam döngüsü kuralı koy, yer kaplamaya devam ederler.

### Arayüz

İlerleme, iptal, parça hatasında “tekrar dene”, “işleniyor” durumu. Sekme kapanırken `beforeunload` ile uyar.

## Aklında kalsın

- Dosya sunucudan geçmez, izin geçer.
- Parça = devam edebilme + tek tek deneme.
- İlerleme için XHR ya da axios.
- Doğrulama sunucuda.

## Tuzaklar

- Dosyanın tamamını `arrayBuffer()` ile belleğe almak.
- “Yüklendi” ile “kullanıma hazır”ı aynı saymak.

## Devamı sorulabilir

- Tek bir presigned PUT ne zaman yeter?
- Yüklenen videoyu yalnızca sahibine nasıl gösterirsin?
