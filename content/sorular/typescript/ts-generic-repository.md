---
id: ts-generic-repository
baslik: id gönderilmesini derleyicinin engellediği generic bir repository nasıl yazılır?
soru_en: Design a generic typed repository where the compiler prevents callers from passing id or createdAt to create.
konu: typescript
zorluk: zor
onem: iyi
tur: tasarim
dakika: 12
etiketler: ["generics","repository","utility-types"]
kaynaklar: ["repo:software-engineering-roadmap/gates/01-typescript.md"]
ilgili: ["ts-generics-constraints-keyof","ts-utility-types","ts-branded-types"]
sahip: w2
---
## Soru

`User` ve `Product` için birbirinin kopyası iki veri katmanı var. Tek bir generic `Repository<T>` tasarla. `create` çağrısına `id` ve `createdAt` verilemesin, `update` bunları değiştiremesin. Sonra bellek içi bir uygulamasını yaz.

## İpuçları

1. Bütün entity’lerde ortak olan alanlar hangileri? Bu, generic’in kısıtı olur.
2. `create` girdisi entity’nin kendisi değil, sunucunun ürettiği alanlar çıkmış hâlidir.
3. `update` girdisi aynı kalan alanların isteğe bağlı hâlidir.
4. Uygulama içinde `{ ...data, id, createdAt }` sonucunu `T` yapmak için `as` gerekir. TypeScript bunu neden kendisi çıkaramaz?

## Kısa cevap

`T extends { id: string; createdAt: Date }` ile sınırlar, `create` girdisini `Omit` ile, `update` girdisini `Partial` ile türetirim. ==Böylece “id’yi sunucu üretir” iş kuralı imzanın parçası olur.== Ortak olmayan sorguları generic arayüze doldurmam.

## Cevap

### Sözleşme

```ts
type Entity = { readonly id: string; readonly createdAt: Date }
type NewEntity<T extends Entity> = Omit<T, keyof Entity>

interface Repository<T extends Entity> {
  findById(id: T['id']): Promise<T | null>
  findMany(filter?: Partial<T>): Promise<T[]>
  create(data: NewEntity<T>): Promise<T>
  update(id: T['id'], patch: Partial<NewEntity<T>>): Promise<T | null>
}
```

`findById` bulunamayan kaydı `null` ile söyler. Çağıran bu durumu ele almadan alanlara erişemez.

### Bellek içi uygulama

```ts
class MemoryRepository<T extends Entity> implements Repository<T> {
  private rows = new Map<string, T>()

  async findById(id: T['id']): Promise<T | null> {
    return this.rows.get(id) ?? null
  }

  async findMany(filter: Partial<T> = {}): Promise<T[]> {
    const keys = Object.keys(filter) as (keyof T)[]
    return [...this.rows.values()].filter((row) => keys.every((k) => row[k] === filter[k]))
  }

  async create(data: NewEntity<T>): Promise<T> {
    const row = { ...data, id: crypto.randomUUID(), createdAt: new Date() } as unknown as T
    this.rows.set(row.id, row)
    return row
  }

  async update(id: T['id'], patch: Partial<NewEntity<T>>): Promise<T | null> {
    const current = this.rows.get(id)
    if (!current) return null
    const next = { ...current, ...patch }
    this.rows.set(id, next)
    return next
  }
}
```

```ts
type Product = Entity & { name: string; price: number }
const products: Repository<Product> = new MemoryRepository<Product>()

const p = await products.create({ name: 'Kalem', price: 10 })
await products.update(p.id, { price: 12 })
// products.create({ id: 'x', name: 'Kalem', price: 10 })  hata: id verilemez
// products.update(p.id, { createdAt: new Date() })  hata
```

### as unknown as T neden gerekli?

`T` bu sınıf için bilinmeyen bir alt tiptir. Derleyici, `Omit` ile çıkarılan alanları geri ekleyince tam `T` elde edildiğini kanıtlayamaz. ==Bu `as` tek bir yerde, sınırı belli bir kodda durduğu için kabul edilebilir.==

Tip koruması fazla alanı yalnızca doğrudan yazılan nesnede yakalar. İstek gövdesini olduğu gibi `create` çağrısına verirsen içindeki `id` çalışma anında geçer. Gövdeyi önce şemadan geçir.

### Ne zaman generic repository yazma?

- ORM zaten bu arayüzü veriyorsa (Prisma, Spring Data) ikinci kat gereksizdir.
- “Son 30 günde en çok satan” gibi sorguları generic arayüze sıkıştırma. `ProductRepository extends Repository<Product>` yazıp kendi metodunu ekle.

Asıl kazanç testtedir: servis `Repository<Product>` ister, testte bellek içi olanı verirsin.

## Aklında kalsın

- Kısıt: ortak alanlar.
- `create`: `Omit`. `update`: `Partial<Omit>`.
- İş kuralını imzaya koy.
- Özel sorgu, özel arayüzde.

## Tuzaklar

- `Repository<T>` yazıp kısıt koymamak. `row.id` bile derlenmez.
- `findMany` filtresine aralık, sıralama ve join eklemeye başlayıp kendi ORM’ini yazmak.

## Devamı sorulabilir

- Transaction bu arayüze nasıl girer?
- `T` union olursa `Omit` neyi bozar?
