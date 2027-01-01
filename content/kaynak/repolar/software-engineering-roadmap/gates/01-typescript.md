# Kapı 01 — TypeScript'i mimari aracı olarak kullanmak

> Durum: ☐ açık · Kanıt: [`evidence/TYPES.md`](../evidence/TYPES.md) · Faz: Bildiklerinin içini aç

## Amaç

Hedef syntax değil: tip sistemini domain modellemek ve yanlış durumu derleme
zamanında imkânsız kılmak için kullanmak.

## Neden bu kapı

Çoğu geliştirici TypeScript'i "JavaScript + hata yakalama" olarak kullanır.
Bu seviyede tipler kodun üstüne yapıştırılmış bir etikettir; kod değişir,
tip peşinden sürüklenir.

Bir seviye yukarısında tip sistemi **tasarım aracıdır**: domain'i tiplerle
modellersin, kod o modelin içinden çıkar. Fark mülakatta da üretimde de görünür —
"bu durum oluşamaz çünkü tipi yok" diyebilen kişi ile "orada bir if var,
sanırım kontrol ediyor" diyen kişi arasındaki fark.

Bu kapı ilk sırada çünkü elindeki en güçlü alet zaten bu ve en az kullandığın
tarafı burası.

## Konu anlatımı

### Structural typing — TypeScript'in en temel kararı

Java veya C# nominal tiplidir: `class Dog` ve `class Cat` aynı alanlara sahip olsa
bile birbirinin yerine geçemez. TypeScript **structural**'dır: bir tip, başka bir
tipin beklediği tüm alanlara sahipse oraya geçer, adı ne olursa olsun.

```ts
type UserId = string;
type ProductId = string;

function getUser(id: UserId) {
  /* ... */
}

const pid: ProductId = "p_123";
getUser(pid); // ✅ derlenir — ikisi de string. Ve bu bir bug.
```

Bunun çaresi **branded type**:

```ts
type Brand<T, B extends string> = T & { readonly __brand: B };

type UserId = Brand<string, "UserId">;
type ProductId = Brand<string, "ProductId">;

const asUserId = (s: string) => s as UserId;

function getUser(id: UserId) {
  /* ... */
}

getUser("p_123" as ProductId); // ❌ artık derlenmiyor
```

Runtime'da hâlâ sadece string. Maliyet sıfır, kazanç bütün bir hata sınıfı.
İlk gerçek "tipi mimari için kullanmak" örneğin bu olsun.

### Discriminated union — bu kapının kalbi

Kötü model:

```ts
interface Job {
  status: "pending" | "processing" | "completed" | "failed";
  result?: ScrapeResult;
  error?: string;
  startedAt?: Date;
  finishedAt?: Date;
}
```

Bu tip yalan söylüyor. `status: 'pending'` ama `result` dolu olan bir nesne
derleyiciden geçer — oysa böyle bir şey domain'de imkânsız. Tip, gerçekliği
temsil etmiyor; sadece alanları listeliyor.

Doğru model:

```ts
type Job =
  | { status: "pending"; queuedAt: Date }
  | { status: "processing"; startedAt: Date; workerId: string }
  | {
      status: "completed";
      startedAt: Date;
      finishedAt: Date;
      result: ScrapeResult;
    }
  | {
      status: "failed";
      startedAt: Date;
      failedAt: Date;
      error: string;
      attempts: number;
    };
```

Şimdi her state sadece kendi alanlarını taşıyor. Ve bunun bedavaya gelen
ikinci faydası **narrowing**:

```ts
function render(job: Job) {
  switch (job.status) {
    case "pending":
      return `Sırada (${job.queuedAt})`;
    case "processing":
      return `Worker ${job.workerId} çalışıyor`;
    case "completed":
      return `Bitti: ${job.result.title}`; // result kesin var
    case "failed":
      return `Hata: ${job.error}`;
  }
}
```

`case 'completed'` bloğunun içinde `job.result` optional değil — TypeScript
`status`'a bakarak hangi varyantta olduğunu biliyor. `?.` yok, `!` yok, kontrol yok.

