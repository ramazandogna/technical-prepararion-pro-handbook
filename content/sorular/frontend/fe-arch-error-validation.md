---
id: fe-arch-error-validation
baslik: Frontend’de hatayı hangi katmanda yakalar, veriyi nerede doğrularsın?
soru_en: How do you structure error handling and data validation in a frontend application?
konu: frontend
zorluk: orta
onem: iyi
tur: tasarim
dakika: 6
etiketler: ["error-handling","validation","zod","observability"]
kaynaklar: ["sbe:fe-arch-error-validation"]
ilgili: ["fe-integ-api-layer","react-error-boundaries-suspense","ts-runtime-vs-compile-time","fe-integ-rest-contract"]
sahip: w3
---
## Soru

API beklenmedik bir alan döndürünce ekran bembeyaz oluyor, kullanıcı mesaj görmüyor, sizin de haberiniz olmuyor. Hata yönetimini ve doğrulamayı katman katman nasıl kurarsın?

## İpuçları

1. Render hatası, istek hatası ve beklenmeyen hata aynı yerde mi yakalanır?
2. `as User` yazınca TypeScript gelen JSON’u denetler mi?
3. Kullanıcıya gösterilen mesajla sana giden kayıt aynı olmalı mı?

## Kısa cevap

Render hatasını Error Boundary, istek hatasını merkezi HTTP katmanı, kalanını global dinleyici yakalar; hepsi izleme aracına gider. ==Dışarıdan gelen veri `unknown`’dur, şemadan geçirilmeden kullanılmaz.== Son söz her zaman sunucudadır.

## Cevap

### Katmanlar

| Hata | Nerede yakalanır? | Kullanıcı ne görür? |
|---|---|---|
| Alan hatası (400, 422) | Form | Alanın yanında mesaj |
| Oturum yok (401) | HTTP katmanı | Yenileme ya da giriş |
| Ağ, 5xx | Query / bileşen | “Yüklenemedi, tekrar dene” |
| Render hatası | Error Boundary | O bölümün yedeği, sayfa ayakta |
| Kalan her şey | `error`, `unhandledrejection` | Genel mesaj |

Error Boundary event handler’daki ve `setTimeout` içindeki hatayı **yakalamaz**. Onları kendin ele alırsın.

### Hatayı tek biçime çevir

RFC 9457 (Problem Details, 7807’nin yerine geçti) sunucu hatası için ortak biçim tanımlar.

```ts
import { z } from 'zod'

const Problem = z.object({
  title: z.string(),
  detail: z.string().optional(),
  errors: z.record(z.string(), z.string()).optional(), // bizim eklentimiz: alan -> mesaj
})

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function toApiError(res: Response): Promise<ApiError> {
  const parsed = Problem.safeParse(await res.json().catch(() => null))
  return parsed.success
    ? new ApiError(res.status, parsed.data.title, parsed.data.errors)
    : new ApiError(res.status, 'Beklenmeyen sunucu cevabı') // HTML hata sayfası olabilir
}
```

### Veriyi sınırda parse et

```ts
const User = z.object({
  id: z.string(),
  email: z.email(),
  role: z.enum(['admin', 'user']),
})
type User = z.infer<typeof User>

export async function getUser(id: string): Promise<User> {
  const res = await fetch(`/api/users/${encodeURIComponent(id)}`)
  if (!res.ok) throw await toApiError(res)
  return User.parse(await res.json())
}
```

==Sözleşme bozulursa hata sınırda ve adıyla çıkar; üç bileşen sonra “undefined okunamadı” olarak değil.== Zod varsayılanda fazladan alanları atar, hata vermez, böylece API’ye alan eklenmesi uygulamayı kırmaz.

Her cevabı şemadan geçirmek şart değil. Aynı repodan tip üreten API’de kritik olanlar (ödeme, yetki, üçüncü taraf) yeter.

### İzleme

- Kullanıcıya anlaşılır cümle, kayda teknik ayrıntı.
- Sentry gibi araca sürüm, route ve istek kimliği ekle. Source map’i araca yükle, herkese açık sunma.
- Beklenen hataları (404, doğrulama) alarm yapma, gürültü gerçek hatayı gizler.
- Kayda parola, token ya da kişisel veri yazma.

Spring bilen biri için benzetme: form şeması Bean Validation’a, merkezi hata katmanı `@ControllerAdvice`’a karşılık gelir.

## Aklında kalsın

- Her hata türünün bir sahibi var.
- Dış veri `unknown`, sınırda parse.
- Kullanıcıya cümle, kayda ayrıntı.
- İstemci doğrulaması kolaylık, sunucu doğrulaması güvenliktir.

## Tuzaklar

- `catch {}` ile hatayı yutmak.
- Uygulamayı tek bir Error Boundary ile sarmak. Küçük hata bütün sayfayı götürür.

## Devamı sorulabilir

- Hangi hatada otomatik tekrar denersin?
- Aynı şemayı sunucuyla nasıl paylaşırsın?
