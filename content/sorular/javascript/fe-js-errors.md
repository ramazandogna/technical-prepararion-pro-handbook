---
id: fe-js-errors
baslik: JavaScript’te hataları nerede yakalar, nasıl sınıflandırırsın?
soru_en: How do you handle errors in JavaScript: try/catch, custom errors, async errors and global handlers?
konu: javascript
zorluk: orta
onem: iyi
tur: kavram
dakika: 7
etiketler: ["error","try-catch","async","hata-yonetimi"]
kaynaklar: ["sbe:fe-js-errors"]
ilgili: ["js-async-foreach-bug","js-promise-combinators","ts-any-unknown-never"]
sahip: w2
---
## Soru

Senkron ve async hatalar nasıl yakalanır? Özel hata sınıfı ne zaman gerekir? Aşağıdaki iki `catch` bloğu neden çalışmaz?

```js
try {
  setTimeout(() => { throw new Error('timer') }, 0)
} catch (e) { console.log('yakalandı 1') }

try {
  fetch('/api/orders').then(() => { throw new Error('then') })
} catch (e) { console.log('yakalandı 2') }
```

## İpuçları

1. Callback çalıştığında `try` bloğu hâlâ call stack’te mi?
2. Promise içindeki hata bir fırlatma mı olur, reject mi?
3. `await` yazarsan reject nereye dönüşür?
4. Kullanıcıya “tekrar dene” mi, “yetkin yok” mu diyeceğini hata mesajından değil, hatanın tipinden ve alanlarından anlamalısın.

## Kısa cevap

==`try/catch` yalnızca blok stack’teyken fırlatılan hatayı ve `await` edilen reject’i yakalar.== Zamanlayıcıdaki hata ve beklenmeyen promise dışarı kaçar. Ayırt etmen gereken durumlar için `Error`’dan türeyen sınıf, son çare için global handler kullanılır.

## Cevap

### İki blok neden çalışmadı?

1. Zamanlayıcı callback’i yeni bir macrotask’ta çalışır. O sırada `try` çoktan bitmiştir. `try/catch` callback’in **içinde** olmalı.
2. `then` içindeki hata dönen promise’i reject eder. Kimse beklemediği için `unhandledrejection` olur. `await` ekle ya da `.catch` yaz.

### Özel hata sınıfı

```ts
class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ApiError'
    this.status = status
  }
}

async function loadOrders(): Promise<unknown> {
  let res: Response
  try {
    res = await fetch('/api/orders')
  } catch (err) {
    throw new Error('Siparişler yüklenemedi', { cause: err }) // asıl neden kaybolmaz
  }
  if (!res.ok) throw new ApiError(res.status, `HTTP ${res.status}`)
  return res.json()
}
```

`cause` (ES2022) alt hatayı saklar. Log’da hem “ne yapılıyordu” hem “neden bozuldu” görünür.

### Yakalarken daralt

TypeScript’te strict açıkken `catch` değişkeni `unknown` tipindedir, çünkü JavaScript’te her değer fırlatılabilir:

```ts
function toMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 403) return 'Bu işlem için yetkin yok'
  if (err instanceof Error) return err.message
  return 'Beklenmeyen hata'
}
```

Java’daki checked exception karşılığı yoktur. Bir fonksiyonun ne fırlattığı imzasında görünmez, belgelemek sana kalır.

### Katmanlar

| Katman | Görevi |
| --- | --- |
| Yerel `try/catch` | tekrar dene, yedek değer, form hatası göster |
| React Error Boundary, Vue `onErrorCaptured` | render hatasında yedek arayüz |
| `window` üzerinde `error` ve `unhandledrejection` | kaçanları izleme aracına gönder |
| Node `uncaughtException` | log yaz ve process’i kapat |

==Hatayla bir şey yapamayacaksan yakalama, yukarı bırak.== Boş `catch` hatayı gizler. React Error Boundary event handler ve async koddaki hataları yakalamaz, onları kendin ele alırsın.

`finally` iki durumda da çalışır. İçinde `return` yazarsan hatayı yutar.

## Aklında kalsın

- `await` olmadan reject `catch` bloğuna düşmez.
- Callback’in hatası callback’in içinde yakalanır.
- Özel sınıf ve `cause` ile bağlamı koru.
- Global handler raporlar, kurtarmaz.

## Tuzaklar

- `return fetchX()` yazıp aynı `try` bloğunun reject’i yakalamasını beklemek. `return await fetchX()` gerekir.
- `throw 'mesaj'` ile string fırlatmak. Stack trace olmaz.

## Devamı sorulabilir

- Hata fırlatmak yerine `{ ok: false, error }` döndürmeyi ne zaman seçersin?
- Node’da `uncaughtException` sonrası neden devam etmemelisin?
