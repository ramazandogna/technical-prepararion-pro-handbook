---
id: react-error-boundaries-suspense
baslik: Error boundary ve Suspense neyi yakalar, neyi yakalamaz?
soru_en: Explain error boundaries and Suspense. What do they catch, what do they not catch, and where do you place them?
konu: react
zorluk: orta
onem: iyi
tur: kavram
dakika: 5
etiketler: ["react","error-boundary","suspense"]
kaynaklar: ["ios:react-error-boundaries-suspense","sbe:fe-react-error-boundary"]
ilgili: ["fe-react-lazy-suspense","next-not-found-vs-error","next-streaming-suspense"]
sahip: w1
---
## Soru

Error boundary ile Suspense’in işini ayır. Aşağıdaki iki hatadan hangisini `ErrorBoundary` yakalar? Bu sınırları uygulamada nereye koyarsın?

```jsx
function Chart({ data }) {
  const max = data.points.length          // data null ise hata
  return <button onClick={() => { throw new Error('tıklama') }}>{max}</button>
}

<ErrorBoundary fallback={<p>Grafik açılamadı</p>}>
  <Chart data={null} />
</ErrorBoundary>
```

## İpuçları

1. Biri “henüz hazır değil”, diğeri “bir şey patladı” durumunu yönetir.
2. Error boundary, React alt ağacı **render ederken** çıkan hatayı yakalar. `onClick` render’ın parçası mı?
3. Suspense ancak biri “askıya alırsa” çalışır: `lazy`, `use(promise)` ya da Suspense destekli veri kaynağı.
4. Sınırı, tek başına işe yarayan her bölgenin etrafına koy.

## Kısa cevap

Suspense “henüz hazır değil”, error boundary “hata oldu” durumunda yedek arayüz gösterir. ==Error boundary render sırasındaki hatayı yakalar, event handler’daki ve `setTimeout` içindeki hatayı yakalamaz.== Örnekte `null` veri hatası yakalanır, tıklama hatası yakalanmaz.

## Cevap

### Error boundary

Boundary yoksa render sırasındaki bir hata bütün uygulamayı ekrandan kaldırır. Boundary yalnızca kendi alt ağacını yedek arayüzle değiştirir.

| Yakalar | Yakalamaz |
|---|---|
| Render hatası | Event handler (`try/catch` kullan) |
| Lifecycle ve constructor hatası | `setTimeout`, sıradan promise |
| `useTransition`’ın `startTransition`’ı içindeki hata | Sunucuda render hatası |
| `use(promise)` reddi | Kendi içindeki hata |

Hâlâ class olarak yazılır. Çoğu ekip `react-error-boundary` paketini kullanır:

```jsx
import { ErrorBoundary } from 'react-error-boundary'

<ErrorBoundary
  fallbackRender={({ resetErrorBoundary }) => (
    <div role="alert">
      <p>Grafik açılamadı.</p>
      <button onClick={resetErrorBoundary}>Tekrar dene</button>
    </div>
  )}
  onError={(error) => report(error)}
  resetKeys={[reportId]}
>
  <Suspense fallback={<ChartSkeleton />}>
    <RevenueChart id={reportId} />
  </Suspense>
</ErrorBoundary>
```

`resetKeys` değişince hata durumu kendiliğinden temizlenir. “Tekrar dene”nin işe yaraması için hatalı verinin cache’i de temizlenmelidir, yoksa aynı hata yeniden gelir.

### Suspense

Alt ağaçtan biri askıya alınınca en yakın `fallback` görünür. ==Suspense, `useEffect` içindeki `fetch`’i görmez.== Tetikleyenler:

- `React.lazy` ile ayrılmış kod
- `use(promise)`
- Framework’ün veri katmanı, TanStack Query’nin `useSuspenseQuery` hook’u

Güncelleme bir transition içindeyse React mevcut ekranı korur, yeniden iskelet göstermez. Sunucuda ise Suspense sınırları streaming’i sağlar: kabuk önce, yavaş parçalar sonra gelir.

### Nereye koymalı?

1. Kökte bir error boundary: son savunma hattı.
2. Her bağımsız bölgede bir çift: widget, panel, route.
3. Çok sık koyma. Her satırda ayrı spinner sayfayı dağınık gösterir.

Next.js aynı iki sınırı `loading.tsx` ve `error.tsx` dosyalarıyla verir.

### Raporlama

React 19’da `createRoot` için `onCaughtError` ve `onUncaughtError` seçenekleri var. Hataları tek yerden Sentry gibi bir araca gönderebilirsin.

## Aklında kalsın

- Suspense bekler, error boundary kurtarır.
- Event handler hatası `try/catch` ister.
- Her bağımsız bölge kendi sınırını alır.
- Tekrar denemede veri de sıfırlanmalı.

## Tuzaklar

- `onClick` içindeki hatayı boundary’nin yakalamasını beklemek.
- Tek bir kök boundary ile yetinmek. Küçük bir widget bütün sayfayı götürür.

## Devamı sorulabilir

- Event handler’daki hatayı boundary’ye nasıl taşırsın? İpucu: `react-error-boundary` içindeki `useErrorBoundary`.
