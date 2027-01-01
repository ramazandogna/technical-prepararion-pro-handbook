---
id: html-head-doctype-charset-viewport
baslik: doctype, charset ve viewport satırları silinirse ne bozulur?
soru_en: What do the doctype, the charset meta and the viewport meta actually do, and what breaks when each one is missing?
konu: tarayici
zorluk: kolay
onem: iyi
tur: kavram
dakika: 4
etiketler: ["html","doctype","viewport","charset"]
kaynaklar: ["repo:content/kaynak/repolar/fullstack-interview-prep/01-html-essentials/README.md"]
ilgili: ["fe-critical-rendering-path","html-responsive-images","fe-semantic-html-a11y"]
sahip: w3
---
## Soru

Her HTML sayfasının başında şu satırlar var. Her birini tek tek silersen ne bozulur?

```html
<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Siparişlerim</title>
</head>
```

## İpuçları

1. 90’ların sayfaları hâlâ açılmalı. Tarayıcı yeni sayfayı onlardan nasıl ayırır?
2. Sunucudan bayt gelir, harf değil. `ş` harfinin hangi baytlar olduğunu kim söyler?
3. Telefon genişliği bildirilmezse sayfayı kaç piksel geniş sayar? Media query buna mı bakar?

## Kısa cevap

`doctype` tarayıcıyı standart moda alır, `charset` baytların hangi harf olduğunu söyler, `viewport` telefonda genişliği gerçek ekrana eşitler. ==Viewport satırı yoksa telefon sayfayı yaklaşık 980 piksel geniş varsayar ve mobil media query’lerin çalışmaz.==

## Cevap

### doctype

Doğrulama yapmaz, bir sürüm de bildirmez. Yalnızca mod seçer. Yoksa tarayıcı **quirks mode**'a girer ve eski tarayıcı davranışlarını taklit eder: yüzde yükseklikler, tablo yazı boyutu ve bazı kutu hesapları farklı çalışır. Konsoldan bak:

```js
document.compatMode // 'CSS1Compat' standart, 'BackCompat' quirks
```

### charset

UTF-8’de `ş` iki bayttır. Tarayıcı yanlış kodlama varsayarsa `ÅŸ` gibi bozuk metin çıkar. Satır ilk 1024 bayt içinde olmalı, bu yüzden `<head>`’in başına yazılır. Sunucunun `Content-Type: text/html; charset=utf-8` header’ı meta etiketinden önce gelir.

### viewport

Telefon tarayıcısı, eski masaüstü sayfaları sığsın diye geniş bir sanal ekran kullanıp sonucu küçültür. `width=device-width` bunu kapatır.

`user-scalable=no` ya da `maximum-scale=1` ekleme. ==Az gören kullanıcının yakınlaştırmasını engeller.==

### Yanlarında dursun

- `lang="tr"`: ekran okuyucu doğru telaffuz seçer, CSS `text-transform: uppercase` `i` harfini `İ` yapar.
- `title`: sekme adı, ekran okuyucunun sayfada ilk okuduğu şey, arama sonucundaki başlık.

## Aklında kalsın

- `doctype` = standart mod anahtarı.
- `charset` ilk 1024 baytta, UTF-8.
- Viewport yoksa mobil media query çalışmaz.
- Zoom’u kapatma.

## Tuzaklar

- “doctype HTML5 sürümünü belirtir” demek.
- `<!doctype>`’tan önce metin basmak. Örneğin PHP uyarısı sayfayı quirks mode’a düşürebilir.

## Devamı sorulabilir

- React uygulamasında bu satırları kim yazar?
- `dvh` birimi mobilde hangi sorunu çözer?
