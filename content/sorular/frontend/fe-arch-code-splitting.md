---
id: fe-arch-code-splitting
baslik: Ana bundle 900 KB oldu: nasıl bölüp küçültürsün?
soru_en: What is code splitting, where do you split, and how else do you shrink a bundle?
konu: frontend
zorluk: orta
onem: iyi
tur: kod
dakika: 6
etiketler: ["performance","bundle","lazy-loading","code-splitting"]
kaynaklar: ["sbe:fe-arch-code-splitting"]
ilgili: ["fe-arch-build-tools","fe-arch-performance","react-error-boundaries-suspense","fe-core-web-vitals"]
sahip: w3
---
## Soru

Giriş sayfası, hiç kullanmadığı grafik kütüphanesi ve metin editörüyle birlikte 900 KB JavaScript indiriyor. Nasıl bulur, böler ve tekrar büyümesini önlersin?

## İpuçları

1. Neyin yer kapladığını tahmin etme. Bunu gösteren bir araç var.
2. En büyük kazanç nereden gelir: her bileşeni bölmek mi, sayfaları bölmek mi?
3. Yeni deploy’dan sonra açık kalan sekme eski chunk’ı isterse ne olur?

## Kısa cevap

Önce analyzer ile neyin yer kapladığına bakarım, sonra route’ları ve ağır bileşenleri dinamik `import()` ile ayırırım. ==Dinamik import bir bölme noktasıdır: o dosya ancak çağrıldığında iner.== CI’daki boyut bütçesi geri büyümeyi yakalar.

## Cevap

### Nereden bölünür?

1. **Route:** En yüksek kazanç, en az iş. Next.js ve Nuxt kendiliğinden yapar.
2. **Ağır ve geç görünen parça:** Grafik, editör, harita, PDF.
3. **Vendor:** Seyrek değişen kütüphaneler ayrı chunk’ta cache’te kalır.

```tsx
import { lazy, Suspense, useState } from 'react'

const loadChart = () => import('./RevenueChart')
const RevenueChart = lazy(loadChart)

export function Dashboard() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onMouseEnter={loadChart} onFocus={loadChart} onClick={() => setOpen(true)}>
        Grafiği göster
      </button>
      {open && (
        <ErrorBoundary fallback={<p>Grafik yüklenemedi.</p>}>
          <Suspense fallback={<div style={{ height: 320 }}>Yükleniyor…</div>}>
            <RevenueChart />
          </Suspense>
        </ErrorBoundary>
      )}
    </>
  )
}
```

Fareyle gelince indirme başlar, tıklanınca çoğu zaman hazırdır. Aynı `import()` iki kez çağrılsa da dosya bir kez iner. Fallback’e yükseklik vermek sayfanın zıplamasını önler.

### Bölmeden küçültmek

- **Tree shaking:** ESM kullanan paket seç, yalnızca gerekeni import et.
- **Ağır kütüphaneyi değiştir:** `moment` yerine `date-fns` ya da `Intl`, `lodash` yerine `lodash-es` ya da yerli metot.
- **Kopyaları temizle:** Aynı kütüphanenin iki sürümü pakete girmiş olabilir. `npm ls <paket>` gösterir.
- **Polyfill:** Hedef tarayıcıyı güncelle.

### Aşırı bölme

==Chunk kendi içinde başka chunk istiyorsa waterfall oluşur: indir, çalıştır, yeniden indir.== Birkaç KB’lık parçalar sıkıştırmayı da kötüleştirir. İlk ekranda görünen bileşeni lazy yapma, LCP gecikir.

### Deploy sonrası eski chunk

Açık sekme `RevenueChart.a1b2.js` ister, yeni deploy bu dosyayı silmiştir. Eski dosyaları bir süre tut ve hatayı yakalayıp sayfayı bir kez yenile. Vite bunun için `vite:preloadError` olayını yayar.

### Koruma

CI’da `size-limit` gibi bir araçla route başına sıkıştırılmış boyut sınırı koy. Asıl sonucu kullanıcı verisinde, LCP ve INP’de gör.

## Aklında kalsın

- Ölç, böl, küçült, koru.
- Önce route, sonra ağır bileşen.
- Lazy parça Suspense ve Error Boundary ister.
- Çok küçük chunk da sorundur.

## Tuzaklar

- `lazy()` çağrısını bileşenin içinde yapmak. Her render yeni bileşen üretir, state sıfırlanır.
- Gzip’siz boyuta bakıp karar vermek.

## Devamı sorulabilir

- `preload`, `prefetch` ve `modulepreload` farkı ne?
- Server Component’ler bundle’ı nasıl değiştirir?
