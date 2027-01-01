---
id: next-caching-semantics
baslik: Admin fiyatı değiştirdi ama sayfa eski: cache’i nasıl çözersin?
soru_en: Users see a stale price after an admin updates it. Explain the Next.js caching layers, the current defaults, and how to show the update immediately.
konu: nextjs
zorluk: zor
onem: sart
tur: kavram
dakika: 8
etiketler: ["nextjs","cache","revalidation","server-actions"]
kaynaklar: ["ios:next-caching-semantics","sbe:fe-next-caching"]
ilgili: ["next-cache-components-ppr","next-ssr-ssg-isr","next-server-actions"]
sahip: w1
---
## Soru

Admin fiyatı güncelliyor ama ürün sayfası eski fiyatı gösteriyor. Next.js’teki cache katmanlarını, bugünkü varsayılanları ve güncellemeyi hemen göstermenin yolunu anlat.

## İpuçları

1. Eski fiyat kaç yerde saklanmış olabilir? Sunucuda ve tarayıcıda ayrı ayrı düşün.
2. Next.js 15’ten beri `fetch` varsayılan olarak cache’lenmez. Sayfa yine de neden eski kalabilir?
3. Cache’i kapatmak yerine veriye bir etiket verip yalnızca onu geçersiz kılabilir misin?
4. Kaydeden kişi değişikliği **hemen** görmeli. `updateTag` ile `revalidateTag` arasında hangisi bunu sağlar?

## Kısa cevap

Önce hangi katmanın eski değeri verdiğini bulurum: veri cache’i, üretilmiş sayfa ya da tarayıcıdaki router cache’i. ==`fetch` cache’lenmese bile istek verisi okumayan route build’de statik üretilmiş olabilir.== Veriyi etiketler, kaydeden Server Action içinde `updateTag` çağırırım.

## Cevap

### Katmanlar

| Katman | Nerede? | Ne saklar? | Ne kadar? |
|---|---|---|---|
| Request memoization | Sunucu | Aynı `fetch` sonucu | Tek istek |
| Data cache | Sunucu | Cache’lenmesini istediğin veri | İstekler arası |
| Full route cache | Sunucu | Statik route’un HTML’i ve RSC çıktısı | Yenilenene kadar |
| Router cache | Tarayıcı | Ziyaret edilen ve önden yüklenen route’lar | Kısa süre |

RSC çıktısı (payload), Server Component’lerin serileştirilmiş sonucudur.

### Sürüm farkı

- **Next 14:** `fetch` varsayılan olarak cache’lenirdi.
- **Next 15 ve sonrası:** `fetch` ve GET route handler’lar cache’lenmez, sen istersin.
- **Next 16, Cache Components açık:** veri varsayılan olarak dinamiktir, `'use cache'` ile seçerek cache’lersin.

Mülakatta “hangi sürüm?” diye sormak iyi bir başlangıçtır.

==“`fetch` cache’lenmiyor” demek “sayfa her istekte üretiliyor” demek değildir.== Fiyat DB’den ORM ile okunuyorsa ve sayfa `cookies()` gibi bir şey kullanmıyorsa, fiyat build anında HTML’e yazılmış olabilir.

### Okurken etiketle

```ts
export async function getProduct(id: string) {
  const res = await fetch(`${process.env.API_URL}/products/${id}`, {
    cache: 'force-cache',
    next: { tags: [`product-${id}`] },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
```

`fetch` kullanmıyorsan, Cache Components ile fonksiyonun içine `'use cache'` ve `cacheTag()` yaz.

### Yazarken geçersiz kıl

```ts
'use server'
import { updateTag } from 'next/cache'

export async function updatePrice(id: string, price: number) {
  await requireAdmin()
  await db.product.update({ where: { id }, data: { price } })
  updateTag(`product-${id}`)
}
```

### Hangi fonksiyon?

| Fonksiyon | Davranış | Nerede çağrılır? |
|---|---|---|
| `updateTag(tag)` | Veriyi hemen düşürür, sonraki okuma taze veriyi bekler | Yalnızca Server Action |
| `revalidateTag(tag, 'max')` | Eskiyi verir, arkada yeniler | Server Action, route handler |
| `revalidateTag(tag, { expire: 0 })` | Hemen düşürür | Webhook gibi Server Action dışı yerler |
| `revalidatePath(path)` | Tek bir yolu geçersiz kılar | İkisi de |

==Admin’in kendi değişikliğini görmesi için `updateTag`, herkes için biraz gecikme uygunsa `revalidateTag(tag, 'max')`.== `updateTag` aynı yanıtta sayfayı yeniden render eder ve tarayıcıdaki router cache’ini temizler. `'max'` bunu yapmaz.

### Birden çok sunucu

Kendi sunucunda birkaç kopya çalıştırıyorsan her biri kendi cache’ini tutar. Ortak bir cache handler (örneğin Redis) yoksa geçersiz kılma yalnızca isteği alan kopyayı etkiler.

## Aklında kalsın

- Önce katmanı bul, sonra çöz.
- `fetch` varsayılanı ile sayfanın statik olması ayrı konulardır.
- Veriyi etiketle, yazınca yalnızca o etiketi geçersiz kıl.
- `updateTag` hemen, `revalidateTag(…, 'max')` arkada yeniler.

## Tuzaklar

- Next 13 ve 14 varsayılanlarını bugünkü davranış gibi anlatmak.
- Her yere `dynamic = 'force-dynamic'` yazmak. Eski veri gider, cache’in bütün faydası da gider.
- `revalidateTag('products')` biçimini yeni kodda kullanmak. İkinci argüman eksiktir.

## Devamı sorulabilir

- Üç kopya çalışan bir kurulumda etiket geçersiz kılmayı nasıl paylaştırırsın?
- CDN de eski HTML tutuyorsa ne yaparsın?
