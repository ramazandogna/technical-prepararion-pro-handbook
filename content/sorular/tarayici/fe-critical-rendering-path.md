---
id: fe-critical-rendering-path
baslik: HTML geldikten sonra ilk piksele kadar tarayıcıda ne olur?
soru_en: What happens between receiving the HTML and the first pixels on screen? Which resources block rendering, and how do async, defer and type="module" change that?
konu: tarayici
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["rendering","dom","cssom","layout","paint","performance"]
kaynaklar: ["ios:fe-critical-rendering-path","sbe:fe-browser-rendering"]
ilgili: ["fe-layout-thrashing","fe-core-web-vitals","fe-browser-architecture","toy-browser-engine-html-parser"]
sahip: w3
---
## Soru

Tarayıcı HTML’i aldı, ekran hâlâ boş. İlk pikseller görünene kadar hangi adımlar çalışır? Hangi kaynaklar bu yolu tıkar? Aşağıdaki dört script etiketi arasındaki farkı ve reflow ile repaint ayrımını da anlat.

```html
<script src="a.js"></script>
<script src="b.js" async></script>
<script src="c.js" defer></script>
<script src="d.js" type="module"></script>
```

## İpuçları

1. Tarayıcı iki farklı kaynaktan iki ağaç kurar. Hangileri, nasıl birleşir?
2. Stiller belli olduktan sonra üç iş kalır: geometri hesabı, çizim komutları, katmanların birleştirilmesi.
3. CSS ile klasik script farklı şeyleri bekletir. Biri çizimi, öbürü HTML okumayı durdurur.
4. `async` ve `defer` indirirken beklemez. Farkları ne zaman çalıştıkları ve sıranın korunup korunmadığıdır.

## Kısa cevap

HTML’den DOM, CSS’ten CSSOM kurulur; ikisinden hesaplanan stillerle layout, paint ve composite çalışır. ==CSS çizimi, klasik script ise HTML parse işlemini durdurur.== `defer` ve `module` parse bittikten sonra sırayla, `async` indiği anda sırasız çalışır.

## Cevap

### Adımlar

```text
HTML -> DOM  ---\
                 > Style -> Layout -> Paint -> Composite
CSS  -> CSSOM --/
```

1. **DOM:** HTML parça parça okunur, ağaç büyür. Preload scanner adlı ikinci bir okuyucu ileriye bakıp CSS, script ve görselleri erkenden ister.
2. **CSSOM:** CSS kuralları da bir ağaca dönüşür.
3. **Style:** Her element için geçerli stil hesaplanır. `display: none` olan elementler sonraki adımlara girmez.
4. **Layout (reflow):** Her kutunun boyutu ve konumu bulunur.
5. **Paint:** “Şuraya metin, buraya gölge” gibi çizim komutları kaydedilir.
6. **Composite:** Katmanlar piksele çevrilir ve çoğunlukla GPU’da birleştirilir.

### Ne neyi tıkar?

**CSS render’ı tıkar.** `<head>` içindeki stil dosyaları inmeden çizim başlamaz. Böylece kullanıcı stilsiz sayfayı görüp sonra zıplayan bir ekranla karşılaşmaz. HTML okuma bu sırada sürer.

**Klasik script parser’ı tıkar.** Script `document.write` ile HTML’i, başka kodla DOM’u değiştirebilir. Bu yüzden tarayıcı durur, indirir, çalıştırır. Script stil de okuyabileceği için kendinden önceki CSS’i de bekler. Yani yavaş bir CSS dosyası dolaylı olarak parse işlemini de geciktirir.

| Etiket | Parse’ı durdurur mu? | Ne zaman çalışır? | Sıra |
|---|---|---|---|
| `<script>` | Evet | Hemen | Korunur |
| `async` | İnerken hayır, çalışırken evet | İndiği anda | Korunmaz |
| `defer` | Hayır | Parse bitince, `DOMContentLoaded` öncesi | Korunur |
| `type="module"` | Hayır | `defer` gibi | Korunur |

==Uygulama kodu için `defer` ya da module, bağımsız analytics script’i için `async` seç.==

### Reflow, repaint, composite

İlk çizimden sonra bir şey değişince yolun tamamı değil, gereken kısmı tekrar çalışır:

- **Reflow:** `width`, `top`, font boyutu ya da eklenen node geometriyi değiştirir. Komşular ve alt elementler de etkilenebildiği için en pahalısıdır.
- **Repaint:** `color`, `background`, `box-shadow` yalnızca görünümü değiştirir.
- **Composite:** Kendi katmanındaki `transform` ve `opacity` değişimi layout ile paint’i atlar. Animasyonda ilk tercih budur.

### Yolu nasıl kısaltırsın?

```html
<head>
  <style>/* ilk ekranın küçük kritik CSS'i */</style>
  <link rel="preconnect" href="https://cdn.example.com">
  <link rel="preload" as="font" type="font/woff2" href="/inter.woff2" crossorigin>
  <script src="/app.js" defer></script>
</head>
<body>
  <img src="/hero.avif" width="1200" height="600" fetchpriority="high" alt="Yeni koleksiyon">
</body>
```

- Kullanılmayan CSS’i at, kalanını küçük tut.
- `font-display: swap` ya da `optional` ile metnin font beklerken görünmez kalmasını önle.
- SSR ya da prerender ile anlamlı HTML gönder. İlk çizim JavaScript’i beklemez.

## Aklında kalsın

- Sıra: DOM ve CSSOM, style, layout, paint, composite.
- CSS render’ı, klasik script parser’ı tıkar.
- `async` sıra korumaz, `defer` korur.
- Animasyonda `transform` ve `opacity` en ucuz yoldur.

## Tuzaklar

- "`async` sırayı korur" demek. Birbirine bağımlı iki script’e `async` verirsen bazen çalışır, bazen çalışmaz.
- CSS’in render’ı tıkadığını unutup yalnızca script’lere bakmak.
- `async` script’in hiç duraklatma yapmadığını sanmak. Çalıştığı an parse durur.

## Devamı sorulabilir

- Bir sayfada LCP’yi geciktiren şeyi nasıl bulursun?
- `preload` ile `preconnect` arasındaki fark ne?
