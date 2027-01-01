---
id: be-rt-nest-lifecycle-scopes-mcq
baslik: NestJS scope’ları ve istek sırası hakkında hangi ifadeler doğru?
soru_en: Which of these statements about the NestJS request pipeline and injection scopes are true, and why?
konu: backend
zorluk: orta
onem: sart
tur: kavram
dakika: 5
etiketler: ["nestjs","dependency-injection","scope","guard","async-local-storage"]
kaynaklar: ["ios:be-rt-nest-lifecycle-scopes-mcq"]
ilgili: ["be-nest-request-lifecycle","be-nest-di-modules","be-int-multi-tenant-rls"]
sahip: w5
---
## Soru

Doğru olanları seç ve yanlışların nedenini açıkla.

- **a)** `false` dönen guard isteği pipe’lardan önce durdurur, `ValidationPipe` gövdeyi hiç görmez.
- **b)** Middleware, `Reflector` ile `@Roles()` gibi route bilgisini okuyabilir.
- **c)** Varsayılan scope’taki bir controller `Scope.REQUEST` bir servis inject ederse controller da istek başına oluşturulur.
- **d)** Guard içinde fırlatılan hatalar exception filter’a uğramaz.
- **e)** `Scope.TRANSIENT` provider, bütün kullananların paylaştığı tek örnektir.

## İpuçları

1. Önce sırayı yaz: middleware, guard, interceptor, pipe, handler.
2. Hangileri `ExecutionContext`, yani seçilmiş handler’ın bilgisini alır?
3. Üç scope var: tek örnek, istek başına, kullanan başına.
4. Ömrü uzun bir nesne, ömrü bir istek olan nesneyi alanında tutabilir mi?

## Kısa cevap

Doğru olanlar **a** ve **c**. Guard pipe’tan önce çalışır, middleware ise route bilgisini görmez. ==`REQUEST` scope yukarı doğru yayılır: onu inject eden her şey istek başına yeniden oluşturulur.==

## Cevap

### Tek tek

| | Sonuç | Neden |
|---|---|---|
| a | Doğru | Guard `false` dönünce `ForbiddenException` fırlar, pipe’a sıra gelmez |
| b | Yanlış | Middleware handler seçilmeden çalışır. Rol kontrolünün yeri guard’dır |
| c | Doğru | Tek örnek olan controller, her istekte değişen servisi tutamaz |
| d | Yanlış | Filter; guard, interceptor, pipe ve handler hatalarını yakalar |
| e | Yanlış | `TRANSIENT`, inject eden her sınıfa ayrı örnek verir |

### Üç scope

| Scope | Kaç örnek | Kullanım |
|---|---|---|
| `DEFAULT` | Uygulamada bir | Neredeyse her servis |
| `REQUEST` | Her istekte yeni | İsteğe özgü durum. Pahalı |
| `TRANSIENT` | Inject eden başına bir | Sınıf adını tutan logger gibi küçük yardımcılar |

### Yayılma neden sorun?

```ts
@Injectable({ scope: Scope.REQUEST })
export class TenantContext {
  constructor(@Inject(REQUEST) private req: Request) {}
  get tenantId() {
    return this.req.user.tenantId
  }
}
```

`OrdersRepository` bunu inject ederse o da istek başına oluşur. Sonra `OrdersService`, sonra controller. Tek bir kolaylık, zincirin tamamını her istekte yeniden kurdurur.

### Daha iyi yol: AsyncLocalStorage

`AsyncLocalStorage`, async zincir boyunca taşınan istek bağlamıdır. Servisler tek örnek kalır:

```ts
import { AsyncLocalStorage } from 'node:async_hooks'

export const requestContext = new AsyncLocalStorage<{ traceId: string }>()

// middleware: bundan sonraki her şey aynı bağlamda çalışır
app.use((req, res, next) => {
  requestContext.run({ traceId: req.header('x-request-id') ?? randomUUID() }, next)
})

@Injectable()
export class AppLogger {
  info(msg: string) {
    console.log(JSON.stringify({ msg, traceId: requestContext.getStore()?.traceId }))
  }
}
```

Tenant id’yi de bu bağlama koyabilirsin, ama istekten gelen ham header’ı değil, guard’ın doğruladığı değeri yaz.

## Aklında kalsın

- Guard önce, pipe sonra.
- Middleware route bilgisini görmez.
- `REQUEST` scope kullananlara yayılır.
- İstek bağlamı için `AsyncLocalStorage` çoğu zaman daha ucuzdur.

## Tuzaklar

- Çok kullanılan bir servisi kolay olsun diye `REQUEST` yapmak.
- `TRANSIENT` ile tek örneği karıştırmak.

## Devamı sorulabilir

- Tenant id’yi `REQUEST` scope kullanmadan repository’ye nasıl taşırsın?
- Kuyruk worker’ında istek yokken bu bağlamı nasıl kurarsın?
