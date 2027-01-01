---
id: next-route-handlers-vs-actions
baslik: Route handler mı, Server Action mı: üç senaryoda seç
soru_en: For a profile form, a Stripe webhook and a JSON API for a mobile app: route handler or Server Action, and why?
konu: nextjs
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 5
etiketler: ["nextjs","route-handler","server-actions","webhook"]
kaynaklar: ["ios:next-route-handlers-vs-actions","sbe:fe-next-server-actions"]
ilgili: ["next-server-actions","next-auth-data-access-layer","fe-next-data-fetching"]
sahip: w1
---
## Soru

Üç ihtiyacın var. Her biri için route handler mı, Server Action mı seçersin?

1. Kullanıcının profilini güncelleyen form
2. Stripe webhook’unu karşılayan endpoint
3. Mobil uygulamanın kullandığı JSON API

## İpuçları

1. Her birini kim çağırıyor: kendi React arayüzün mü, başka bir sistem mi?
2. Stripe imzayı gönderdiği **ham** gövdeye göre hesaplar ve hata kodunda yeniden dener.
3. Server Action kimliği build’ler arasında değişebilir. Mobil uygulama ona güvenebilir mi?

## Kısa cevap

==Kendi arayüzünün başlattığı yazma işi Server Action, dışarıdan çağrılan endpoint route handler’dır.== Profil formu action olur. Webhook ve mobil API sabit URL, status kodu ve HTTP sözleşmesi istediği için route handler olur.

## Cevap

### Kararlar

| İhtiyaç | Seçim | Neden |
|---|---|---|
| Profil formu | Server Action | JS’siz çalışabilir, sayfayı aynı yanıtta tazeler |
| Stripe webhook | Route handler | Ham gövde, sabit URL, status kontrolü |
| Mobil API | Route handler ya da ayrı backend | Sürümleme, REST sözleşmesi, CORS |

### Webhook örneği

```ts
// app/api/webhooks/stripe/route.ts
import { stripe } from '@/lib/stripe'

export async function POST(req: Request) {
  const body = await req.text()
  const signature = req.headers.get('stripe-signature')
  if (!signature) return new Response('İmza yok', { status: 400 })

  let event
  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return new Response('Geçersiz imza', { status: 400 })
  }

  await saveEventOnce(event.id, event)
  return new Response(null, { status: 200 })
}
```

`req.json()` kullanıp yeniden string’e çevirirsen imza tutmaz. Stripe aynı olayı birden çok kez gönderebilir, `event.id` değerini benzersiz kaydet ve tekrarını atla.

### Güvenlik ikisinde de aynı

Server Action da herkese açık bir POST’tur. ==Kimlik, yetki ve girdi doğrulaması hem action’ın hem handler’ın içinde yapılır.== Next.js action’larda Origin kontrolü yapar. Cookie ile çalışan route handler’da CSRF’i sen düşünürsün.

### Kendi API’ni kendin çağırma

Server Component içinde `fetch('/api/products')` yazma. Gereksiz bir ağ turu eklenir, göreli adres de sunucuda çalışmaz. İkisi de aynı fonksiyonu çağırsın:

```ts
// lib/products.ts -> hem sayfa hem route handler kullanır
export async function listProducts() {
  return db.product.findMany({ take: 50 })
}
```

### Okuma işleri

Server Action’ları veri çekmek için kullanma. İstemci onları sırayla gönderir. Okuma için Server Component, istemci tarafında canlı veri gerekiyorsa route handler ve TanStack Query uygundur.

## Aklında kalsın

- Çağıran kim? Karar buradan çıkar.
- Webhook ham gövde, imza ve tekrar kontrolü ister.
- Action kimliği bir API sözleşmesi değildir.

## Tuzaklar

- Server Component’ten kendi `/api` adresini çağırmak.
- Webhook işleyicisinde uzun iş yapmak. Kaydet, 200 dön, işi kuyruğa bırak.

## Devamı sorulabilir

- Mobil API büyürse ne zaman ayrı bir NestJS ya da Spring servisine taşırsın?
