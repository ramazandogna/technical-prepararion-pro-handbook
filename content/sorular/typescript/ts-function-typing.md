---
id: ts-function-typing
baslik: Dönüş tipi argümana bağlı olan bir fonksiyonu nasıl tiplersin?
soru_en: How do you type a function whose return type depends on its argument? Compare overloads, generics and unions, and explain void callbacks.
konu: typescript
zorluk: orta
onem: ek
tur: kod
dakika: 8
etiketler: ["overload","callback","readonly","void"]
kaynaklar: ["ios:ts-function-typing","sbe:fe-ts-readonly-functions"]
ilgili: ["ts-generics-constraints-keyof","ts-conditional-mapped-types","js-this-binding"]
sahip: w2
---
## Soru

`parse('4')` `number`, `parse(['1', '2'])` `number[]` döndürsün. Overload, generic ve union seçeneklerini karşılaştır. Ayrıca `() => void` tipine neden değer döndüren bir fonksiyon verilebildiğini açıkla.

## İpuçları

1. `(input: string | string[]) => number | number[]` yazarsan çağıran taraf ne kaybeder?
2. Az sayıda sabit eşleşme varsa her birini ayrı imza olarak yazabilirsin. Çağıran hangi imzaları görür?
3. `['a'].forEach((x) => list.push(x))` neden derlenir? `push` sayı döndürüyor.
4. `void`, “hiçbir şey döndürme” mi, yoksa “sonuçla ilgilenmiyorum” mu demek?

## Kısa cevap

Sabit ve az sayıda girdi çıktı eşleşmesi varsa overload, çıktı girdinin tipini izliyorsa generic kullanırım. ==Callback’te `void` dönüş, sonucun kullanılmayacağını söyler, bu yüzden değer döndüren fonksiyon da uyar.== Çıktı girdiye bağlı değilse düz union yeterlidir.

## Cevap

### Overload

```ts
function parse(input: string): number
function parse(input: string[]): number[]
function parse(input: string | string[]): number | number[] {
  return Array.isArray(input) ? input.map(Number) : Number(input)
}

const n = parse('4') // number
const ns = parse(['1', '2']) // number[]
```

Kurallar:

- Çağıran yalnızca ilk iki imzayı görür. Gövdenin imzası dışarıdan çağrılamaz.
- Dar imzayı önce yaz, ilk uyan seçilir.
- ==Gövde overload’lara karşı tek tek denetlenmez.== Dizi için yanlışlıkla sayı döndürsen derleyici fark etmez.
- Elinde `string | string[]` tipinde bir değer varsa bu iki imzadan hiçbiri uymaz. Gerekirse üçüncü bir union imzası ekle.

### Generic ile

```ts
type Parsed<T> = T extends string ? number : number[]

function parse2<T extends string | string[]>(input: T): Parsed<T> {
  return (Array.isArray(input) ? input.map(Number) : Number(input)) as Parsed<T>
}
```

Union’ı da destekler ama gövdede `as` gerekir.

### Callback tipleri

```ts
type Handler = (event: { id: string }) => void

const seen: string[] = []
const handler: Handler = (e) => seen.push(e.id) // push number döndürür, yine de uyar
const ignoreEvent: Handler = () => {} // az parametre de uyar
```

Doğrudan yazılan bildirimde kural farklıdır: `function f(): void { return 1 }` hata verir.

Interface içinde `onChange: (v: string) => void` yazımı, `onChange(v: string): void` yazımından daha sıkı denetlenir. `strictFunctionTypes` yalnızca ilkine uygulanır.

### readonly ve isteğe bağlı alan

```ts
type Props = { readonly items: readonly string[]; title?: string }

function first({ items, title = 'Liste' }: Props): string {
  // items.push('x')  hata: readonly dizide push yok
  return `${title}: ${items[0] ?? 'boş'}`
}
```

- `readonly` yalnızca derleme anında korur ve tek seviyedir.
- Parametreyi `readonly T[]` yaparsan fonksiyon hem normal hem salt okunur dizi kabul eder ve “değiştirmem” sözü verir.
- `title?: string` tipi `string | undefined` olur. “Alan yok” ile "alan `undefined`" farkı gerekiyorsa `exactOptionalPropertyTypes` aç.

`this` de parametre gibi tiplenir: `function onClick(this: HTMLButtonElement, e: MouseEvent) {}`. Derlemede silinir.

## Aklında kalsın

- Sabit eşleşme: overload. İzleyen tip: generic. Bağımsız: union.
- Overload gövdesi tam denetlenmez.
- `void` callback’te “sonucu kullanmam” demektir.
- Değiştirmeyeceğin diziyi `readonly` al.

## Tuzaklar

- `forEach` beklenen yere `async` callback vermek. `void` buna da izin verir ve promise kaybolur.
- Geniş overload’ı ilk sıraya yazmak. Dar olan hiç seçilmez.

## Devamı sorulabilir

- `strictFunctionTypes` neyi neden yasaklar?
- React’te `children` alan bir fonksiyon prop’unu nasıl tiplersin?
