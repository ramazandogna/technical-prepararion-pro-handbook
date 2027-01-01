---
id: ts-discriminated-unions-exhaustive
baslik: loading, error ve data alanlarını imkânsız durum oluşmayacak şekilde nasıl tiplersin?
soru_en: Remodel { loading, error?, data? } so that invalid states cannot exist, and make render fail to compile when a new state is added.
konu: typescript
zorluk: orta
onem: sart
tur: kod
dakika: 10
etiketler: ["discriminated-union","never","state","exhaustiveness"]
kaynaklar: ["ios:ts-discriminated-unions-exhaustive","sbe:fe-ts-discriminated-union"]
ilgili: ["ts-narrowing-type-guards","ts-any-unknown-never","fe-coding-react-component"]
sahip: w2
---
## Soru

Bir bileşen `{ loading: boolean; error?: Error; data?: T }` tutuyor ve bazen hem `loading` hem `error` dolu oluyor. State’i yeniden modelle. Yeni bir durum eklendiğinde render fonksiyonu derlenmesin.

## İpuçları

1. Bileşen gerçekte kaç durumda olabilir? Üç alan kaç kombinasyona izin veriyor?
2. Her duruma kendi nesne tipini ver. Hepsinde aynı isimli ve sabit değerli bir alan olsun.
3. `data` yalnızca başarı durumunda, `error` yalnızca hata durumunda bulunsun.
4. `switch` bütün durumları ele aldıysa `default` dalında değişkenin tipi ne olur? O tipi isteyen bir fonksiyona ver.

## Kısa cevap

Her durumu `status` alanıyla ayrılan ayrı bir tip yaparım. ==Geçersiz kombinasyon artık yazılamaz, `data` yalnızca `success` durumunda vardır.== `default` dalında `never` bekleyen bir fonksiyon, unutulan durumu derleme hatasına çevirir.

## Cevap

### Model

```ts
type RemoteData<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: Error }
```

Eski model `loading` için iki, `error` ve `data` için var ya da yok olmak üzere sekiz kombinasyona izin veriyordu. Yeni model tam dört duruma izin verir.

### Kullanım ve kapsam kontrolü

```ts
function assertNever(x: never): never {
  throw new Error(`Ele alınmayan durum: ${JSON.stringify(x)}`)
}

function render<T>(state: RemoteData<T>, view: (data: T) => string): string {
  switch (state.status) {
    case 'idle':
      return ''
    case 'loading':
      return 'Yükleniyor'
    case 'success':
      return view(state.data) // data burada kesin var
    case 'error':
      return `Hata: ${state.error.message}`
    default:
      return assertNever(state)
  }
}
```

`state.status` kontrolü bütün nesneyi daraltır, `!` ya da `?.` gerekmez.

Birisi `{ status: 'refreshing'; data: T }` eklerse `default` dalında `state` artık `never` olmaz ve kod derlenmez. ==Derleyici sana güncellemen gereken yerlerin listesini verir.== Yardımcı fonksiyon yazmadan `state satisfies never` de aynı kontrolü yapar.

![Discriminated union ile istek durumu](img/fe-discriminated-union.png)

Görseldeki `default: return null` kısa ama bu korumayı kaldırır: yeni durum sessizce `null` olur.

### Başka nerede?

- Sonuç tipi: `{ ok: true; value: T } | { ok: false; error: E }`.
- Redux action’ları, WebSocket mesajları, çok adımlı form.
- Kuyruk işi: her durum yalnızca kendi alanlarını taşır.

```ts
type Job =
  | { status: 'pending'; queuedAt: Date }
  | { status: 'processing'; startedAt: Date; workerId: string }
  | { status: 'completed'; finishedAt: Date; result: string }
  | { status: 'failed'; failedAt: Date; error: string; attempts: number }

type FailedJob = Extract<Job, { status: 'failed' }> // tek varyantı çek
```

Java’daki karşılığı sealed interface ve `switch` ile pattern matching’dir. Orada da eksik durum derlenmez.

## Aklında kalsın

- Birbirini dışlayan boolean’lar yerine tek `status`.
- Alan, yalnızca var olduğu durumda tanımlanır.
- `default` içinde `never` kontrolü.
- Yeni durum eklemek yapılacaklar listesi üretir.

## Tuzaklar

- `default` dalında sessizce boş değer döndürmek.
- Ayırt edici alanı `status: string` diye tiplemek. Literal olmazsa daraltma çalışmaz.
- `const { status, data } = state` ile tek satırda ayırmak. `data` bazı durumlarda olmadığı için derlenmez, önce `state.status` ile daralt.

## Devamı sorulabilir

- Yenilenirken eski veriyi de göstermek istersen modele ne eklersin?
- Bu kontrolü bütün projede ESLint ile nasıl zorlarsın?
