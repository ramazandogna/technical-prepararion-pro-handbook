---
id: test-vi-mock-hoisting
baslik: vi.mock içindeki değişken neden “initialize edilmeden” okunuyor?
soru_en: What happens when this Vitest file runs, and how do you fix it?
konu: test
zorluk: zor
onem: iyi
tur: cikti
dakika: 5
etiketler: ["vitest","jest","mocks","hoisting","esm"]
kaynaklar: ["ios:test-vi-mock-hoisting"]
ilgili: ["test-doubles","js-closures-scope-hoisting","js-modules-esm-cjs"]
sahip: w3
---
## Soru

Bu test dosyası çalışınca ne olur? Sebebini açıkla, düzelt.

```ts
import { expect, it, vi } from 'vitest'
import { greet } from './greet' // greet(), './api' içindeki getUser()'ı çağırır

const fakeUser = { name: 'Aiko' }

vi.mock('./api', () => ({
  getUser: fakeUser ? vi.fn(() => fakeUser) : vi.fn(),
}))

it('kullanıcıyı selamlar', () => {
  expect(greet()).toBe('Merhaba, Aiko')
})
```

## İpuçları

1. `vi.mock` yazdığın satırda mı çalışır? Dönüştürücü onu nereye taşır?
2. Factory ilk kez ne zaman çağrılır? O anda `const fakeUser` satırı çalışmış mı?
3. Bildirildiği satırdan önce okunan `const` ne yapar?
4. Veriyi factory’nin içine al, `vi.hoisted` kullan ya da otomatik mock’layıp değeri testte ver.

## Kısa cevap

Test assertion’a varmadan hata verir: ==`vi.mock` dosyanın başına taşınır, factory çalıştığında `const fakeUser` henüz tanımlanmamıştır (temporal dead zone).== Veriyi factory içinde tanımlarım, `vi.hoisted` ile yukarı taşırım ya da modülü otomatik mock’layıp dönüş değerini testte veririm.

## Cevap

### Gerçek çalışma sırası

```text
1 vi.mock('./api', factory) kaydedilir       <- yukarı taşındı
2 './greet' yüklenir -> './api' yüklenir -> factory çalışır
3 factory fakeUser'ı okur -> ReferenceError  (const henüz tanımlanmadı)
4 const fakeUser = ...                        <- buraya hiç gelinmez
```

Taşıma şart, çünkü mock modül yüklenmeden önce kayıtlı olmalı. Vitest hatayı, factory içinde üst düzey değişken kullanılamayacağını söyleyen bir mesajla sarar.

### İnce ayrım: ne zaman okunuyor?

Değişken factory’nin **gövdesinde** okunursa hata çıkar. İçerideki fonksiyon onu sonradan okuyorsa çıkmaz:

```ts
vi.mock('./api', () => ({
  getUser: vi.fn(() => fakeUser), // test çalışınca okunur, o zaman tanımlı
}))
```

Bu sürüm, modüller yüklenirken kimse `getUser()` çağırmıyorsa geçer. `greet.ts` üst düzeyde çağırıyorsa yine düşer. ==Bu kadar kırılgan bir sıraya güvenme, aşağıdaki üç yoldan birini kullan.==

### Düzeltmeler

```ts
// 1. Veri factory'nin içinde
vi.mock('./api', () => ({ getUser: vi.fn(() => ({ name: 'Aiko' })) }))
```

```ts
// 2. Ortak değeri bilerek yukarı taşı
const { fakeUser } = vi.hoisted(() => ({ fakeUser: { name: 'Aiko' } }))
vi.mock('./api', () => ({ getUser: vi.fn(() => fakeUser) }))
```

```ts
// 3. Otomatik mock, davranış testte
import { getUser } from './api'
vi.mock('./api')

it('kullanıcıyı selamlar', () => {
  vi.mocked(getUser).mockReturnValue({ name: 'Aiko' })
  expect(greet()).toBe('Merhaba, Aiko')
})
```

Üçüncüsü çoğu zaman en okunaklı olanıdır: her test kendi verisini gösterir. Testler arasında `vi.resetAllMocks()` ile temizle.

Jest’te kural aynıdır (`jest.mock`). Jest, adı `mock` ile başlayan değişkenlere izin verir, ama tanımlanma sırası sorunu orada da sürer.

### Asıl ders

Çok modül mock’luyorsan kod bağımlılığını kendisi çekiyor demektir. `greet(getUser)` gibi parametreyle alsaydı mock’a gerek kalmazdı.

## Aklında kalsın

- `vi.mock` her zaman en üstte çalışır.
- Factory, modül ilk yüklenirken çağrılır.
- Ortak veri için `vi.hoisted`.
- Bağımlılığı parametre yapmak modül mock’unu azaltır.

## Tuzaklar

- `const`’u `var` yapmak. Hata kaybolur, değer `undefined` olur.
- `vi.mock`’u `it` içine yazıp yalnızca o teste uygulanacağını sanmak. Yine yukarı taşınır, teste özel durum için `vi.doMock` vardır.

## Devamı sorulabilir

- Modülün yalnızca bir fonksiyonunu nasıl mock’larsın?
- Ne zaman dependency injection, ne zaman modül mock’u?