### Exhaustiveness — yeni state eklediğinde derleyicinin seni bulması

```ts
function assertNever(x: never): never {
  throw new Error(`Beklenmeyen varyant: ${JSON.stringify(x)}`);
}

function render(job: Job) {
  switch (job.status) {
    case "pending":
      return "...";
    case "processing":
      return "...";
    case "completed":
      return "...";
    case "failed":
      return "...";
    default:
      return assertNever(job);
  }
}
```

Union'a `'cancelled'` eklediğin an bu `default` derlenmez: `job` artık `never`
değil, `{ status: 'cancelled' }`. Derleyici seni bu switch'e getirir. Bu, büyük
codebase'de tip sisteminin sana yaptığı en büyük iyilik — **değişikliğin etkisini
otomatik bulmak**.

Union'ı ele alan her yere bu default'u koy. Alışkanlık hâline getir.

### Geçersiz durumu temsil edilemez kıl

Bu kapının tek cümlelik felsefesi: _make illegal states unrepresentable_.

Pratikte üç hamle:

1. **Optional alanları varyanta çevir.** İki optional alan 4 kombinasyon demek,
   ama domain'de sadece 2'si geçerliyse union kullan.
2. **Boolean'ları union'a çevir.** `isLoading: boolean` + `error: string | null`
   yerine `{ state: 'loading' } | { state: 'error'; message: string } | { state: 'ok'; data: T }`.
   İlkinde "loading ve error aynı anda" mümkündür; ikincisinde değil.
3. **Sınırı tipe koy.** Boş olamayacak dizi için `[T, ...T[]]`. Doğrulanmış
   e-posta için branded type. Kontrol edilmiş veriyi kontrol edilmemiş veriden ayır.

### Runtime vs compile-time — type erasure

TypeScript'in tipleri derlemede silinir. Çalışan kodda tip yoktur. Bunun iki sonucu:

- `as` bir **iddiadır**, kontrol değil. `JSON.parse(body) as User` sana hiçbir
  güvence vermez; sadece derleyiciyi susturur. Çoğu üretim bug'ı tam burada doğar.
- Sistemin **sınırlarında** (HTTP response, veritabanı, env değişkeni, dosya,
  kuyruktan gelen mesaj) tipe değil, runtime doğrulamasına ihtiyacın var.

Çözüm: şemayı bir kez yaz, tipi ondan türet.

```ts
import { z } from "zod";

const ScrapeResult = z.object({
  title: z.string(),
  price: z.number().positive(),
  currency: z.enum(["TRY", "USD", "EUR"]),
  scrapedAt: z.coerce.date(),
});

type ScrapeResult = z.infer<typeof ScrapeResult>; // tip şemadan türedi

// sınırda:
const parsed = ScrapeResult.safeParse(await res.json());
if (!parsed.success) {
  // burada ne olacağına karar vermek zorundasın — ve bu iyi bir şey
  throw new UpstreamContractError(parsed.error);
}
parsed.data; // ScrapeResult, gerçekten
```

Kural: **tipi elle yazıp şemayı ayrıca yazma.** İkisi ayrı yazılırsa zamanla ayrışır.
Tek kaynak şema olsun, tip `z.infer` ile çıksın.

### Generics — ne zaman gerçekten gerekir

Generic, bir tip ile başka bir tip arasındaki **ilişkiyi** ifade etmek içindir.
İlişki yoksa generic'e gerek yoktur.

```ts
// ilişki var: dönen şey, girenin elemanı
function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}
```

`extends` ile sınırla, sınırsız generic bırakma:

```ts
interface Repository<TEntity extends { id: string }> {
  findById(id: string): Promise<TEntity | null>;
  findMany(filter: Partial<TEntity>): Promise<TEntity[]>;
  create(data: Omit<TEntity, "id" | "createdAt">): Promise<TEntity>;
  update(id: string, patch: Partial<Omit<TEntity, "id">>): Promise<TEntity>;
}
```

