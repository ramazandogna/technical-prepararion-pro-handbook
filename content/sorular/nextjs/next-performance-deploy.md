---
id: next-performance-deploy
baslik: LCP’yi düzeltip Next.js’i Docker’a nasıl taşırsın?
soru_en: Mobile LCP is poor and the company wants to move from Vercel to Docker containers behind a load balancer. What do you check, and what changes when self-hosting?
konu: nextjs
zorluk: zor
onem: ek
tur: tasarim
dakika: 10
etiketler: ["nextjs","performans","lcp","docker","self-hosting"]
kaynaklar: ["ios:next-performance-deploy"]
ilgili: ["next-caching-semantics","next-metadata-seo","next-cache-components-ppr"]
sahip: w1
---
## Soru

İki iş var. Mobilde LCP kötü ve şirket uygulamayı Vercel’den, load balancer arkasındaki üç Docker kopyasına taşımak istiyor. Performansta neye bakarsın, kendi sunucunda ne değişir?

## İpuçları

1. LCP elementini bilmeden düzeltemezsin. Görsel mi, font bekleyen metin mi, yavaş sunucu mu?
2. Hero görseli tarayıcı ne zaman keşfediyor? Lazy mi yükleniyor?
3. Üç kopyanın her biri ISR cache’ini nerede tutar?
4. Hangi değerler build anında pakete yazılır, hangileri çalışırken okunur?

## Kısa cevap

Önce gerçek kullanıcı verisiyle LCP elementini bulurum; hero görseli erken yükler, fontu `next/font` ile veririm, TTFB ve istemci JS’ini azaltırım. Taşımada `output: 'standalone'` ile küçük bir imaj çıkarırım. ==Birden çok kopyada asıl konu ortak cache ve hepsinde aynı build’in çalışmasıdır.==

## Cevap

### 1. LCP

LCP, ekrandaki en büyük içeriğin boyandığı andır. Dört parçaya böl: TTFB, kaynağın geç başlaması, indirme, boyamanın gecikmesi.

| Neden | Çözüm |
|---|---|
| Hero görseli geç başlıyor | `loading="eager"` ve `fetchPriority="high"`, doğru `sizes` |
| Font bekleniyor | `next/font` |
| Sunucu yavaş | Statik ya da ISR, yavaş parçayı Suspense ile ayır |
| Çok JavaScript | Server Component, `next/dynamic` |
| Üçüncü taraf script | `next/script` ile `lazyOnload` |

```tsx
<Image src={hero} alt="Yeni sezon" sizes="100vw" loading="eager" fetchPriority="high" />
```

Next.js 16’da `priority` kullanımdan kalktı. Görseli `<head>` içinden önden yüklemek istersen yerine `preload` var.

### 2. Docker imajı

```ts
// next.config.ts
export default { output: 'standalone' }
```

```text
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
CMD ["node", "server.js"]
```

`package*.json` önce kopyalanır, böylece kod değişince bağımlılıklar yeniden kurulmaz. `standalone` çıktısı `static` ve `public` klasörlerini içermez, elle eklenir.

### 3. Birden çok kopya

- **Cache:** her kopya kendi diskini ve belleğini kullanır. Redis gibi ortak bir **cache handler** yaz. Yoksa `revalidateTag` yalnızca isteği alan kopyayı tazeler.
- **Aynı imaj:** tek build’i bütün kopyalara dağıt. Kopya başına build yapma.
- **`NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`:** build sırasında sabitle. Farklı anahtar “Failed to find Server Action” hatası verir.
- **`deploymentId`:** kademeli yayında eski sekmenin yeni sunucuyla karışmasını fark eder, sayfayı tam yeniler.
- **Görsel işleme:** sunucunun CPU’sunu kullanır. Önüne CDN koy ya da ayrı bir görsel servisi kullan.
- **Proxy:** nginx yanıtı biriktirmesin, yoksa streaming çalışmaz.

### 4. Ortam değişkenleri

==`NEXT_PUBLIC_` ile başlayan değer build anında JavaScript’e yazılır, konteyneri farklı değerle başlatmak onu değiştirmez.== Aynı imajı staging ve production’da kullanacaksan bu değeri sunucuda okuyup prop olarak geçir.

### 5. Yayın

Sağlık kontrolü ekle, kapanan kopyanın açık istekleri bitirmesine izin ver, `/_next/static` dosyalarını CDN’de tut. Dosya adları hash’li olduğu için süresiz cache’lenebilir.

## Aklında kalsın

- Önce LCP elementini bul.
- `standalone` artı `static` ve `public`.
- Ortak cache handler, aynı imaj, aynı action anahtarı.
- `NEXT_PUBLIC_` build zamanıdır.

## Tuzaklar

- Ortak cache olmadan yenilemenin bütün kopyalarda çalıştığını varsaymak.
- Hero görselini lazy bırakmak.

## Devamı sorulabilir

- Bu uygulamayı kesintisiz nasıl yayınlarsın?
