---
id: fe-arch-performance
baslik: Yavaş bir React uygulamasını nasıl analiz eder, nasıl hızlandırırsın?
soru_en: A React application feels slow. How do you find out why, and what do you fix first?
konu: frontend
zorluk: orta
onem: sart
tur: tasarim
dakika: 7
etiketler: ["react","performance","profiling","bundle"]
kaynaklar: ["sbe:fe-arch-performance"]
ilgili: ["fe-core-web-vitals","fe-arch-code-splitting","react-performance-transitions","fe-inp-debugging"]
sahip: w3
---
## Soru

“Uygulama yavaş” şikâyeti geldi. Nereden başlarsın? Sorunun türünü nasıl ayırır, hangi sırayla düzeltirsin?

## İpuçları

1. “Yavaş” üç ayrı şey olabilir: geç açılıyor, tıklayınca bekletiyor, veri geç geliyor.
2. Her biri için farklı bir araç var. Hangi panelde ne ararsın?
3. Kod değiştirmeden önce elinde hangi sayı olmalı?

## Kısa cevap

==Önce ölçerim, sonra sorunu türüne ayırırım: yükleme, etkileşim ya da ağ.== Her türün aracı ve çözümü farklıdır. Bir değişiklik yapar, aynı ölçümü tekrarlar, önce ve sonra değerini yazarım.

## Cevap

### 1. Ölç

| Soru | Araç |
|---|---|
| Gerçek kullanıcıda ne oluyor? | `web-vitals` ile RUM, CrUX |
| Hangi task uzun? | DevTools Performance |
| Hangi bileşen, neden render oldu? | React DevTools Profiler |
| Bundle’da ne var? | Bundle analyzer |
| İstekler sırayla mı gidiyor? | Network sekmesi, waterfall |

Profiler’ı production’a yakın bir build’de çalıştır. Dev modundaki ek kontroller sayıları şişirir.

### 2. Türünü ayır

**Geç açılıyor:**
- Route bazında code splitting, kullanılmayan kodu at.
- Görselleri doğru boyutta AVIF ya da WebP ver, LCP görseline öncelik tanı.
- SSR ya da SSG, CDN, doğru cache header’ı.

**Tıklayınca bekletiyor:**
- State’i kullanıldığı yere indir. Çoğu zaman `memo`’dan önce bu çözer.
- Uzun listeyi sanallaştır (TanStack Virtual).
- Acil olmayan güncellemeyi `useDeferredValue` ya da transition ile ertele.
- Ağır hesabı Web Worker’a taşı.

**Veri geç geliyor:**
- Birbirini beklemeyen istekleri paralel at, cache’le, sonraki sayfayı prefetch et.

### 3. Örnek: 5.000 satırlık tablo

Filtre kutusuna her harfte tablo takılıyor. Profiler bütün satırların yeniden render olduğunu gösteriyor.

```tsx
const Row = memo(function Row({ order, onOpen }: RowProps) {
  return <tr onClick={() => onOpen(order.id)}><td>{order.customer}</td></tr>
})

function Orders({ orders }: { orders: Order[] }) {
  const [query, setQuery] = useState('')
  const deferred = useDeferredValue(query) // kutu hemen, liste biraz sonra güncellenir

  const rows = useMemo(() => filterOrders(orders, deferred), [orders, deferred])
  const open = useCallback((id: string) => navigate(`/orders/${id}`), [])

  return (
    <>
      <input aria-label="Sipariş ara" value={query} onChange={(e) => setQuery(e.target.value)} />
      <VirtualTable rows={rows} renderRow={(o) => <Row key={o.id} order={o} onOpen={open} />} />
    </>
  )
}
```

En büyük kazanç sanallaştırmadan gelir: 5.000 satır yerine ekrandaki 30 satır çizilir. React Compiler kullanıyorsan elle yazılan `memo`, `useMemo` ve `useCallback`’in çoğu gereksizdir; sanallaştırma ve erteleme yine gerekir.

### 4. Doğrula ve koru

Aynı cihazda aynı ölçümü tekrarla, sonra saha verisini izle. CI’a bundle bütçesi koy ki kazanç üç ay sonra geri gitmesin.

## Aklında kalsın

- Ölç, ayır, düzelt, yeniden ölç.
- Yükleme, etkileşim ve ağ ayrı sorunlardır.
- Önce state’in yerini düzelt, `memo` sonra gelir.
- En hızlı DOM, hiç oluşturulmayan DOM’dur.

## Tuzaklar

- Her bileşene `memo` koymak. Her render’da yeni nesne geçiyorsan karşılaştırma boşa gider.
- Dev build’de ölçüp karar vermek.

## Devamı sorulabilir

- `React.memo` verdiğin bileşen hâlâ render oluyor, neden?
- Performans gerilemesini CI’da nasıl yakalarsın?
