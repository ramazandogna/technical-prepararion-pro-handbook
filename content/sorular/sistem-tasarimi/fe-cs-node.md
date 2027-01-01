---
id: fe-cs-node
baslik: Node.js tek thread ile nasıl çok bağlantı taşır? Express mi NestJS mi?
soru_en: How does Node.js work, and how would you compare Express and NestJS for a full-stack role?
konu: sistem-tasarimi
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["node","express","nestjs","event-loop","spring"]
kaynaklar: ["sbe:fe-cs-node"]
ilgili: ["be-event-loop-phases","be-libuv-threadpool-cpu-bound","be-nest-di-modules","js-event-loop-order"]
sahip: w6
---
## Soru

Node.js JavaScript’i tek thread’de çalıştırdığı halde binlerce bağlantıyı nasıl taşır, ne zaman tıkanır? Yeni bir API için Express ile NestJS arasında nasıl seçim yaparsın?

## İpuçları

1. Veritabanı cevabını beklerken thread ne yapıyor?
2. 200 ms süren senkron bir döngü sırasında diğer istekler ne olur?
3. Beş kişilik ekipte her geliştirici Express klasörlerini farklı kurarsa ne olur? NestJS bunu neyle çözer?

## Kısa cevap

Node.js V8 ve libuv üstünde çalışır: I/O işletim sistemine ya da thread pool’a bırakılır, event loop sonucu gelince callback’i çalıştırır. ==Beklemek ucuzdur, CPU’yu meşgul etmek bütün istekleri durdurur.== Express esnek ve küçüktür, NestJS ekibe ortak yapı ve dependency injection verir.

## Cevap

### Nasıl çalışır?

```text
istek A: DB'ye sor ---- bekliyor ----------- cevap -> devam
istek B:      dosya oku ---- bekliyor -- cevap -> devam
istek C:           hesapla (JS)
event loop:  A  B  C           B   A        tek thread, hep iş olanı çalıştırır
```

- Ağ soketleri işletim sisteminin bildirim mekanizmasıyla (Linux’ta epoll) izlenir.
- Dosya işlemleri, `dns.lookup`, bazı `crypto` ve `zlib` işleri libuv thread pool’unda yapılır. Varsayılan boyut 4’tür (`UV_THREADPOOL_SIZE`).

### Ne zaman tıkanır?

```js
app.get('/report', (req, res) => {
  const end = Date.now() + 2000
  while (Date.now() < end) {}   // 2 sn boyunca hiçbir istek cevap alamaz
  res.send('ok')
})
```

Büyük JSON parse, görsel işleme ve ağır regex aynı etkiyi yapar. Çözümler: `worker_threads`, ayrı servis ya da kuyruk. Event loop gecikmesini ölç:

```js
import { monitorEventLoopDelay } from 'node:perf_hooks'
const h = monitorEventLoopDelay(); h.enable()
setInterval(() => console.log('p99 ms', h.percentile(99) / 1e6), 5000)
```

### Express ve NestJS

| | Express | NestJS |
|---|---|---|
| Yapı | Ekip kurar | Modül, controller, provider |
| Dependency injection | Yok | Yerleşik |
| Doğrulama, yetki | Middleware seçersin | Pipe, guard, interceptor |
| Öğrenme | Saatler | Günler, decorator ve DI bilgisi |
| Uygun | Küçük servis, BFF, webhook alıcı | Büyük API, çok kişi, uzun ömür |

NestJS varsayılan olarak Express üstünde çalışır, Fastify’a geçebilir. Yani ikisi aynı düzeyde rakip değildir. Express 5’te `async` handler’dan fırlayan hata kendiliğinden hata middleware’ine gider, Express 4’te elle `next(err)` gerekirdi.

```ts
@Controller('products')
export class ProductsController {
  constructor(private readonly service: ProductsService) {} // constructor injection

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id)
  }

  @Post()
  @UseGuards(AuthGuard)
  create(@Body() dto: CreateProductDto) { // ValidationPipe + class-validator
    return this.service.create(dto)
  }
}
```

### Spring Boot bilenler için eşleme

| NestJS | Spring |
|---|---|
| `@Controller` | `@RestController` |
| `@Injectable` provider | `@Service` |
| `@Module` | `@Configuration` ve paket |
| Guard | Spring Security kuralı |
| Interceptor | AOP / `HandlerInterceptor` |
| Exception filter | `@RestControllerAdvice` |

Temel fark eşzamanlılıktır. Spring MVC isteğe bir thread verir, bloklayan kod yalnız o thread’i tutar. Node’da bloklayan kod herkesi tutar.

### Nasıl seçerim?

Küçük ve dar bir servis için Express. Çok modüllü, birden çok ekibin dokunacağı bir API için NestJS: kararların çoğu hazır gelir, yeni kişi nereye bakacağını bilir.

## Aklında kalsın

- I/O beklemek thread harcamaz.
- CPU işi event loop’u durdurur, dışarı al.
- NestJS yapı satar, Express özgürlük.
- Spring bilgisi NestJS’e doğrudan taşınır.

## Tuzaklar

- “Node tek thread’dir” deyip libuv havuzunu ve worker’ları unutmak.
- `async` yazınca CPU işinin bloklamayacağını sanmak.

## Devamı sorulabilir

- Sekiz çekirdekli sunucuda Node’u nasıl çalıştırırsın?
- `UV_THREADPOOL_SIZE` artırmak hangi işi hızlandırır, hangisini hızlandırmaz?
