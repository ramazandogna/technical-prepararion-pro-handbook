---
id: test-flaky-playwright
baslik: CI’da beş çalıştırmadan birinde kırılan Playwright testini düzelt
soru_en: This E2E test passes locally but fails about one run in five on CI. Find the causes of the flakiness and fix it.
konu: test
zorluk: zor
onem: sart
tur: hata-bul
dakika: 10
etiketler: ["playwright","e2e","flaky-tests"]
kaynaklar: ["ios:test-flaky-playwright"]
ilgili: ["test-e2e-strategy","test-async-timers","test-ci-pipeline"]
sahip: w3
---
## Soru

Not editörü 800 ms debounce ile otomatik kaydediyor, yazma bitince “Kaydedildi” gösteriyor. Test lokalde geçiyor, CI’da yaklaşık beşte bir kırılıyor. Sebepleri bul, testi düzelt.

```ts
import { test, expect } from '@playwright/test'

test('notu kaydeder', async ({ page }) => {
  await page.goto('/q/js-closure-counter')
  await page.locator('textarea.note-input').fill('closure değişkeni yakalar')
  await page.waitForTimeout(500)
  expect(await page.locator('.save-status').isVisible()).toBe(true)
  expect(await page.locator('.save-status').textContent()).toBe('Kaydedildi')
})
```

## İpuçları

1. 500 ms bekleniyor, debounce 800 ms. Peki test nasıl bazen geçiyor?
2. `isVisible()` ve `textContent()` tekrar dener mi, bir kez mi okur?
3. Playwright’ta koşul sağlanana kadar tekrar deneyen assertion’lar var. “Durum Kaydedildi olsun” için hangisi uygun?
4. Beklemeyi sil, rolle bul, `await expect(locator).toHaveText(...)` yaz, sonra sayfayı yenileyip kaydı denetle.

## Kısa cevap

Sabit 500 ms bekleme, 800 ms debounce ve yazma süresiyle yarışıyor; `isVisible` ile `textContent` da sayfayı yalnızca bir kez okuyor. ==Süreyi değil koşulu beklemek gerekir: `await expect(locator).toHaveText('Kaydedildi')`.== Sonra sayfayı yenileyip notun gerçekten kaldığını denetlerim.

## Cevap

### Sebepler

1. **Sabit bekleme:** 500 ms, debounce’tan bile kısa. Testin geçebilmesi zamanlamaya ve ekranda daha önceden kalmış bir duruma bağlı. Sabit bekleme ya kısa (kararsız) ya uzundur (yavaş).
2. **Tek seferlik okuma:** `expect(await ...)` düz bir değeri denetler. O an “Kaydediliyor” yazıyorsa test düşer.
3. **Kırılgan selector:** `.save-status` bir stil adıdır. Tasarım değişince kullanıcı fark etmeden test kırılır. Kararsızlığın değil bakım yükünün sebebidir.

### Düzeltilmiş test

```ts
import { test, expect } from '@playwright/test'

test('notu kaydeder', async ({ page }) => {
  await page.goto('/q/js-closure-counter')

  const note = page.getByRole('textbox', { name: 'Not' })
  await note.fill('closure değişkeni yakalar')

  // koşul sağlanana kadar tekrar dener
  await expect(page.getByRole('status')).toHaveText('Kaydedildi')

  // etiketi değil, kaydın kendisini kanıtla
  await page.reload()
  await expect(note).toHaveValue('closure değişkeni yakalar')
})
```

`toHaveText`, `toBeVisible` ve `toHaveValue` web-first assertion’dır: geçene ya da süre dolana kadar yeniden dener. `fill` ve `click` da elementin hazır olmasını kendisi bekler. ==`await`, `expect`’in içinde değil önünde olmalı.==

Yenilemeden sonra locator çalışmaya devam eder, çünkü elementi değil nasıl bulunacağını tutar.

Ekran ilk açılışta da “Kaydedildi” gösteriyorsa bu assertion hemen geçer ve `reload` bekleyen kaydı kesebilir. O durumda kayıt isteğini bekle:

```ts
const saved = page.waitForResponse((r) => r.url().includes('/notes') && r.request().method() === 'PUT' && r.ok())
await note.fill('closure değişkeni yakalar')
await saved
```

### Öbür kararsızlık kaynakları

- Testlerin aynı hesabı ya da kaydı paylaşması, sıraya bağımlılık.
- Gerçek üçüncü taraf çağrıları. `page.route` ile taklit et.
- Animasyon, saat ve rastgelelik.
- Hydration bitmeden tıklamak.

### Sebebi nasıl bulursun?

```bash
npx playwright test notes.spec.ts --repeat-each=30 --workers=4
npx playwright show-trace test-results/.../trace.zip
```

Config’te `trace: 'on-first-retry'` kullan. Trace, kırıldığı andaki DOM’u, ağı ve konsolu gösterir. Retry teşhis aracıdır, çözüm değildir.

## Aklında kalsın

- Süre bekleme, koşul bekle.
- `await expect(locator)` tekrar dener, `expect(await ...)` denemez.
- Etiketi değil kalıcı sonucu kanıtla.
- `--repeat-each` ile yeniden üret, trace ile oku.

## Tuzaklar

- Beklemeyi 2000 ms yapıp “düzeldi” demek.
- CI’da retry açıp kararsızlığı gizlemek.

## Devamı sorulabilir

- Arayüzden geçmeden test verisi nasıl hazırlanır?
- Kararsız testi kaybetmeden nasıl karantinaya alırsın?
