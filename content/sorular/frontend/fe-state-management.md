---
id: fe-state-management
baslik: Bu state nerede durmalı, global store’a ne zaman gerçekten ihtiyaç var?
soru_en: In a product dashboard you have the current user, orders, table filters, a modal and an unsaved form. Where does each piece of state belong, and when do you need a global store?
konu: frontend
zorluk: orta
onem: sart
tur: tasarim
dakika: 6
etiketler: ["state","server-state","url-state","architecture"]
kaynaklar: ["ios:fe-state-management"]
ilgili: ["fe-integ-data-fetching","react-context-performance","vue-pinia-architecture"]
sahip: w3
---
## Soru

Bir yönetim panelinde şunlar var: giriş yapan kullanıcı, API’den gelen siparişler, tablo filtreleri, bir modalın açık olup olmadığı, kaydedilmemiş form. Her biri nerede durmalı? Global store’u ne zaman kullanırsın?

## İpuçları

1. Bu verilerin doğrusu nerede: sunucuda mı, URL’de mi, yalnızca bir bileşende mi?
2. Sipariş listesi aslında bir kopya. Bir kopyanın neye ihtiyacı olur?
3. Filtrelenmiş görünümü iş arkadaşına link olarak atabilmeli misin?
4. Siparişler query cache’e, filtreler URL’e, modal ve form yerelde, kullanıcı küçük bir global store’da.

## Kısa cevap

Önce state’in türünü belirlerim: sunucu, URL, yerel UI, form ya da global istemci. ==Siparişler sunucu state’idir, store’da değil query cache’te durur.== Global store yalnızca uygulamanın uzak köşelerinin paylaştığı ve sahibi istemci olan veri içindir.

## Cevap

### Yerleştirme

| State | Tür | Yer |
|---|---|---|
| Siparişler | Sunucu | Query cache (TanStack Query, Pinia Colada, SWR, loader) |
| Filtre, sıralama, sayfa | URL | Query parametreleri |
| Modal açık mı | Yerel UI | Bileşenin kendi state’i |
| Kaydedilmemiş form | Form | Yerel ya da form kütüphanesi, gerekirse taslak `localStorage`’da |
| Giriş yapan kullanıcı | Global | Küçük store ya da context |

Kullanıcı bilgisi de sunucudan geliyorsa onu da query cache’te tutabilirsin. Çok yerden okunması tek başına store gerektirmez.

### Sunucu state’i neden farklı?

Elindeki liste, başka yerde değişebilen bir verinin kopyasıdır. Kopya şunları ister: bayatlama kuralı, aynı isteğin birleştirilmesi, mutation sonrası yenileme, loading ve error durumları. Store’a elle kopyalarsan hepsini yeniden yazarsın.

```tsx
function OrdersPage() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? 'all'

  const { data: orders = [], isPending } = useQuery({
    queryKey: ['orders'],
    queryFn: fetchOrders,
  })

  const visible = status === 'all' ? orders : orders.filter((o) => o.status === status) // türet

  return (
    <>
      <StatusFilter value={status} onChange={(s) => setParams({ status: s })} />
      {isPending ? <TableSkeleton /> : <OrdersTable rows={visible} />}
    </>
  )
}
```

==`visible` ayrı bir state değildir, iki kaynaktan türetilir.== Ayrı tutsaydın biri güncellenip öbürü güncellenmediğinde ekran yanlış veri gösterirdi.

### Global store ne zaman?

İki koşul birlikte:

1. Ağacın birbirinden uzak parçaları kullanıyor.
2. Sahibi istemci: tema tercihi, misafir sepeti, çok adımlı sihirbaz, toast kuyruğu.

Küçük tut, dışarıya ham atama yerine action aç.

### Karar sırası

1. Türetebiliyor musun? State tutma.
2. Tek bileşen mi kullanıyor? Yerel.
3. Birkaç kardeş mi? En yakın ortak parent’a çıkar.
4. Link ile paylaşılmalı mı? URL.
5. Sunucudan mı geliyor? Query cache.
6. Hiçbiri değilse global store.

## Aklında kalsın

- Önce türünü bul, kütüphane sonra gelir.
- Sunucu verisi cache’tir, store değil.
- Filtre URL’de durursa paylaşılır, yenilemede kaybolmaz.
- Kopyalama, türet.

## Tuzaklar

- Her şeyi Redux ya da Pinia’ya koymak.
- Çekilen veriyi store’a kopyalayıp yenileme kuralı yazmamak.

## Devamı sorulabilir

- Sipariş durumunu optimistic güncellersen hata olunca ne yaparsın?
- SSR’da global store neden istekler arasında sızıntı yaratabilir?
