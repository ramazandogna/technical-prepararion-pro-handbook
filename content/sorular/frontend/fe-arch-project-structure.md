---
id: fe-arch-project-structure
baslik: Büyüyen bir React projesinde klasör yapısını nasıl kurarsın?
soru_en: How do you structure folders in a large React or Next.js project, and how do you keep the boundaries from eroding?
konu: frontend
zorluk: orta
onem: iyi
tur: tasarim
dakika: 5
etiketler: ["architecture","folder-structure","feature-based"]
kaynaklar: ["sbe:fe-arch-project-structure"]
ilgili: ["fe-arch-solid-patterns","fe-arch-microfrontends","fe-integ-api-layer","be-oop-cohesion-coupling"]
sahip: w3
---
## Soru

Projede `components/` klasöründe 200 dosya var. “Siparişler” özelliğini değiştirmek için beş klasörde geziyorsun. Yapıyı nasıl kurarsın ve zamanla bozulmasını nasıl önlersin?

## İpuçları

1. Dosyaları türüne göre mi, birlikte değiştikleri işe göre mi toplamalı?
2. Bir özelliğin iç dosyasını başka özellik import edebilmeli mi?
3. Bu kuralı insanlar hatırlamazsa kim hatırlatır?

## Kısa cevap

Küçük projede türe göre, büyüyünce özelliğe göre klasörlerim. ==Birlikte değişen dosyalar birlikte durur ve bağımlılık tek yöne akar: app, features, shared.== Kuralı lint denetler, yoksa birkaç ayda bozulur.

## Cevap

### Türe göre

![Eski bir Create React App projesinin klasör yapısı](img/45-fe-cra-structure.gif)

`components/`, `pages/`, `services/` ayrımı başlangıçta anlaşılırdır. Özellik sayısı artınca bir iş klasörlere dağılır, neyin nereye ait olduğu görünmez. Görseldeki Create React App artık önerilmiyor, yeni projede Vite ya da bir framework kullanılır.

### Özelliğe göre

![Özelliğe göre klasör yapısı](img/fe-feature-structure.png)

```text
src/
  app/              # route, provider, layout
  features/
    orders/
      api/          # getOrders, useOrdersQuery
      components/   # OrderTable, OrderFilters
      model/        # tipler, şemalar, store
      index.ts      # dışarı açılan tek kapı
  shared/
    ui/             # Button, Modal
    lib/            # http client, tarih
```

Test ve story bileşenin yanında durur. Bir özelliği silmek tek klasörü silmektir.

### Kurallar

- `app` özellikleri, özellikler `shared`’ı kullanır. Ters yön yok.
- ==Özellikler birbirini doğrudan import etmez.== İkisini birleştiren iş `app`’te, yani sayfada yapılır.
- Dışarı açılan her şey `index.ts`’ten geçer.

```js
// eslint.config.js içinden
'import/no-restricted-paths': ['error', {
  zones: [
    { target: './src/shared', from: ['./src/features', './src/app'] },
    { target: './src/features', from: './src/app' },
    { target: './src/features/orders', from: './src/features', except: ['./orders'] },
  ],
}]
```

### shared çöplüğe dönmesin

Bir şey ikinci kez gerekince hemen taşıma. İki kullanım gerçekten aynı sebeple değişiyorsa `shared`’a al. İş kuralı içeren bileşen oraya ait değildir.

Backend karşılığı package-by-feature ve modüler monolittir. Feature-Sliced Design aynı fikrin katmanları isimlendirilmiş hâlidir, küçük ekibe ağır gelebilir.

### Geçiş

Tek seferde taşıma. Yeni özelliği yeni yapıda yaz, eskisini dokundukça taşı.

## Aklında kalsın

- Birlikte değişen birlikte durur.
- app, features, shared: tek yön.
- `index.ts` kapıdır.
- Kuralı lint korur.

## Tuzaklar

- Beş ekranlık projeye altı katman kurmak.
- Dev `index.ts` dosyaları. Gereksiz modülleri de yükletip dev sunucusunu yavaşlatabilir, döngüsel import üretebilir.

## Devamı sorulabilir

- İki özellik aynı “kullanıcı” tipini istiyorsa nereye koyarsın?
- Bu yapı Next.js App Router ile nasıl birleşir?
