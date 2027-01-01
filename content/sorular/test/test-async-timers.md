---
id: test-async-timers
baslik: Debounce ve gecikmeli async kodu beklemeden nasıl test edersin?
soru_en: Write tests that prove this debounce calls the function once, with the latest arguments, only after the quiet period. Then test an async retry and a custom hook.
konu: test
zorluk: orta
onem: sart
tur: kod
dakika: 15
etiketler: ["vitest","fake-timers","debounce","react","hooks"]
kaynaklar: ["ios:test-async-timers","sbe:fe-test-hooks-async"]
ilgili: ["cs-warm-debounce","test-testing-library","test-flaky-playwright"]
sahip: w3
---
## Soru

Notları otomatik kaydeden bu debounce için test yaz: fonksiyon **bir kez**, **son argümanlarla** ve **yalnızca sessizlik süresi dolunca** çağrılmalı. Sonra “hata alınca 1 saniye bekleyip yeniden dene” kodunu ve debounce kullanan bir React hook’unu nasıl test edeceğini göster.

```ts
export function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined
  return (...args: A) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), ms)
  }
}
```

## İpuçları

1. Gerçekten beklemek testi yavaş ve kararsız yapar. Saati testin kendisi yönetebilir mi?
2. “Yalnızca süre dolunca” iddiasını kanıtlamak için hangi iki anda bakmalısın?
3. Promise içinde timer bekleyen kodda senkron ilerletme yetmez. Hangi yardımcı promise callback’lerini de çalıştırır?
4. `useFakeTimers`, 799 ms ilerlet, çağrılmadı; 1 ms daha, bir kez ve son değerle çağrıldı.

## Kısa cevap

Fake timer ile saati test yönetir, hiç beklenmez. ==Sınırın iki yanına bakarım: 799 ms’de çağrılmamış, 800 ms’de bir kez ve son argümanla çağrılmış olmalı.== Promise ile timer karışıksa `advanceTimersByTimeAsync` kullanırım.

## Cevap

### Debounce testleri

```ts
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { debounce } from './debounce'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

it('sessizlik dolunca son değerle bir kez çağırır', () => {
  const save = vi.fn()
  const debounced = debounce(save, 800)

  debounced('a'); debounced('ab'); debounced('abc')

  vi.advanceTimersByTime(799)
  expect(save).not.toHaveBeenCalled()

  vi.advanceTimersByTime(1)
  expect(save).toHaveBeenCalledExactlyOnceWith('abc')
})

it('her çağrı süreyi baştan başlatır', () => {
  const save = vi.fn()
  const debounced = debounce(save, 800)

  debounced('a')
  vi.advanceTimersByTime(500)
  debounced('b')
  vi.advanceTimersByTime(500)          // toplam 1000 ms, ama son çağrıdan beri 500
  expect(save).not.toHaveBeenCalled()

  vi.advanceTimersByTime(300)
  expect(save).toHaveBeenCalledExactlyOnceWith('b')
})
```

İkinci test önemli: `clearTimeout` satırını silersen birinci test çağrı sayısından, ikinci test erken çağrıdan kırılır.

### Promise ve timer birlikte

```ts
it('hatadan sonra bir kez yeniden dener', async () => {
  const fetchJob = vi.fn()
    .mockRejectedValueOnce(new Error('timeout'))
    .mockResolvedValueOnce('ok')

  const result = runWithRetry(fetchJob, { delayMs: 1000 })
  await vi.advanceTimersByTimeAsync(1000)

  await expect(result).resolves.toBe('ok')
  expect(fetchJob).toHaveBeenCalledTimes(2)
})
```

Senkron `advanceTimersByTime` çağrıldığında ilk promise henüz reddedilmemiş, yani 1 saniyelik timer daha kurulmamıştır. ==Async sürüm timer adımları arasında bekleyen promise callback’lerini de çalıştırır.==

### Hook testi

```tsx
import { act, renderHook } from '@testing-library/react'

it('değeri gecikmeli günceller', () => {
  const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 300), {
    initialProps: { v: 'a' },
  })
  rerender({ v: 'ab' })
  expect(result.current).toBe('a')

  act(() => { vi.advanceTimersByTime(300) })
  expect(result.current).toBe('ab')
})
```

State değiştiren ilerletmeyi `act` içine al. `act` uyarısı görüyorsan test bitmeden bir güncelleme kalmıştır: uyarıyı susturma, beklemeyi ekle.

`renderHook` genel amaçlı hook’lar içindir. Tek bir bileşenin hook’unu o bileşen üzerinden test etmek çoğu zaman daha değerlidir. `user-event` ile birlikte saati bağla:

```ts
const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
```

### Async test kuralları

- Promise assertion’ını `await` et. Unutursan test, kontrol çalışmadan geçebilir.
- Gerçek timer’ı `afterEach` içinde geri yükle.

## Aklında kalsın

- Saati test yönetsin.
- Sınırın hemen öncesi ve tam kendisi.
- Promise + timer = async ilerletme.
- Hook’ta ilerletmeyi `act` sarar.

## Tuzaklar

- `await new Promise(r => setTimeout(r, 900))` ile beklemek.
- Fake timer’ı açık bırakıp sonraki testi kilitlemek.

## Devamı sorulabilir

- Aynı otomatik kayıt bir Vue bileşeninde nasıl test edilir?
- Bileşen kapanınca bekleyen kayıt ne olmalı, bunu nasıl test edersin?
