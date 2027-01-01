---
id: test-msw-network-mocking
baslik: axios’tan fetch’e geçince 40 test kırıldı: ağı MSW ile nasıl taklit edersin?
soru_en: Tests mock the API client module and broke when the team moved from axios to fetch. Rewrite the setup with MSW, and explain how you keep mocks in sync with the real API.
konu: test
zorluk: orta
onem: iyi
tur: kod
dakika: 12
etiketler: ["msw","vitest","testing-library","api-contract"]
kaynaklar: ["ios:test-msw-network-mocking","sbe:fe-test-mocking-msw"]
ilgili: ["test-testing-library","test-doubles","fe-integ-api-layer","test-levels-mc"]
sahip: w3
---
## Soru

Kayıt formu `/api/signup`’a POST atıyor. Testler `vi.mock('../api/client')` kullanıyor; ekip axios’tan fetch’e geçince hiçbir davranış değişmediği halde 40 test kırıldı. Kurulumu Mock Service Worker (MSW) ile yaz, başarılı yolu ve “e-posta kayıtlı” (409) yolunu test et. Mock’ların gerçek API’den kopmasını nasıl önlersin?

## İpuçları

1. Kırılan testler formun ne yaptığını mı, isteğin nasıl atıldığını mı sınıyordu?
2. Sınırı ağa koyarsan istemci değişince ne olur?
3. Unutulan bir isteğe ne olmalı: sessizce geçmeli mi, test mi düşmeli?
4. `setupServer`, üç yaşam döngüsü kancası, hata için teste özel `server.use`.

## Kısa cevap

Mock’u kendi modülümden ağ sınırına taşırım. ==Formun sözleşmesi HTTP’dir; hangi istemcinin kullanıldığı testi ilgilendirmez.== Varsayılan başarılı handler’lar ortak dosyada durur, hata durumunu test kendisi ezer, tanımsız istek testi düşürür.

## Cevap

### Kurulum

```ts
// test/server.ts
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

export const server = setupServer(
  http.post('*/api/signup', async ({ request }) => {
    const { email } = (await request.json()) as { email: string }
    return HttpResponse.json({ id: 'u1', email }, { status: 201 })
  }),
)
```

```ts
// test/setup.ts  (vitest setupFiles)
import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './server'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' })) // unutulan mock testi düşürür
afterEach(() => server.resetHandlers())                          // teste özel ezmeleri sil
afterAll(() => server.close())
```

`*/api/signup` kalıbı, base URL ne olursa olsun eşleşir.

### Testler

```tsx
async function submit(email: string) {
  const user = userEvent.setup()
  render(<SignupForm />)
  await user.type(screen.getByLabelText('E-posta'), email)
  await user.type(screen.getByLabelText('Parola'), 'uzun bir parola cümlesi')
  await user.click(screen.getByRole('button', { name: 'Hesap oluştur' }))
}

it('başarıda karşılama gösterir', async () => {
  await submit('aya@example.com')
  expect(await screen.findByText('Hoş geldin, aya@example.com')).toBeInTheDocument()
})

it('409 gelince e-posta hatasını gösterir', async () => {
  server.use(
    http.post('*/api/signup', () => HttpResponse.json({ code: 'EMAIL_TAKEN' }, { status: 409 })),
  )
  await submit('dolu@example.com')
  expect(await screen.findByRole('alert')).toHaveTextContent('Bu e-posta zaten kullanılıyor')
})
```

Vue’da yalnızca `render(SignupForm)` değişir. MSW Node’da istek katmanını, tarayıcıda Service Worker’ı kullanır; aynı handler’lar Storybook’ta ve backend hazır olmadan geliştirmede de çalışır.

### Öbür durumlar

- `HttpResponse.error()`: ağ hatası.
- `delay('infinite')`: loading ekranını dondurup denetlemek.
- TanStack Query ile her teste yeni `QueryClient` ve `retry: false` ver. Yoksa cache testler arasında sızar, hata testleri tekrar denemeleri bekler.

```tsx
export function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}
```

### Mock gerçek API’den koparsa

==Yeşil testler, artık var olmayan bir API’yi doğruluyor olabilir.==

1. Handler cevabını OpenAPI’den üretilen tiplerle yaz. Alan değişince derleme kırılır.
2. Backend’in integration testi o 409 gövdesini gerçekten döndüğünü kanıtlasın.
3. Ayrı ekiplerde contract testi (Pact) ekle.

## Aklında kalsın

- Sınır = ağ, kendi modülün değil.
- `onUnhandledRequest: 'error'`.
- Başarı ortak, hata teste özel.
- Tip üretimi ve backend testi kopmayı yakalar.

## Tuzaklar

- `resetHandlers`’ı unutmak. 409 sonraki teste sızar.
- Her testte elle `Response` nesnesi kurup global `fetch`’i ezmek.

## Devamı sorulabilir

- 5 saniyede bir yenileyen bileşeni nasıl test edersin?
- Playwright’ta MSW mi, `page.route` mu kullanırsın?
