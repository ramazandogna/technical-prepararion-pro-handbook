---
id: be-nest-vs-express
baslik: NestJS mi Express mi? Yeni bir projede nasıl karar verirsin?
soru_en: NestJS or Express: how do you decide for a new project?
konu: backend
zorluk: kolay
onem: iyi
tur: karsilastirma
dakika: 5
etiketler: ["nestjs","express","fastify","mimari-karar"]
kaynaklar: ["repo:fullstack-interview-prep/07-nestjs-api/README.md"]
ilgili: ["be-nest-di-modules","be-nest-request-lifecycle","be-express-layered-architecture"]
sahip: w5
---
## Soru

Yeni bir API başlatıyorsun. NestJS mi, Express mi seçersin? Nest’in Express’e eklediği nedir, bedeli ne?

## İpuçları

1. Nest varsayılan olarak hangi HTTP kütüphanesinin üzerinde çalışır?
2. Express’te dosya düzenini, doğrulamayı ve bağımlılıkları kim belirler?
3. İki endpoint’li bir webhook servisinde modül ve decorator ne kazandırır?

## Kısa cevap

Express küçük bir HTTP kütüphanesidir, yapıyı sen kurarsın. NestJS onun (ya da Fastify’ın) üzerine modül, dependency injection ve hazır bir düzen ekler. ==Kalabalık ekip ve uzun ömürlü projede Nest, küçük ve tek amaçlı serviste Express ya da Fastify seçerim.==

## Cevap

| | Express | NestJS |
|---|---|---|
| Ne verir? | Routing ve middleware | Bütün bir uygulama düzeni |
| Yapı | Ekibe bağlı | Modül, controller, provider |
| Bağımlılık | Elle verirsin | DI container |
| Doğrulama | Kütüphane seçersin | Pipe |
| Yetki | Middleware | Guard |
| Test | Kendi kurulumun | `@nestjs/testing` ile provider değiştirme |
| Öğrenme | Bir gün | Birkaç hafta |

### Aynı endpoint

```ts
// Express
app.post('/orders', requireAuth, validate(CreateOrder), async (req, res) => {
  res.status(201).json(await orders.create(req.user.id, req.body))
})
```

```ts
// NestJS
@Controller('orders')
@UseGuards(AuthGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateOrderDto) {
    return this.orders.create(user.id, dto)
  }
}
```

İş mantığı ikisinde de `orders.create` içindedir. Fark, çevresindeki düzeni kimin kurduğudur.

### Nest’in asıl değeri

On kişi aynı projede çalışırken “doğrulama nerede, yetki nerede” sorusunun tek cevabı olur. WebSocket, kuyruk, GraphQL ve mikroservis aynı DI ve guard düzenini kullanır.

### Bedeli

- Decorator ve DI hataları başta zor okunur.
- Küçük serviste dosya sayısı işin önüne geçer.
- Açılış süresi ve bellek biraz artar, serverless’ta hissedilebilir.

### Performans

==Çoğu API’de süre veritabanında geçer, framework farkı görünmez.== Ölçüm framework’ün darboğaz olduğunu gösterirse Nest’i Fastify adaptörüyle çalıştırabilirsin. Express’e özgü middleware’lerin uyumunu önce kontrol et.

### Express ile düzenli kalmak

Katmanları (route, service, repository) ve tek hata işleyicisini baştan kur. Express kötü kodu zorlamaz, yalnızca engellemez.

Express’ten Nest’e geçiş kademeli olabilir: iş mantığı framework’ten bağımsız yazıldıysa servisler olduğu gibi taşınır.

## Aklında kalsın

- Express araç, Nest düzen verir.
- Nest varsayılan olarak Express üzerinde çalışır.
- Seçimi ekip ve ömür belirler.
- İş mantığını framework’ten ayır.

## Tuzaklar

- “Nest daha hızlı” ya da “Express üretime uygun değil” demek.
- Tek endpoint için Nest kurmak.

## Devamı sorulabilir

- Fastify Express’ten hangi noktalarda farklı?
- Spring Boot bilen birine Nest’i nasıl anlatırsın?