`Omit<TEntity, 'id' | 'createdAt'>` burada kritik: `create` çağrısına `id`
göndermeyi derleyici engelliyor — çünkü `id`'yi veritabanı üretiyor.
Bu, tipin bir **iş kuralını** taşıması demek.

### Conditional ve mapped types — nerede işe yarar

Bunlar gösteriş için değil, tekrarı silmek için. En sık ihtiyacın olacak kalıplar:

```ts
// Bir alanı zorunlu yap
type WithRequired<T, K extends keyof T> = T & { [P in K]-?: T[P] };

// Bir alanı brand'le değiştir
type Replace<T, K extends keyof T, V> = Omit<T, K> & Record<K, V>;

// Union'dan tek bir varyantı çek
type JobOf<S extends Job["status"]> = Extract<Job, { status: S }>;
type CompletedJob = JobOf<"completed">; // result alanı garantili

// Derin readonly
type DeepReadonly<T> = { readonly [K in keyof T]: DeepReadonly<T[K]> };
```

Template literal types, event ve route isimlerinde gerçekten kazandırır:

```ts
type Entity = "job" | "target" | "report";
type Action = "created" | "updated" | "deleted";
type DomainEvent = `${Entity}.${Action}`; // 'job.created' | 'job.updated' | ...

function emit(event: DomainEvent, payload: unknown) {
  /* ... */
}
emit("job.completed", {}); // ❌ yakalandı
```

### unknown vs any

`any` tip sistemini o noktada kapatır ve kapalılık yayılır. `unknown` ise
"ne olduğunu bilmiyorum, daraltmadan kullanamazsın" der.

```ts
function handle(input: unknown) {
  if (typeof input === "string") return input.toUpperCase(); // burada string
  if (input instanceof Error) return input.message;
  return String(input);
}
```

Kural: `catch (e)` bloklarında `e` zaten `unknown`'dır — `as Error` yapma, daralt.
Dış dünyadan gelen her şeyin girişi `unknown` olsun, şemadan geçerek tipe dönüşsün.

### Type guard'lar

```ts
// kullanıcı tanımlı type guard
function isCompleted(job: Job): job is Extract<Job, { status: "completed" }> {
  return job.status === "completed";
}

const done = jobs.filter(isCompleted); // CompletedJob[] — result'a güvenle eriş
```

`filter(j => j.status === 'completed')` bunu yapmaz, dönüş tipi hâlâ `Job[]`'dir.
Type guard yazmak filtrelemeyi tip seviyesinde anlamlı kılar.

### tsconfig — hangi ayar ne satın alır

```jsonc
{
  "compilerOptions": {
    "strict": true, // pazarlıksız
    "noUncheckedIndexedAccess": true, // arr[0] artık T | undefined
    "exactOptionalPropertyTypes": true, // { a?: string } ≠ { a: undefined }
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true, // type-only import'lar net
  },
}
```

`noUncheckedIndexedAccess` ilk açtığında yüzlerce hata verir ve hemen hepsi
gerçek bug'dır — dizi erişimi gerçekten `undefined` dönebilir. Bu ayarı açıp
hataları temizlemek tek başına bu kapının yarısı eder.

## Görevler

- [ ] Generics, conditional types, mapped types, template literal types üzerinden geç — her biri için 10 satırlık kendi örneğini yaz.
- [ ] Discriminated union ile bir domain state'i modelle (JobStatus: pending/processing/completed/failed) ve her state'in yalnızca kendi alanlarını taşımasını sağla.
- [ ] Ana projende tüm `any`'leri ve gereksiz type assertion'ları temizle, öncesi/sonrası sayısını not et.
- [ ] API response'larını runtime'da doğrula (zod veya benzeri) ve tipleri şemadan türet — elle yazma.
- [ ] Type-safe generic bir repository/service katmanı yaz.
- [ ] "Geçersiz durumu temsil edilemez yap" prensibiyle bir bug'ı tip seviyesinde öldür ve nasıl olduğunu yaz.

## Deneyler

### Deney 1 — any sayımı (öncesi / sonrası)

