---
id: ts-interface-vs-type
baslik: interface ile type arasında nasıl seçim yaparsın?
soru_en: When do you use interface and when type? Is there any real difference?
konu: typescript
zorluk: kolay
onem: sart
tur: karsilastirma
dakika: 5
etiketler: ["interface","type-alias","declaration-merging"]
kaynaklar: ["ios:ts-interface-vs-type","sbe:fe-ts-interface-type"]
ilgili: ["ts-inference-structural-typing","ts-conditional-mapped-types"]
sahip: w2
---
## Soru

İkisi de nesne şekli tanımlayabiliyor. Gerçek farkları neler? Hangisini ne zaman seçersin?

## İpuçları

1. Düz bir nesne şeklini ikisiyle de yazabilir misin?
2. Aynı isimle iki kez `interface Window` yazarsan ne olur? İki kez `type Window` yazarsan?
3. `'idle' | 'loading'` ya da `{ [K in keyof T]: ... }` ifadesini `interface` ile yazmayı dene.

## Kısa cevap

Nesne şekli için çoğunlukla birbirinin yerine geçerler. ==`interface` aynı isimle tekrar yazılınca birleşir, `type` ise union, tuple, mapped ve conditional tipleri ifade edebilir.== Ekipte tek kural seçip ona uymak, seçimin kendisinden daha önemlidir.

## Cevap

### Yalnızca interface

**Declaration merging:** aynı isimli tanımlar birleşir. Kütüphane tiplerini genişletmenin yolu budur:

```ts
declare global {
  interface Window {
    analytics?: { track(event: string): void }
  }
}
window.analytics?.track('open')
```

Vue’da `ComponentCustomProperties`, Vue Router’da `RouteMeta` aynı yolla genişletilir.

`extends` çakışan alanı tanım yerinde hata olarak gösterir. `&` ile birleştirirsen çakışan alan sessizce `never` olabilir:

```ts
type A = { id: string }
type B = { id: number }
type Both = A & B // Both['id'] tipi never, hata burada görünmez
// interface C extends A { id: number }  hata: tam burada söylenir
```

### Yalnızca type

```ts
type Status = 'idle' | 'loading' | 'success' | 'error' // union
type Pair = [string, number] // tuple
type Nullable<T> = { [K in keyof T]: T[K] | null } // mapped
type Id<T> = T extends { id: infer U } ? U : never // conditional
```

### İkisi birlikte

```ts
interface ButtonProps { label: string; onClick(): void }
interface IconButtonProps extends ButtonProps { icon: string }
type Props = ButtonProps & { variant?: 'primary' | 'ghost' }

class LinkButton implements ButtonProps { // type da implement edilebilir
  label = 'Aç'
  onClick() {}
}
```

### Küçük ama gerçek bir fark

`interface` değeri `Record<string, unknown>` tipine atanamaz, aynı şekildeki `type` atanabilir. Nedeni, `interface`’e sonradan alan eklenebilmesidir.

### Seçim kuralı

==Dışarıya açılan ve genişletilebilen sözleşmede `interface`, union ve hesaplanan tipte `type`.== "Birleşme gerekmedikçe hep `type`" diyen ekipler de var. İkisi de olur, yeter ki tutarlı olsun.

## Aklında kalsın

- Nesne şeklinde çoğunlukla aynı.
- Birleşme: `interface`.
- Union, tuple, mapped, conditional: `type`.
- Tutarlılık seçimden önemli.

## Tuzaklar

- "Class yalnızca `interface` implement eder" demek. Union olmayan bir `type` da olur.
- Uygulama içinde aynı isimli iki `interface`’in yanlışlıkla birleşmesi.

## Devamı sorulabilir

- Bir npm paketinin eksik tipini projende nasıl tamamlarsın?
- Abstract class yerine ne zaman `interface` seçersin?
