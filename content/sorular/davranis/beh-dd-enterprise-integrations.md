---
id: beh-dd-enterprise-integrations
baslik: Müşteri sitesinde bozulan bir entegrasyonu nasıl teşhis edip anlattın?
soru_en: You worked on integrations for enterprise clients. Describe a difficult integration issue: what broke, how you diagnosed it, and how you communicated with the client.
konu: davranis
zorluk: orta
onem: iyi
tur: proje
dakika: 10
etiketler: ["proje-anlatimi","ssr","spa","hydration","entegrasyon","iletisim"]
kaynaklar: ["ios:beh-dd-enterprise-integrations"]
ilgili: ["beh-dd-accessibility-platform","beh-conflict-disagreement","beh-star-story-bank"]
sahip: w7
---
## Soru

*“Kurumsal müşteriler için entegrasyon yaptın. Zor bir entegrasyon sorununu anlat: ne bozuldu, nasıl teşhis ettin, müşteriyle nasıl iletişim kurdun?”*

## İpuçları

1. Başkasının sitesinde çalışan kod, SSR sayfada ve SPA’da nasıl farklı davranır?
2. Hydration’ı, sayfa yenilenmeden değişen route’u ve DOM’un ne zaman var olduğunu düşün.
3. Hikâyenin yarısı kod değil, müşteriyle yapılan toplantı.
4. Çözümü tek müşteriye değil hepsine nasıl taşıdın?

## Kısa cevap

Kök nedeni net söylerim: SSR, hydration, SPA route’u ya da zamanlama. Küçük bir örnekte nasıl yeniden ürettiğimi ve çözümü nasıl genelleştirdiğimi anlatırım. ==Hikâyenin diğer yarısı, sorunu müşteriye sade dille ve seçeneklerle anlatmaktır.==

## Cevap

### Bu alandaki tipik kök nedenler

- **SSR:** `window` ya da `document` kullanan kod sunucuda çalışır ve hata verir.
- **Hydration uyuşmazlığı:** hydration, framework’ün sunucudan gelen HTML’e istemcide bağlanmasıdır. Script’in o arada DOM’u değiştirirse framework beklediğini bulamaz.
- **SPA route değişimi:** sayfa yenilenmez, yalnız yüklenişte çalışan script ikinci sayfada hiç çalışmaz.
- **Zamanlama:** kodun aradığı eleman henüz DOM’da yok.
- **İzolasyon:** sitenin CSS’i ya da global JavaScript’i seninkiyle çakışır.

### Nasıl teşhis edersin?

1. Sorunu müşterinin test ortamında gör, konsol ve ağ sekmesine bak.
2. Küçük bir SSR ve bir SPA örneğinde yeniden üret.
3. Sunucudan gelen HTML ile hydration sonrası DOM’u karşılaştır.

### Örnek bir düzeltme

Yöntemi gösteren bir örnek: script’i tarayıcıda, DOM hazırken ve her route değişiminde çalıştır.

```tsx
'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

export function Widget() {
  const pathname = usePathname()
  useEffect(() => {
    // effect sunucuda çalışmaz, hydration'dan sonra çalışır
    const widget = window.AcmeWidget?.mount({ path: pathname })
    return () => widget?.destroy() // eski sayfanın dinleyicileri kalmasın
  }, [pathname])
  return null
}
```

Stil çakışması için kendi arayüzünü Shadow DOM içine koymak bir seçenektir.

### Müşteriyle iletişim

Kurumsal müşteri risk ve tarih duymak ister:

1. Nedeni sade dille söyle: “Siteniz sayfayı yenilemeden değiştiriyor, kodumuz da yalnız ilk açılışta çalışıyordu.”
2. Seçenekleri bedelleriyle sun.
3. Sonraki adımları ve tarihi yazılı olarak paylaş.
4. Yayına çıkınca geri dönüp doğrula.

==“Sizin kodunuz bozuk” demek doğru olsa bile toplantıyı kaybettirir.==

### Kalıcı sonuç

Genel bir çözüm, entegrasyon kılavuzu ve her sürümden önce hem SSR hem SPA örnek uygulamada test.

## Aklında kalsın

- Kök nedeni adıyla söyle.
- Küçük bir örnekte yeniden üret.
- Çözümü tüm müşterilere taşı.
- İletişim yarısını atlama.

## Tuzaklar

- Müşterinin kodunu suçlamak.
- “Birkaç uyumluluk sorunu çözdük” gibi belirsiz bir anlatım.

## Devamı sorulabilir

- Hydration uyuşmazlığı nedir, nasıl ayıklarsın?
- Gömülü bir script’i farklı framework’lerde otomatik nasıl test edersin?

## Kaynaklar

- [React: hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot)
- [Next.js: usePathname](https://nextjs.org/docs/app/api-reference/functions/use-pathname)
