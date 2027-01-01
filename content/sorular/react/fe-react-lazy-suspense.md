---
id: fe-react-lazy-suspense
baslik: React.lazy ile ilk bundle’ı nasıl küçültürsün?
soru_en: How do React.lazy and Suspense work, and how do you use them for code splitting?
konu: react
zorluk: kolay
onem: iyi
tur: kod
dakika: 5
etiketler: ["react","lazy","suspense","code-splitting"]
kaynaklar: ["sbe:fe-react-lazy-suspense"]
ilgili: ["react-error-boundaries-suspense","next-streaming-suspense","fe-arch-code-splitting"]
sahip: w1
---
## Soru

Ayarlar sayfası ağır bir editör kütüphanesi içeriyor ve ana sayfayı yavaşlatıyor. `React.lazy` ve `Suspense` ile nasıl ayırırsın? Chunk yüklenemezse ne olur?

## İpuçları

1. `import()` bir promise döner ve build aracına “bunu ayrı dosya yap” der.
2. Dosya gelene kadar ekranda ne görünecek?
3. `lazy(...)` çağrısını bileşenin içine yazarsan her render’da ne olur?
4. Yeni sürüm yayınlandı, eski sekme silinmiş bir chunk istiyor. Hatayı kim yakalar?

## Kısa cevap

`React.lazy`, bileşenin kodunu ayrı bir dosyaya (chunk) ayırır ve ilk render’da indirir. `Suspense` dosya gelene kadar fallback gösterir. ==Yükleme başarısız olabileceği için yanına bir error boundary koyarım.==

## Cevap

### Route düzeyinde ayırmak

```jsx
import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { ErrorBoundary } from 'react-error-boundary'
import Home from './pages/Home'

const Settings = lazy(() => import('./pages/Settings'))

export function App() {
  return (
    <ErrorBoundary fallback={<p>Sayfa yüklenemedi. Yenileyip tekrar dene.</p>}>
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}
```

`Settings` ve yalnızca onun kullandığı kütüphaneler ayrı chunk olur. `lazy` modülün **default export**’unu bekler.

### Ne zaman, neyi ayırırsın?

- Route’lar: en kolay ve en etkili yer.
- Kullanıcı açana kadar gerekmeyen ağır parça: editör, grafik, harita, modal.
- Küçük bir butonu ayırma. Ek istek, kazandığından fazla sürer.

### Beklemeyi gizlemek

Kullanıcı linkin üzerine gelince indirmeye başla:

```jsx
const loadSettings = () => import('./pages/Settings')
const Settings = lazy(loadSettings)

<Link to="/settings" onPointerEnter={loadSettings} onFocus={loadSettings}>Ayarlar</Link>
```

Modül bir kez indirilir, ikinci `import()` aynı sonucu kullanır.

### Zaten görünen ekranı koru

Sekme değişiminde eski içerik yerine iskelet göstermek istemiyorsan güncellemeyi `startTransition` içine al. React yeni kod gelene kadar mevcut ekranı tutar.

### Suspense başka neyi bekler?

`use(promise)`, `useSuspenseQuery` ve framework’lerin veri katmanı. `useEffect` içindeki `fetch` Suspense’i tetiklemez. Next.js’te Server Component’ler zaten ayrılır, tarayıcı parçası için `next/dynamic` kullanılır.

## Aklında kalsın

- `lazy` kodu ayırır, `Suspense` beklemeyi, error boundary hatayı yönetir.
- Ayırmaya route’lardan başla.
- `lazy` çağrısı modül düzeyinde durur.

## Tuzaklar

- ==`lazy` çağrısını bileşen içinde yapmak: her render yeni bir bileşen tipi üretir ve state sıfırlanır.==
- İlk ekranda görünen ana içeriği lazy yapmak. Kullanıcı daha geç görür.

## Devamı sorulabilir

- Kazancı nasıl ölçersin? Bundle analizi ve Network paneli.
- Yeni deploy sonrası bulunamayan chunk sorununu nasıl çözersin?
