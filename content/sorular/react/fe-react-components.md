---
id: fe-react-components
baslik: Component nedir, composition kalıtımın yerini nasıl alır?
soru_en: What is a component, how do function and class components differ, and what does composition over inheritance mean in React?
konu: react
zorluk: kolay
onem: iyi
tur: kavram
dakika: 4
etiketler: ["react","component","composition"]
kaynaklar: ["sbe:fe-react-components"]
ilgili: ["fe-react-prop-drilling","react-custom-hook-search","vue-props-emits-slots"]
sahip: w1
---
## Soru

Component nedir? Function ve class component’i karşılaştır. “Presentational/container” ayrımı bugün nasıl yapılıyor ve React neden kalıtım yerine composition önerir?

## İpuçları

1. En sade tanım: girdisi ve çıktısı ne?
2. Bugün class yazmanı gerektiren tek yaygın durum hangisi?
3. Veri çeken kısmı ayrı bir container bileşen yerine nereye koyarsın?
4. `Card` bileşeninin içeriğini bilmesi gerekir mi, yoksa `children` mı alır?

## Kısa cevap

Component, props alıp UI döndüren yeniden kullanılabilir bir fonksiyondur. Yeni kod function component ve hook’larla yazılır, class bugün neredeyse yalnızca error boundary için gerekir. ==Davranışı miras alarak değil, bileşenleri `children` ve prop’larla birleştirerek çeşitlendiririm.==

## Cevap

### Function ve class

| | Function | Class |
|---|---|---|
| State | `useState`, `useReducer` | `this.state` |
| Yan etki | `useEffect` | Lifecycle metotları |
| Mantık paylaşımı | Custom hook | HOC, render prop |
| Bugün | Standart | Eski kod, error boundary |

### Composition örneği

```tsx
import type { ReactNode } from 'react'

type CardProps = { title: string; children: ReactNode; footer?: ReactNode }

function Card({ title, children, footer }: CardProps) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
      {footer && <footer>{footer}</footer>}
    </section>
  )
}

<Card title="Siparişler" footer={<button>Tümü</button>}>
  <OrderList />
</Card>
```

`Card` içinde ne olduğunu bilmez. Sipariş kartı için `OrderCard extends Card` yazmadık, içeriği dışarıdan verdik. Spring’de bağımlılığı miras almak yerine constructor’dan vermek de aynı düşüncedir.

### Görünüm ile veriyi ayırmak

Eskiden veri çeken bir **container** ve yalnızca gösteren bir **presentational** bileşen yazılırdı. Bugün veri kısmı çoğunlukla custom hook’a gider:

```tsx
function OrdersPage() {
  const { orders, status } = useOrders()
  if (status === 'loading') return <Skeleton />
  return <OrderTable orders={orders} />
}
```

`OrderTable` yalnızca prop alır. Ağ olmadan test edilir, başka sayfada da kullanılır.

### Ne zaman bölersin?

- Parça tekrar ediyorsa.
- Kendi state’i varsa ve komşuları etkilememeliyse.
- Adını koyabildiğin ayrı bir iş yapıyorsa.

Her üç satırı bileşene çevirme. ==Erken soyutlama, tekrar eden koddan daha pahalı olabilir.==

## Aklında kalsın

- Component: props girer, UI çıkar.
- Composition `children` ve JSX alan prop’larla kurulur.
- Veri mantığı custom hook’a, görünüm bileşene.

## Tuzaklar

- Bileşeni başka bir bileşenin içinde tanımlamak. Her render’da state’i sıfırlanır.
- Her farklılık için yeni bir boolean prop eklemek. Çoğu zaman `children` yeter.

## Devamı sorulabilir

- Render prop ile custom hook arasında nasıl seçersin?