```bash
# açık any'ler
grep -rn ": any\|<any>\|as any" src --include="*.ts" --include="*.tsx" | wc -l

# gizli any'ler — asıl korkutucu olan bu
npx tsc --noEmit --strict
```

Sayıyı not et. Kapı sonunda aynı komutu çalıştır, iki sayıyı kanıt dosyasına yaz.

Temizlik sırası: önce `as any`, sonra fonksiyon parametreleri, sonra dönüş tipleri.
Her `any`'yi silerken sor: bu gerçekten `unknown` mı, yoksa tipi yazmaya üşendim mi?

### Deney 2 — JobStatus'u yeniden modelle

1. Mevcut `Job` tipini kopyala, yanına union versiyonunu yaz.
2. Union versiyonunu kullanan `render` / `handle` fonksiyonunu `assertNever` ile yaz.
3. Union'a `'cancelled'` ekle. Derleyici kaç yerde patladı? Say.
4. Eski (optional alanlı) modelde aynı eklemeyi yapsaydın kaç yerde patlardı? Muhtemelen sıfır.

Bu farkı kanıt dosyasına yaz — bu, "tip sistemi mimari aracıdır" cümlesinin ispatıdır.

### Deney 3 — Sınırda doğrulama

1. Ana projende dış bir API'den veri çeken yeri bul.
2. Şu an tip nasıl geliyor? Muhtemelen `as SomeType`.
3. Zod şeması yaz, tipi `z.infer` ile türet.
4. Şemayı bilerek boz (upstream'in alan adını değiştirdiğini simüle et):
   önce `as` ile ne oluyor, sonra şema ile ne oluyor?

`as` ile: hata uygulamanın derinlerinde, alakasız bir yerde, `undefined is not a
function` olarak patlar. Şema ile: sınırda, anlaşılır bir mesajla yakalanır.
İkisinin stack trace'ini yan yana koy.

### Deney 4 — noUncheckedIndexedAccess

`tsconfig.json`'da aç, `tsc --noEmit` çalıştır. Çıkan hataların ilk 10'unu incele:
kaç tanesi gerçekten `undefined` dönebilecek bir erişim? Bu oranı yaz.

### Deney 5 — Generic repository

Ana projendeki iki farklı entity için birbirinin kopyası olan service kodunu bul.
Tek bir generic repository'ye indir. Şunu kanıtla: `create` çağrısında `id`
göndermeye çalıştığında derleyici durduruyor.

## Kanıt dosyası

`evidence/TYPES.md` — içinde:

- Hangi domain modelini nasıl yeniden tiplediğin (öncesi/sonrası kod).
- `any` sayısı: öncesi → sonrası.
- `'cancelled'` ekleme deneyinin sonucu: union'da kaç yer patladı, eski modelde kaç yer.
- Sınırda doğrulama deneyi: `as` ile ve şema ile hatanın nerede patladığı.
- Tipin hangi hata sınıfını artık **imkânsız** kıldığı — tek cümle.

## Kapıyı geçme ölçütü

"TypeScript'i hata yakalamak için değil, domain modellemek için nasıl kullanırım?"
sorusunu **kendi kodundan örnekle** anlatabiliyorsun.

Somut kontrol: elinde, derleyicinin bir bug'ı yakaladığı ve eskiden yakalayamadığı
bir öncesi/sonrası örneği var.

## Kaynaklar

- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html) — özellikle _Narrowing_ ve _Type Manipulation_ bölümleri.
- [Total TypeScript](https://www.totaltypescript.com/) (Matt Pocock) — ücretsiz tutorial'lar tam bu kapının seviyesinde.
- [type-challenges](https://github.com/type-challenges/type-challenges) — conditional/mapped types için pratik; `easy` ve `medium` yeter.
- [Zod dokümantasyonu](https://zod.dev/)
- [Parse, don't validate](https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/) — bu kapının felsefesinin kaynak metni.
- [Making Impossible States Impossible](https://www.youtube.com/watch?v=IcgmSRJHu_8) — Elm konuşması ama prensip birebir aynı.
- [tsconfig referansı](https://www.typescriptlang.org/tsconfig)
