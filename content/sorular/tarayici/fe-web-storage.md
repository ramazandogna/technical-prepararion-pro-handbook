---
id: fe-web-storage
baslik: Cookie, localStorage, sessionStorage ve IndexedDB: hangisi ne için?
soru_en: Where should a web app keep a session token so injected JavaScript cannot read it, and what is each browser storage good for?
konu: tarayici
zorluk: kolay
onem: iyi
tur: karsilastirma
dakika: 4
etiketler: ["web-storage","cookies","indexeddb","security"]
kaynaklar: ["ios:fe-web-storage","sbe:fe-browser-storage"]
ilgili: ["sec-xss-csp","sec-sessions-vs-jwt","fe-integ-auth","sec-csrf-samesite"]
sahip: w3
---
## Soru

Oturum token’ını, **sayfaya sızmış bir script’in okuyamayacağı** biçimde nerede saklarsın?

- **A.** `localStorage`
- **B.** Sunucunun verdiği `HttpOnly; Secure; SameSite` cookie
- **C.** `sessionStorage`
- **D.** IndexedDB, koddaki bir anahtarla şifrelenmiş

Sonra dört saklama yerinin farkını ve her birini ne için kullanacağını söyle.

## İpuçları

1. Sızmış script senin origin’inde çalışır. Senin kodunun okuyabildiği neyi okuyamaz?
2. Koddaki anahtar tarayıcıya iniyorsa saldırgan onu görebilir mi?
3. Cookie her isteğe kendiliğinden eklenir. Bu hangi yeni riski getirir?

## Kısa cevap

B. ==HttpOnly cookie JavaScript’e kapalı tek saklama yeridir, öbürlerini origin’deki her script okur.== Küçük tercihler `localStorage`’a, sekmeye özel geçici veri `sessionStorage`’a, büyük ve yapılı veri IndexedDB’ye gider.

## Cevap

### Karşılaştırma

![Tarayıcı depolama karşılaştırması](img/fe-storage.png)

| | Kapasite | Ömür | JS okur mu? | İstekle gider mi? | API |
|---|---|---|---|---|---|
| Cookie | ~4 KB | `Max-Age` / `Expires` | `HttpOnly` değilse | Evet | Header, `document.cookie` |
| `localStorage` | 5 MiB / origin | Silinene kadar | Evet | Hayır | Senkron, string |
| `sessionStorage` | 5 MiB / origin | Sekme kapanana kadar | Evet | Hayır | Senkron, string |
| IndexedDB | Diskin bir oranı | Silinene ya da tahliye edilene kadar | Evet | Hayır | Async, transaction, index |
| Cache Storage | IndexedDB ile ortak kota | Aynı | Evet | Hayır | Request / Response |

### Diğer seçenekler neden yanlış?

A ve C’yi sızan script tek satırla okur. D’de anahtar kodla birlikte geldiği için şifre yalnızca görüntüdür.

B’de de XSS zararsız değildir: script token’ı göremez ama kullanıcı adına istek atabilir. Cookie kendiliğinden gittiği için CSRF önlemi gerekir.

```text
Set-Cookie: __Host-sid=8f2c...; Path=/; HttpOnly; Secure; SameSite=Lax
```

### Ne için hangisi?

- **Cookie:** Oturum. Her istekte gittiği için küçük tut.
- **localStorage:** Tema, dil, son açık sekme.
- **sessionStorage:** Çok adımlı formun o sekmedeki taslağı.
- **IndexedDB:** Offline veri, dosya, binlerce kayıt. `idb` gibi ince bir sarmalayıcıyla kullan.

```js
function saveTheme(theme) {
  try {
    localStorage.setItem('theme', theme)
  } catch {
    // kota dolu ya da saklama kapalı: tercih bu oturumda geçerli kalır
  }
}
```

### Bilinmesi gerekenler

- ==`localStorage` senkrondur, büyük JSON’u sık yazmak main thread’i durdurur.==
- Safari, siteler arası izleme koruması açıkken 7 gün boyunca etkileşim olmayan origin’in script ile yazılmış verisini siler. Sunucunun verdiği cookie bundan muaftır.
- `navigator.storage.persist()` tarayıcıdan veriyi tahliye etmemesini ister, garanti vermez.
- `storage` event’i yalnızca **öbür** sekmelerde çalışır. Çıkışı sekmeler arasında duyurmaya yarar.

## Aklında kalsın

- Token = HttpOnly cookie.
- JavaScript’in okuduğu her yeri XSS de okur.
- Web Storage senkron ve string, IndexedDB async ve yapılı.
- Tarayıcı verini silebilir, tek kopya orada durmasın.

## Tuzaklar

- “Kolay” diye JWT’yi `localStorage`’a koymak.
- `localStorage.setItem('ok', false)` yazıp okurken `'false'` string’inin truthy olduğunu unutmak.

## Devamı sorulabilir

- Service Worker `localStorage` okuyabilir mi?
- Offline yazılan veriyi sunucuyla nasıl eşitlersin?
