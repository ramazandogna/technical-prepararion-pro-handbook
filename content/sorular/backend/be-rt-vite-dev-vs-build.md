---
id: be-rt-vite-dev-vs-build
baslik: Vite geliştirmede neden hızlı açılır, üretim için neden yine paketler?
soru_en: Why is the Vite dev server fast even on a big app, why does it still bundle for production, and what bugs appear only in the production build?
konu: backend
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["vite","esm","hmr","rolldown","bundling"]
kaynaklar: ["ios:be-rt-vite-dev-vs-build"]
ilgili: ["be-rt-node-modern-features","be-rt-monorepo-shared-types"]
sahip: w5
---
## Soru

Vite geliştirme sunucusu büyük projede bile neden hemen açılır? Üretim için neden yine bundle üretir? Yalnızca üretim build’inde çıkan hatalar hangileri?

## İpuçları

1. Geliştirmede ilk sayfa açılmadan bütün kaynak kod paketleniyor mu?
2. Senin kodun ile `node_modules` farklı işlenir. CommonJS paketleri tarayıcı doğrudan çalıştırabilir mi?
3. Yüzlerce küçük dosya localhost’ta sorun değil. Mobil ağda ne olur?

## Kısa cevap

Geliştirmede Vite kaynak kodu paketlemez; tarayıcı dosyayı istedikçe dönüştürüp verir. Üretimde paketler, çünkü gerçek ağda yüzlerce istek yavaştır ve kullanılmayan kod atılmalıdır. ==İki yol farklı olduğu için testleri `vite preview` ile üretim build’inde de çalıştırırım.==

## Cevap

### Geliştirme

- **İstendikçe dönüştürme:** `index.html` `/src/main.ts`’i ister, tarayıcı import’ları izler. Vite yalnızca istenen dosyayı dönüştürür. Açılış süresi proje boyuyla büyümez.
- **Bağımlılık ön paketleme:** `node_modules` bir kez işlenir ve `node_modules/.vite` içinde saklanır. CommonJS ESM’e çevrilir, yüzlerce iç dosya tek isteğe iner.
- **HMR:** Dosya değişince Vite modül grafiğinde en yakın sınırı bulur (Vue bileşeni, React Fast Refresh) ve yalnızca onu değiştirir. Sınır yoksa sayfa yenilenir.

### Üretim

Vite 8, geliştirmede ön paketleme ve üretimde paketleme için Rust ile yazılmış **Rolldown** kullanır. Vite 7 ve öncesinde geliştirmede esbuild, üretimde Rollup vardı.

Build; kullanılmayan kodu atar (tree-shaking), dinamik `import()` noktalarında böler, küçültür ve dosya adına hash ekler. Hash sayesinde dosyalar bir yıl önbellekte kalabilir.

### Yalnızca üretimde çıkan hatalar

| Hata | Neden |
|---|---|
| Ortam değişkeni `undefined` | Yalnızca `VITE_` ile başlayanlar açılır ve build anında gömülür |
| Dinamik import bulunamıyor | Yol tamamen değişkense analiz edilemez, `import.meta.glob` kullan |
| Alt klasörde boş sayfa | `base` ayarı eksik, örneğin GitHub Pages |
| Stil bozuk | CSS’in parçalara bölünmesiyle sıra değişti |
| CI’da dosya yok | macOS büyük küçük harfi ayırmaz, Linux ayırır |
| `default` import farkı | CommonJS paketinin ESM’e çevrilme biçimi |

==`VITE_` ile başlayan her değer tarayıcıya gider, gizli anahtar koyma.==

```bash
vite build && vite preview      # üretim çıktısını yerelde sun
npx playwright test             # uçtan uca testleri buna karşı çalıştır
```

### Büyük parçayı bulmak

`rollup-plugin-visualizer` gibi bir analizle parçanın içine bak. Genelde tek bir ağır kütüphane ya da ana sayfaya yanlışlıkla giren bir editör çıkar. Route bazında dinamik `import()` ile ayır.

## Aklında kalsın

- Geliştirme: istendikçe, paketsiz ESM.
- Bağımlılıklar bir kez ön paketlenir.
- Üretim: Vite 8’de Rolldown.
- Build’i `vite preview` ile test et.

## Tuzaklar

- Yalnızca geliştirme sunucusunda test etmek.
- Vite 8 için hâlâ esbuild ve Rollup anlatmak.

## Devamı sorulabilir

- Bir değişiklik neden HMR yerine tam sayfa yeniler?
- Ortam değişkenini build’den sonra değiştirmek gerekirse ne yaparsın?
