---
id: be-nest-di-modules
baslik: NestJS’te dependency injection nasıl çalışır? Provider ve modül ne işe yarar?
soru_en: How does dependency injection work in NestJS, what are providers and modules, and why do you get "Nest can't resolve dependencies"?
konu: backend
zorluk: kolay
onem: iyi
tur: kavram
dakika: 6
etiketler: ["nestjs","dependency-injection","modul","provider"]
kaynaklar: ["ios:be-nest-di-modules","repo:fullstack-interview-prep/07-nestjs-api/README.md"]
ilgili: ["be-rt-nest-circular-dependency-debug","be-rt-nest-lifecycle-scopes-mcq","be-nest-vs-express"]
sahip: w5
---
## Soru

NestJS bir servisin ihtiyaç duyduğu sınıfları nereden bulur? Provider ve modül nedir? “Nest can’t resolve dependencies of the UsersService” hatasını hangi durumlarda alırsın?

## İpuçları

1. Controller içinde `new UsersService()` yazmıyorsun. Nesneyi kim oluşturuyor?
2. Nest constructor parametrelerinin tipine bakar. Interface çalışma anında var mı?
3. Bir provider başka modülden görünsün diye iki yerde listelenir. Hangileri?

## Kısa cevap

Nest’in container’ı constructor parametrelerinin tipine bakar, o sınıfları oluşturur ve içeri verir; her provider varsayılan olarak tek örnektir. Modül bir görünürlük sınırıdır. ==Bir provider’ı başka modülde kullanmak için kendi modülü onu `exports`’a, kullanan modül de o modülü `imports`’a yazmalıdır.==

## Cevap

### Nasıl buluyor?

```ts
@Injectable()
export class AuthService {
  constructor(private readonly users: UsersService) {}
}
```

TypeScript derlerken `emitDecoratorMetadata` ayarı parametrenin tipini çalışma anına taşır. Nest bu bilgiyi okur, `UsersService`’i bulur, yoksa oluşturur ve verir. Bu yüzden `experimentalDecorators` ve `emitDecoratorMetadata` ayarları gerekir.

### Modül

```ts
@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}

@Module({ imports: [UsersModule], providers: [AuthService] })
export class AuthModule {}
```

| Alan | Anlamı |
|---|---|
| `providers` | Bu modülün oluşturduğu sınıflar |
| `exports` | Dışarıya açılanlar |
| `imports` | Dışa açtıklarını kullanacağın modüller |
| `controllers` | Route’lar |

### Sınıf olmayan bağımlılık

Interface derlemede silinir, token olamaz. Bir sembol ya da metin kullan:

```ts
export const MAILER = Symbol('MAILER')

@Module({
  providers: [{ provide: MAILER, useFactory: () => new SmtpMailer(process.env.SMTP_URL!) }],
  exports: [MAILER],
})
export class MailModule {}

constructor(@Inject(MAILER) private readonly mailer: Mailer) {}
```

Ayar gerektiren modüller `forRoot` ve `forRootAsync` ile hazır yapılandırılmış provider döner. Veritabanı bağlantısı buna örnektir.

### Hata aldığında sırayla bak

1. Provider `exports` listesinde mi, modülü `imports` içinde mi?
2. Interface ya da sembol için `@Inject()` yazıldı mı?
3. `import type` ile mi alındı? Tip importu silinir, metadata kaybolur.
4. Hatada `(?)` varsa döngü olabilir.

==Hatayı susturmak için aynı servisi ikinci bir modülün `providers` listesine ekleme.== İki ayrı örnek oluşur. İçinde cache ya da bağlantı tutan serviste bu sessiz bir hatadır.

### Asıl kazanç: test

```ts
const moduleRef = await Test.createTestingModule({ imports: [AuthModule] })
  .overrideProvider(MAILER)
  .useValue({ send: vi.fn() })
  .compile()
```

Sınıf kendi bağımlılığını oluşturmadığı için sahtesini vermek kolaydır.

## Aklında kalsın

- Container tipe bakar, oluşturur, verir.
- Provider varsayılan olarak tek örnektir.
- `exports` ve `imports` birlikte gerekir.
- Interface için token ve `@Inject()` kullan.

## Tuzaklar

- Aynı provider’ı birden çok modüle yazmak.
- Her modülü `@Global()` yapıp sınırları yok etmek.

## Devamı sorulabilir

- İstek başına oluşan bir provider’ı ne zaman kullanırsın?
- Ortama göre farklı ödeme sağlayıcısını nasıl inject edersin?
