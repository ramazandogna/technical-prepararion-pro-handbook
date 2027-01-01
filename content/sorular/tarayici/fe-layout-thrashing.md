---
id: fe-layout-thrashing
baslik: Kart yüksekliğini değiştiren bu döngü sayfayı neden dondurur?
soru_en: This runs on 500 cards and freezes the page. Why is it slow, and how do you fix it?
konu: tarayici
zorluk: zor
onem: sart
tur: hata-bul
dakika: 8
etiketler: ["reflow","layout","performance","dom"]
kaynaklar: ["ios:fe-layout-thrashing"]
ilgili: ["layout-thrashing-olcum","fe-critical-rendering-path","fe-inp-debugging"]
sahip: w3
---
## Soru

Bu kod 500 kartlık listede çalışınca sayfa donuyor. Neden yavaş? Düzelt ve reflow ile repaint farkını anlat.

```js
const cards = document.querySelectorAll('.card')
cards.forEach((card) => {
  const height = card.offsetHeight // okuma
  card.style.height = height * 1.5 + 'px' // yazma
})
```

## İpuçları

1. Tarayıcı `offsetHeight` değerini doğru verebilmek için önce neyin güncel olduğundan emin olmalı?
2. `style.height` yazılınca eldeki layout eskir. Sonraki turdaki okuma neyi zorlar?
3. Bütün okumalar bütün yazmalardan önce yapılsaydı kaç layout gerekirdi?
4. Önce `map` ile yükseklikleri topla, sonra ayrı bir döngüde yaz.

## Kısa cevap

Her yazma layout’u geçersiz kılar, hemen ardından gelen okuma da tarayıcıyı onu o anda yeniden hesaplamaya zorlar. ==Okuma ve yazma iç içe olduğu için layout bir kez değil, 500 kez çalışır.== Önce hepsini oku, sonra hepsini yaz.

## Cevap

### Ne oluyor?

Tarayıcı normalde tembeldir: stil değişikliklerini biriktirir, layout’u kare başına bir kez hesaplar. Geometri okuman bu tembelliği bozar, çünkü doğru cevap güncel layout ister.

```text
tur 1: oku (layout temiz)        -> yaz (layout eskidi)
tur 2: oku -> LAYOUT HEMEN ŞİMDİ -> yaz (layout eskidi)
tur 3: oku -> LAYOUT HEMEN ŞİMDİ -> yaz (layout eskidi)
...
```

Buna **layout thrashing** ya da forced synchronous layout denir. Her layout listenin büyük kısmına dokunabildiği için maliyet kart sayısının karesiyle büyüyebilir.

### Düzeltme

```js
const cards = [...document.querySelectorAll('.card')]

const heights = cards.map((c) => c.offsetHeight) // tek layout

requestAnimationFrame(() => {
  cards.forEach((c, i) => {
    c.style.height = heights[i] * 1.5 + 'px' // yalnızca yazma
  })
})
```

Asıl kazanç okuma ile yazmanın ayrılmasından gelir. `requestAnimationFrame` yazmaları bir sonraki çizimin hemen öncesine taşır, tek başına sorunu çözmez.

==En iyi düzeltme ölçümü tamamen kaldırmaktır.== Sonuç `grid`, `aspect-ratio` ya da `transform: scale()` ile anlatılabiliyorsa JavaScript gerekmez.

### Layout’u zorlayan okumalar

`offsetTop/Left/Width/Height`, `clientWidth/Height`, `scrollTop`, `scrollHeight`, `getBoundingClientRect()` ve geometriye bağlı değerlerde `getComputedStyle()`. Layout temizse bu okumalar ucuzdur. Pahalı olan, yazmadan hemen sonra gelmeleridir.

### Reflow, repaint, composite

- **Reflow (layout):** Boyut ya da konum değişir. En pahalı adım.
- **Repaint:** Renk, arka plan, gölge değişir. Layout çalışmaz.
- **Yalnızca composite:** Kendi katmanındaki `transform` ve `opacity`. En ucuzu.

### Nasıl kanıtlarsın?

DevTools Performance panelinde kaydı al. Mor Layout blokları art arda dizilir, “Forced reflow” uyarısı seni sorumlu JavaScript satırına götürür. Boyut değişimini izlemek için sürekli ölçmek yerine `ResizeObserver`, ekran dışı kartlar için `content-visibility: auto` kullan.

## Aklında kalsın

- Yazdıktan sonra geometri okumak layout’u o anda zorlar.
- Önce bütün okumalar, sonra bütün yazmalar.
- Maliyet sırası: layout, paint, composite.
- Kanıt: Performance panelindeki “Forced reflow” uyarısı.

## Tuzaklar

- Döngünün içine `requestAnimationFrame` koyup okuma ile yazmayı yine yan yana bırakmak. Aynı karede çalışan callback’ler birbirini yine zorlar.
- Her elemente `will-change` eklemek. Her katman bellek harcar.

## Devamı sorulabilir

- Açılıp kapanan bir accordion’u takılmadan nasıl canlandırırsın?
- Bu okumayı üçüncü parti bir kütüphane yapıyorsa ne yaparsın?
