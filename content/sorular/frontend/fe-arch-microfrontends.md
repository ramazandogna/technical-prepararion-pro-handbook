---
id: fe-arch-microfrontends
baslik: Micro-frontend ne zaman mantıklı, ne zaman gereksiz yük?
soru_en: What are micro-frontends, how can you implement them, and when are they worth the cost?
konu: frontend
zorluk: zor
onem: ek
tur: karsilastirma
dakika: 5
etiketler: ["micro-frontends","module-federation","monorepo","architecture"]
kaynaklar: ["sbe:fe-arch-microfrontends"]
ilgili: ["fe-arch-project-structure","fe-embeddable-widget-design","fe-arch-design-system"]
sahip: w3
---
## Soru

Yöneticin “frontend’i de mikroservis gibi bölelim” diyor. Micro-frontend nedir, hangi yollarla yapılır, hangi durumda evet, hangisinde hayır dersin?

## İpuçları

1. Çözülen sorun teknik mi, ekiplerin birbirini beklemesi mi?
2. İki parça React’in farklı sürümünü getirirse kullanıcı ne indirir?
3. Ayrı deploy gerekmiyorsa aynı düzeni monorepo ile kurabilir misin?

## Kısa cevap

Micro-frontend, frontend’i ekiplerin ayrı ayrı yayınlayabildiği parçalara böler. ==Çözdüğü sorun kod düzeni değil, ekiplerin birbirinin yayınını beklemesidir.== Birkaç ekipten azsan sınırları lint ile korunan bir monorepo daha ucuzdur.

## Cevap

### Yollar

| Yol | Birleşme | Artısı | Eksisi |
|---|---|---|---|
| **Route ayrımı** | `/shop` ve `/account` ayrı uygulama | En basit, tam bağımsız | Geçişte tam sayfa yüklenir |
| **Module Federation** | Çalışma anında uzak modül | Tek sayfada parçalar | Sürüm uyumu, zor hata ayıklama |
| **iframe** | Tarayıcı | Güçlü yalıtım | Boyut, odak, derin link |
| **Web Components** | Custom element | Framework’ten bağımsız | SSR ve form uyumu zahmetli |
| **Build anında paket** | npm | Tip güvenli | Ayrı deploy **yok** |

Son satır çoğu kişinin micro-frontend sandığı şeydir. Paketi güncellemek için ana uygulamayı yeniden yayınlarsın.

### Module Federation

```ts
// vite.config.ts (host)
import { federation } from '@module-federation/vite'

federation({
  name: 'shell',
  remotes: {
    orders: {
      type: 'module',
      name: 'orders',
      entry: 'https://orders.example.com/remoteEntry.js',
    },
  },
  shared: { react: { singleton: true }, 'react-dom': { singleton: true } },
})
```

`singleton` olmazsa iki React yüklenebilir ve hook’lar “Invalid hook call” ile düşer. Uzak parça açılmazsa sayfa ayakta kalmalı: Error Boundary ile sar.

### Bedeli

- Tekrarlanan bağımlılık, büyüyen indirme.
- Görünüm ayrışması. Ortak design system şart olur.
- Ortak state ve gezinme için sözleşme gerekir. URL ve event yeterli olmalı.
- N ayrı pipeline, N ayrı izleme.

==Parçalar hep birlikte yayınlanmak zorundaysa dağıtık monolit kurmuşsundur: iki dünyanın da bedelini ödersin.==

### Karar

- **Evet:** Çok sayıda bağımsız ekip, farklı yayın takvimi, eski uygulamadan parça parça geçiş.
- **Hayır:** Bir iki ekip, tek yayın takvimi. Özelliğe göre klasör, lint sınırı, Nx ya da Turborepo.

## Aklında kalsın

- Sebep ekip bağımsızlığıdır.
- En basit yol route ayrımıdır.
- Paket paylaşmak ayrı deploy değildir.
- React tekil olmalı.

## Tuzaklar

- “Modern mimari” diye üç kişilik ekipte kurmak.
- Parçalar arasında global store paylaşmak.

## Devamı sorulabilir

- Oturum bilgisini parçalar arasında nasıl paylaşırsın?
- Uzak parçanın uyumsuz sürüm yayınlamasını nasıl yakalarsın?
