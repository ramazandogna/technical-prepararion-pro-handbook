---
id: html-responsive-images
baslik: Aynı görseli telefona küçük, masaüstüne büyük nasıl gönderirsin?
soru_en: How do you serve the right image size to each device without layout shift, and which images should be lazy-loaded?
konu: tarayici
zorluk: orta
onem: iyi
tur: kod
dakika: 5
etiketler: ["html","images","lcp","cls","performance"]
kaynaklar: ["repo:content/kaynak/repolar/fullstack-interview-prep/01-html-essentials/README.md"]
ilgili: ["fe-core-web-vitals","html-head-doctype-charset-viewport","fe-critical-rendering-path"]
sahip: w3
---
## Soru

Ürün sayfasında 2400 piksellik tek bir JPEG her cihaza gidiyor. Telefon gereksiz veri indiriyor, yüklenirken sayfa zıplıyor. `img` etiketini düzelt ve hangi görseli lazy yükleyeceğini söyle.

```html
<img src="/hero-2400.jpg">
```

## İpuçları

1. Tarayıcı hangi dosyayı seçeceğine CSS inmeden karar verir. Ona hangi iki bilgiyi vermelisin?
2. Görsel inmeden önce tarayıcı ne kadar yer ayıracağını nereden bilir?
3. İlk ekrandaki büyük görselle sayfanın altındaki küçük görselin önceliği aynı mı?

## Kısa cevap

`srcset` ile aynı görselin farklı genişliklerini, `sizes` ile sayfada kaplayacağı genişliği bildiririm, dosyayı tarayıcı seçer. ==`width` ve `height` yazınca yer önceden ayrılır ve sayfa kaymaz.== İlk ekrandaki görsele öncelik verir, yalnızca aşağıdakileri lazy yüklerim.

## Cevap

### Düzeltilmiş hâli

```html
<img
  src="/hero-1200.avif"
  srcset="/hero-600.avif 600w, /hero-1200.avif 1200w, /hero-2400.avif 2400w"
  sizes="(min-width: 64rem) 50vw, 100vw"
  width="1200" height="800"
  fetchpriority="high"
  alt="Masada duran ahşap saplı kahve demliği"
>
```

### Tarayıcı nasıl seçer?

`600w`, “bu dosya 600 piksel geniş” demektir. `sizes`, görselin sayfada kaplayacağı genişliği söyler. Tarayıcı ikisini ekran yoğunluğuyla çarpar:

```text
390 px telefon, yoğunluk 3 : 100vw = 390 -> 390 x 3 = 1170 -> 1200w
1440 px masaüstü, yoğunluk 1 : 50vw = 720 -> 720 x 1 = 720 -> 1200w
```

==`sizes` yazılmazsa 100vw varsayılır ve masaüstü gereğinden büyük dosya indirir.== Son kararı tarayıcı verir, cache’te büyük sürüm varsa onu kullanabilir.

### width ve height neden gerekli?

Bu iki sayıdan en boy oranı çıkar. CSS ile ölçeklesen de oran korunur ve yer görsel inmeden ayrılır:

```css
img { max-width: 100%; height: auto; }
```

### Öncelik

- **LCP görseli:** `fetchpriority="high"`, asla `loading="lazy"`.
- **İlk ekranın altı:** `loading="lazy"`. iframe’de de çalışır.

### picture ne zaman?

Dosya boyutu değil **görselin kendisi** değişecekse (mobilde dikey kırpım) ya da biçim için yedek gerekiyorsa:

```html
<picture>
  <source media="(max-width: 40rem)" srcset="/hero-dikey.avif" type="image/avif" width="600" height="800">
  <source srcset="/hero.avif" type="image/avif">
  <img src="/hero.jpg" width="1200" height="800" alt="Masada duran ahşap saplı kahve demliği">
</picture>
```

Next.js `Image` ve benzeri bileşenler `srcset`’i senin yerine üretir, `sizes`’ı yine senin vermen gerekir.

## Aklında kalsın

- `srcset` ne var, `sizes` ne kadar yer kaplıyor.
- `width` ve `height` CLS’yi önler.
- LCP görseli öncelikli, alttakiler lazy.
- `alt` görselin anlamını söyler, süs ise boş kalır.

## Tuzaklar

- Her görsele `loading="lazy"` koymak. LCP gecikir.
- `alt`’ı hiç yazmamak. Ekran okuyucu dosya adını okuyabilir.

## Devamı sorulabilir

- CSS background görseli LCP için neden kötüdür?
- AVIF, WebP ve JPEG arasında nasıl seçersin?
