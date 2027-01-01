---
id: next-middleware-proxy
baslik: proxy.ts (eski middleware) ne yapmalı, ne yapmamalı?
soru_en: What is Next.js middleware (now Proxy) used for? A teammate wants to do all authorization and database lookups in it. What do you say?
konu: nextjs
zorluk: orta
onem: iyi
tur: kavram
dakika: 5
etiketler: ["nextjs","proxy","middleware","guvenlik"]
kaynaklar: ["ios:next-middleware-proxy","sbe:fe-next-middleware"]
ilgili: ["next-auth-data-access-layer","next-server-actions"]
sahip: w1
---
## Soru

Ekip arkadaşın bütün yetkilendirmeyi ve DB sorgularını middleware’e koymak istiyor. Ne dersin? Next.js 16’daki adı ne oldu?

## İpuçları

1. Bu kod istek route’a ulaşmadan önce çalışır. Link önden yüklenirken de çalışır mı?
2. Her eşleşen istekte bir DB sorgusu sayfa geçişlerine ne yapar?
3. `matcher` yanlış yazılırsa veriyi kim korur?

## Kısa cevap

Next.js 16’da `middleware.ts` adı `proxy.ts` oldu. Yönlendirme, rewrite, header ve cookie’ye bakan hızlı oturum kontrolü için uygundur. ==Asıl yetki kontrolü verinin okunduğu yerde yapılır, proxy tek güvenlik katmanı olamaz.==

## Cevap

### Örnek

```ts
// proxy.ts
import { NextResponse, type NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  if (!request.cookies.has('session')) {
    const url = new URL('/login', request.url)
    url.searchParams.set('from', request.nextUrl.pathname)
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = { matcher: ['/dashboard/:path*'] }
```

Yalnızca cookie var mı diye bakar. Buna iyimser kontrol denir: girişsiz kullanıcıyı erken yönlendirir, oturumun geçerli olduğunu kanıtlamaz.

### Uygun işler

- Girişsiz kullanıcıyı `/login` adresine yönlendirmek
- Dil seçimi ve A/B testi için rewrite
- Güvenlik başlıkları eklemek
- Basit bot filtresi

### Neden her şeyi koymuyoruz?

1. **Her eşleşen istekte çalışır**, link prefetch’leri dahil. DB sorgusu hepsine gecikme ekler.
2. **Kapsamı kolay kaçar.** Server Action ayrı bir route değildir, kullanıldığı sayfanın adresine POST gider. `matcher` o adresi dışarıda bırakırsa action da korumasız kalır.
3. **Atlanabilir.** CVE-2025-29927’de saldırgan özel bir iç başlık göndererek middleware’i atlayabiliyordu. Yetkiyi yalnızca orada yapan uygulamalar açıkta kaldı.

==Kural: proxy yönlendirir, veri erişim katmanı yetkilendirir.==

### Runtime

Eskiden Edge runtime’da çalışırdı ve Node API’leri kısıtlıydı. Next.js 16’da `proxy.ts` Node.js runtime’ında çalışır. Artık Node kütüphanesi kullanabilirsin ama ağır iş için yine doğru yer değildir.

### Geçiş

Dosya adını `proxy.ts`, fonksiyon adını `proxy` yap. Next.js’in codemod’u bu değişikliği otomatik yapar.

## Aklında kalsın

- Route’tan önce, her eşleşen istekte çalışır.
- Hızlı ve kaba kontroller içindir.
- Yetki, verinin yanında tekrar denetlenir.
- Next 16: `middleware.ts` yerine `proxy.ts`.

## Tuzaklar

- `from` parametresine doğrudan `redirect` yapmak. Dış adrese yönlendirme açığı olur, yalnızca `/` ile başlayan site içi yolu kabul et.
- Statik dosyaları `matcher` dışında bırakmayı unutmak.

## Devamı sorulabilir

- Yetkiyi tek yerde toplayan veri erişim katmanını nasıl kurarsın?
