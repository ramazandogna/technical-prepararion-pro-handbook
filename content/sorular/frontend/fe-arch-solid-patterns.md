---
id: fe-arch-solid-patterns
baslik: SOLID ve tasarım desenleri React’te nasıl karşılık bulur?
soru_en: How do SOLID and common design patterns show up in frontend code? Give a React example for each.
konu: frontend
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["solid","design-patterns","react","architecture"]
kaynaklar: ["sbe:fe-arch-solid-patterns"]
ilgili: ["be-oop-solid","fe-arch-project-structure","js-mc-event-emitter","be-oop-patterns-structural"]
sahip: w3
---
## Soru

Sınıf yazmadığın bir React projesinde SOLID ne işe yarar? Her harf için bir bileşen ya da hook örneği ver. Günlük kodda hangi tasarım desenlerini görüyorsun?

## İpuçları

1. “Değişmesi için tek sebep” bileşen için ne demek? Veri çekme ve çizim ayrı sebepler mi?
2. Bileşene her istekte yeni bir boolean prop eklemek yerine ne yapabilirsin?
3. Backend’den gelen `total_cents` alanı kaç dosyada geçmeli?

## Kısa cevap

Harfler sınıfa değil sınırlara dairdir: küçük sorumluluk, `children` ile genişleme, dar props, somut kütüphane yerine arayüze bağlanma. ==Faydası, bir değişikliğin tek dosyada kalmasıdır.== En sık desenler adapter, observer, compound component ve strategy’dir.

## Cevap

### Harf harf

| İlke | React’te | Kötü işaret |
|---|---|---|
| **S** Tek sorumluluk | UI bileşende, mantık hook’ta, istek API modülünde | 400 satırlık bileşen |
| **O** Genişlemeye açık | `children`, slot prop’u | `showIcon`, `isBlue`, `withFooter`… |
| **L** Yerine geçebilme | `SubmitButton`, `Button`’ın bütün props’unu onurlandırır | `disabled`’ı yok sayan varyant |
| **I** Dar arayüz | `<Avatar name src />` | `<Avatar user={tümKullanıcı} />` |
| **D** Tersine bağımlılık | Bileşen `useOrders()`’ı bilir, axios’u bilmez | Bileşende `axios.get` |

**O** için örnek. Her durumu prop yapmak yerine yeri aç:

```tsx
// Her istek Card'ı değiştirir
<Card title="Sipariş" showBadge badgeColor="red" footerButtonText="İptal" />

// Card değişmeden genişler
<Card>
  <Card.Header>Sipariş <Badge tone="danger">Gecikti</Badge></Card.Header>
  <Card.Footer><Button>İptal</Button></Card.Footer>
</Card>
```

İkinci kullanım **compound component** desenidir.

### Adapter

```ts
type OrderDto = { order_id: string; total_cents: number; state: 'P' | 'S' }
type Order = { id: string; total: string; status: string }

const STATUS = { P: 'Hazırlanıyor', S: 'Kargoda' } as const
const money = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' })

export const toOrder = (dto: OrderDto): Order => ({
  id: dto.order_id,
  total: money.format(dto.total_cents / 100),
  status: STATUS[dto.state],
})
```

==Backend alan adını değiştirirse yalnızca bu fonksiyon değişir.==

### Strategy

```ts
const shippingCost = {
  standard: (kg: number) => 50 + kg * 5,
  express: (kg: number) => 120 + kg * 9,
} satisfies Record<string, (kg: number) => number>

const cost = shippingCost[method](weight) // if zinciri yok, yeni yöntem tek satır
```

### Öbürleri

- **Observer:** Store aboneliği, event emitter.
- **Facade:** `http` sarmalayıcısı.
- **Composite:** Kendini çağıran ağaç bileşeni.
- **Provider:** Context ile bağımlılık verme. Testte sahtesini vermeyi kolaylaştırır.

### Dozu

İlke amaç değildir. Bir kez kullanılan bileşeni beş parçaya bölmek okumayı zorlaştırır. İkinci gerçek ihtiyaç gelince ayır.

## Aklında kalsın

- SRP: değişme sebebine göre böl.
- OCP: boolean prop yerine composition.
- DIP: bileşen kütüphaneyi değil hook’u bilsin.
- Adapter, DTO’yu kapıda durdurur.

## Tuzaklar

- Yalnızca harflerin tanımını saymak.
- Tek uygulaması olan her şeye arayüz yazmak.

## Devamı sorulabilir

- Hook’lar hangi eski deseni gereksiz kıldı?
- Compound component’te parçalar state’i nasıl paylaşır?
