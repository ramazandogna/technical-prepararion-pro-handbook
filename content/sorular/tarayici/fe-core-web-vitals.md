---
id: fe-core-web-vitals
baslik: Core Web Vitals nedir, her birini nasıl iyileştirirsin?
soru_en: What are the Core Web Vitals, what are good values, and what would you do to improve each one?
konu: tarayici
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["core-web-vitals","lcp","inp","cls","performance"]
kaynaklar: ["ios:fe-core-web-vitals","sbe:fe-arch-web-vitals"]
ilgili: ["fe-inp-debugging","fe-critical-rendering-path","fe-arch-performance","html-responsive-images"]
sahip: w3
---
## Soru

Core Web Vitals hangi üç ölçüden oluşur, iyi değerleri nedir? Her biri için ilk bakacağın yerleri söyle. Lighthouse puanı 100 olan bir sayfa neden gerçek kullanıcıda kötü çıkabilir?

## İpuçları

1. Üç ölçü üç soruyu cevaplar: içerik ne zaman geldi, tıklama ne kadar bekledi, sayfa zıpladı mı?
2. Değerler tek kullanıcıya göre değil, ziyaretlerin 75. yüzdeliğine göre değerlendirilir.
3. LCP’yi parçala: sunucu cevabı, görselin keşfi, indirme, çizim gecikmesi.
4. Lighthouse tek cihazda, çoğu zaman hiç tıklamadan ölçer.

## Kısa cevap

LCP yüklenmeyi (en çok 2,5 sn), INP etkileşim gecikmesini (en çok 200 ms), CLS görsel kaymayı (en çok 0,1) ölçer. ==Hepsi gerçek kullanıcı ziyaretlerinin 75. yüzdeliğinde değerlendirilir.== Kararı saha verisiyle verir, sebebi laboratuvar araçlarıyla ararım.

## Cevap

### Üç ölçü

| Ölçü | Soru | İyi | Kötü |
|---|---|---|---|
| **LCP** (Largest Contentful Paint) | En büyük içerik ne zaman göründü? | ≤ 2,5 sn | > 4 sn |
| **INP** (Interaction to Next Paint) | Tıklamadan sonraki ilk görsel tepki ne kadar sürdü? | ≤ 200 ms | > 500 ms |
| **CLS** (Cumulative Layout Shift) | İçerik beklenmedik biçimde kaydı mı? | ≤ 0,1 | > 0,25 |

INP, Mart 2024’te FID’in yerini aldı. FID yalnızca ilk etkileşimin bekleme süresine bakıyordu. INP ziyaret boyunca bütün tıklama, dokunma ve tuş basışlarını izler ve en kötüsüne yakın değeri verir.

### LCP’yi iyileştir

1. **Sunucu cevabı (TTFB):** CDN, cache, SSR ya da SSG.
2. **Keşif gecikmesi:** Hero görseli HTML’in içinde olsun. CSS background ya da JavaScript ile yüklenen görseli tarayıcı geç görür.
3. **İndirme:** AVIF ya da WebP, doğru boyut için `srcset`.
4. **Çizim gecikmesi:** Render’ı tıkayan CSS ve script’i azalt.

```html
<img src="/hero.avif" width="1200" height="600" fetchpriority="high" alt="Kış koleksiyonu">
```

==LCP görseline asla `loading="lazy"` verme.==

### INP’yi iyileştir

Uzun task’ları böl, önce görsel tepkiyi çiz, ağır işi sonra yap. Hydration maliyetini azalt, uzun listeleri sanallaştır, layout thrashing’i temizle.

### CLS’yi düzelt

- Görsel ve embed’lere `width` ve `height` ya da `aspect-ratio` ver.
- Reklam ve banner için yer ayır, geç gelen içeriği üste ekleme.
- Yedek fontun ölçülerini `size-adjust` ile asıl fonta yaklaştır.
- Animasyonda `top` yerine `transform` kullan.

### Saha verisi ve laboratuvar

- **Saha:** CrUX (Chrome kullanıcılarının toplu verisi) ve kendi RUM verin. Google Search bunu kullanır.
- **Laboratuvar:** Lighthouse ve Performance paneli. Tekrarlanabilir, hata ayıklamaya uygundur. Lighthouse sayfa yüklemesinde kimse tıklamadığı için INP ölçemez, TBT’yi (toplam tıkanma süresi) vekil olarak verir.

```js
import { onCLS, onINP, onLCP } from 'web-vitals'

const send = (m) =>
  navigator.sendBeacon('/vitals', JSON.stringify({ name: m.name, value: m.value, id: m.id }))

onLCP(send); onINP(send); onCLS(send)
```

LCP ve INP API’leri Safari 26.2 ile (Aralık 2025) üç büyük motorda da ölçülebilir oldu. CLS ise o tarihte yalnızca Chromium’daydı, güncel desteği caniuse’dan kontrol et.

## Aklında kalsın

- LCP 2,5 sn, INP 200 ms, CLS 0,1; hepsi p75.
- FID artık Core Web Vitals’ta yok.
- LCP’de ilk iş keşif ve öncelik, CLS’de yer ayırmak, INP’de uzun task’ı bölmek.
- Karar saha verisiyle, teşhis laboratuvarla.

## Tuzaklar

- FID’i güncel ölçü diye saymak.
- Yalnızca Lighthouse puanını kovalamak.

## Devamı sorulabilir

- Çerez banner’ı her sayfada CLS üretiyor. Nasıl düzeltirsin?
- p75 iyi ama p95 çok kötüyse ne yaparsın?
