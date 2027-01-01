---
id: be-rt-nest-circular-dependency-debug
baslik: NestJS “can’t resolve dependencies (?)” hatası veriyor. Sebebi ne, nasıl düzeltirsin?
soru_en: The app fails at startup with "Nest can't resolve dependencies of the OrdersService (?)". What is wrong, and how would you fix it properly?
konu: backend
zorluk: orta
onem: sart
tur: hata-bul
dakika: 10
etiketler: ["nestjs","dependency-injection","circular-dependency","modul"]
kaynaklar: ["ios:be-rt-nest-circular-dependency-debug"]
ilgili: ["be-nest-di-modules","be-rt-nest-lifecycle-scopes-mcq"]
sahip: w5
---
## Soru

“Kullanıcı siparişlerini görsün” ve “sipariş iptal olunca kullanıcıya haber ver” özellikleri eklendi. Uygulama artık açılmıyor:

```text
Nest can't resolve dependencies of the OrdersService (?).
Please make sure that the argument dependency at index [0]
is available in the OrdersModule context.
```

```ts
// users.module.ts
@Module({ imports: [OrdersModule], providers: [UsersService], exports: [UsersService] })
export class UsersModule {}

// orders.module.ts
@Module({ imports: [UsersModule], providers: [OrdersService], exports: [OrdersService] })
export class OrdersModule {}

// users.service.ts
@Injectable()
export class UsersService {
  constructor(private readonly orders: OrdersService) {}
  listOrders(userId: string) { return this.orders.findByUser(userId) }
  notify(userId: string, msg: string) { /* e-posta gönder */ }
}

// orders.service.ts
@Injectable()
export class OrdersService {
  constructor(private readonly users: UsersService) {}
  async cancel(orderId: string) {
    const order = await this.repo.cancel(orderId)
    await this.users.notify(order.userId, 'Sipariş iptal edildi')
  }
}
```

Sorun ne, kalıcı olarak nasıl düzeltirsin?

## İpuçları

1. Okları çiz: hangi modül hangisini import ediyor, hangi servis hangisini inject ediyor?
2. İki dosya birbirini import edince, biri değerlendirilirken diğerinin sınıfı henüz `undefined` olabilir. Mesajdaki `(?)` budur.
3. `OrdersService`’in ihtiyacı gerçekten kullanıcılar mı, yoksa yalnızca bildirim göndermek mi?
4. Bildirimi kimseye bağlı olmayan ayrı bir modüle al. `forwardRef` son çare olsun.

## Kısa cevap

İki modül ve iki servis birbirine bağlı, yani döngü var. Dosyalar yüklenirken sınıflardan biri henüz tanımsız olduğu için Nest `(?)` yazıyor. ==Ortak ihtiyacı, yani bildirimi, ayrı bir modüle çıkarırım; `forwardRef` yalnızca belirtiyi susturur.==

## Cevap

### Hatayı oku

`(?) at index [0]`, constructor’ın ilk parametresinin token’ı `undefined` demektir. İki olası yer var: eksik import ya da export, veya dosyaların birbirini import etmesi. Burada ikincisi var.

```text
UsersModule   ->  OrdersModule   ->  UsersModule
UsersService  ->  OrdersService  ->  UsersService
```

`index.ts` üzerinden toplu export (barrel) da modüller düzgünken aynı döngüyü yaratabilir.

### Gerçek bağımlılığı bul

- Sipariş iptali **bildirim** göndermek istiyor. Kullanıcı servisine ihtiyacı yok.
- “Kullanıcının siparişleri” bir **sipariş sorgusu**. Yeri orders modülü.

```ts
// notifications.module.ts: başka iş modülüne bağlı değil
@Module({ providers: [NotificationsService], exports: [NotificationsService] })
export class NotificationsModule {}

@Module({
  imports: [NotificationsModule],
  controllers: [UserOrdersController], // GET /users/:id/orders
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}

@Injectable()
export class OrdersService {
  constructor(
    private readonly repo: OrdersRepository,
    private readonly notifications: NotificationsService,
  ) {}

  findByUser(userId: string) {
    return this.repo.findByUser(userId)
  }

  async cancel(orderId: string) {
    const order = await this.repo.cancel(orderId)
    await this.notifications.send(order.userId, 'Sipariş iptal edildi')
  }
}
```

`UsersModule` artık `OrdersModule`’ü import etmez. Oklar tek yönlü.

### Alternatif: olay yayınla

`OrdersService` `order.cancelled` olayını yayınlar, bildirim modülü dinler. Sipariş kodu kimin dinlediğini bilmez. Uygulama içi olay kalıcı değildir: süreç çökerse bildirim kaybolur. Kaybolmaması gerekiyorsa kuyruk ya da outbox kullan.

### Son çare: forwardRef

```ts
@Module({ imports: [forwardRef(() => UsersModule)] })
export class OrdersModule {}

constructor(@Inject(forwardRef(() => UsersService)) private users: UsersService) {}
```

Modüllerin ve servislerin **iki tarafında** da yazılması gerekir. Döngü durur, ama iki parça hâlâ birbirinden ayrılamaz.

### Aynı hatanın başka sebepleri

1. Provider’ın modülü `imports` içinde değil.
2. Provider, kendi modülünün `exports` listesinde değil.
3. Token olarak interface kullanılmış. Interface çalışma anında yoktur, `@Inject(TOKEN)` gerekir.

Dosya döngülerini `npx madge --circular --extensions ts src` bulur. CI’da çalıştır.

## Aklında kalsın

- `(?)` tanımsız token demektir.
- Döngü bir sınır sorunudur: ortak ihtiyacı ayrı modüle çıkar.
- `forwardRef` iki tarafa da yazılır ve son çaredir.
- Barrel dosyaları da döngü yapabilir.

## Tuzaklar

- `UsersService`’i `OrdersModule`’ün `providers` listesine eklemek. Hata gidebilir, ama servisin ikinci bir örneği oluşur.
- `forwardRef`’i tek tarafa yazmak.

## Devamı sorulabilir

- Modül sınırlarını CI’da otomatik nasıl korursun?
- Uygulama içi olay ile kuyruk arasında nasıl seçim yaparsın?
