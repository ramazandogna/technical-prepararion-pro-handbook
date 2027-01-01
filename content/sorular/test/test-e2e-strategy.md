---
id: test-e2e-strategy
baslik: Büyüdükçe yavaşlamayan bir E2E test yapısını nasıl kurarsın?
soru_en: You are asked to set up E2E tests for an app with login, a dashboard and a few core workflows. How do you keep the suite fast and reliable as it grows? Would you pick Playwright or Cypress?
konu: test
zorluk: orta
onem: iyi
tur: tasarim
dakika: 7
etiketler: ["playwright","cypress","e2e","ci-cd"]
kaynaklar: ["ios:test-e2e-strategy","sbe:fe-test-e2e"]
ilgili: ["test-flaky-playwright","test-pyramid-vs-trophy","test-ci-pipeline"]
sahip: w3
---
## Soru

Giriş, panel ve birkaç ana iş akışı olan bir uygulamaya E2E testi kuracaksın. Suite büyüdükçe hızlı ve güvenilir kalsın. Nasıl kurarsın? Playwright ile Cypress arasında nasıl seçersin?

## İpuçları

1. Neyi E2E ile, neyi daha alt seviyede test edersin?
2. Her test giriş formundan geçerse 100 testte ne olur?
3. Paralel çalışan iki test aynı kullanıcıyı kullanırsa?
4. Kritik akışlar, API ile hazırlanan benzersiz veri, saklanan oturum, rol locator’ı, taklit edilen üçüncü taraf, trace ve shard.

## Kısa cevap

Yalnızca bozulursa en çok zarar verecek akışları E2E’ye alırım. ==Her test tek başına ve herhangi bir sırada çalışmalı: kendi verisini API ile oluşturur, girişi hazır oturumdan alır.== Yeni projede Playwright seçerim: üç tarayıcı motoru, paralellik ve trace hazır gelir.

## Cevap

### Kapsam

Giriş, ana iş, ödeme. Form doğrulamasının on çeşidi bileşen testine gider.

### Girişi bir kez yap

```ts
// tests/auth.setup.ts
import { test as setup, expect } from '@playwright/test'

setup('giriş', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('E-posta').fill(process.env.E2E_USER!)
  await page.getByLabel('Parola').fill(process.env.E2E_PASSWORD!)
  await page.getByRole('button', { name: 'Giriş yap' }).click()
  await expect(page.getByRole('heading', { name: 'Panel' })).toBeVisible()
  await page.context().storageState({ path: 'playwright/.auth/user.json' })
})
```

```ts
// playwright.config.ts
export default defineConfig({
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  use: { baseURL: process.env.BASE_URL, trace: 'on-first-retry' },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: 'playwright/.auth/user.json' },
      dependencies: ['setup'],
    },
  ],
})
```

Oturum dosyasını `.gitignore`’a ekle, içinde gerçek cookie vardır.

### Veriyi API ile hazırla

```ts
test('siparişi iptal eder', async ({ page, request }) => {
  const res = await request.post('/api/test/orders', { data: { customer: `e2e-${crypto.randomUUID()}` } })
  const { id } = await res.json()

  await page.goto(`/orders/${id}`)
  await page.getByRole('button', { name: 'Siparişi iptal et' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Evet, iptal et' }).click()

  await expect(page.getByRole('status')).toHaveText('Sipariş iptal edildi')
})
```

Veri hazırlayan `/api/test` gibi endpoint’ler production’da **kapalı** olmalı.

### Kurallar

- Rol ve etiketle bul, CSS class’ıyla değil.
- Sabit bekleme yok, `await expect(locator)` var.
- Üçüncü tarafı `page.route` ile taklit et ya da sandbox’a yönlendir.
- Production’a yakın build’e karşı çalıştır, dev sunucusuna değil.
- Page object’i yalnızca gerçek tekrar varsa yaz, ince tut.
- Yavaşlayınca shard’lara böl.

==Sağlık testi: bir test düşünce, rapora bakan biri bir dakikada hangi kullanıcı davranışının bozulduğunu söyleyebilmeli.==

### Playwright mı, Cypress mi?

| | Playwright | Cypress |
|---|---|---|
| Çalışma yeri | Tarayıcıyı dışarıdan yönetir | Tarayıcının içinde |
| Çok sekme | Doğal | Kalıcı kısıt, eklentiyle |
| Çok origin | Doğal | `cy.origin` ile |
| Motor | Chromium, Firefox, WebKit | Chromium ailesi, Firefox, deneysel WebKit |
| Güçlü yanı | Paralellik, trace viewer | Etkileşimli çalıştırıcı, adımlar arası gezinme |

Ekip Cypress’i iyi biliyorsa ve çok sekme gerekmiyorsa taşınmak için acele etme.

## Aklında kalsın

- Az ve kritik akış.
- Bağımsız test, benzersiz veri.
- Giriş bir kez, oturum tekrar kullanılır.
- Retry teşhis içindir, trace sebebi gösterir.

## Tuzaklar

- B testinin A’nın oluşturduğu kayda güvenmesi.
- Ortak hesapta ayar değiştiren testleri paralel çalıştırmak.

## Devamı sorulabilir

- E-posta doğrulama akışını uçtan uca nasıl test edersin?
- Hangi testler her PR’da, hangileri gece çalışır?
