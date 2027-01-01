---
id: be-nest-request-lifecycle
baslik: NestJS’te bir istek hangi sırayla ilerler? Yetki, doğrulama ve log nereye yazılır?
soru_en: In what order do middleware, guards, interceptors, pipes and exception filters run, and where would you put auth, validation, logging and error formatting?
konu: backend
zorluk: orta
onem: sart
tur: kavram
dakika: 7
etiketler: ["nestjs","guard","interceptor","pipe","middleware","dto"]
kaynaklar: ["ios:be-nest-request-lifecycle","repo:fullstack-interview-prep/07-nestjs-api/README.md"]
ilgili: ["be-rt-nest-lifecycle-scopes-mcq","be-nest-di-modules","be-nest-vs-express"]
sahip: w5
---
## Soru

Bir istek NestJS controller’ına geliyor. Middleware, guard, interceptor, pipe ve exception filter hangi sırayla çalışır?

Kimlik doğrulama, rol kontrolü, süre ölçümü, DTO doğrulama ve hata biçimlendirmeyi nereye koyarsın?

## İpuçları

1. Middleware çalışırken Nest hangi handler’ın seçileceğini henüz bilmez.
2. Guard “geçebilir mi” sorusuna evet ya da hayır der. Pipe argümanı dönüştürür ve doğrular.
3. Interceptor handler’ı sarar, öncesinde ve sonrasında çalışır.
4. Yetkisiz birinin gövdesini doğrulamak gerekli mi? Guard ile pipe sırasını buradan çıkar.

## Kısa cevap

Sıra middleware, guard, interceptor, pipe, handler, sonra interceptor’ın dönüş tarafıdır. Hata çıkarsa exception filter yanıtı biçimlendirir. ==Yetki guard’da, doğrulama pipe’ta, süre ölçümü interceptor’da, hata biçimi filter’da durur.==

## Cevap

### Sıra

```text
istek
  middleware     global, sonra modül
  guard          global, controller, route
  interceptor    global, controller, route      (önce)
  pipe           global, controller, route, parametre
  handler        controller metodu ve servisler
  interceptor    route, controller, global      (sonra)
yanıt

Hata: route filter'ı, controller filter'ı, global filter. İlk eşleşen işler.
```

### Ne nereye?

| İhtiyaç | Yer | Neden |
|---|---|---|
| Kimlik doğrulama | Guard | Route’u bilir, `@Public()` gibi istisnayı okuyabilir |
| Rol kontrolü | Guard | `Reflector` ile `@Roles()` bilgisini okur |
| Süre, log, yanıt dönüştürme | Interceptor | Handler’ın öncesini ve sonrasını görür |
| DTO doğrulama | `ValidationPipe` | Argüman handler’a ulaşmadan çalışır |
| Hata biçimi | Exception filter | Bütün aşamalardaki hataları yakalar |
| Ham istek işleri: helmet, request id | Middleware | Handler bilgisine ihtiyaç yok |

### Örnek: herkese açık route istisnası

```ts
export const Public = () => SetMetadata('isPublic', true)

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private reflector: Reflector, private tokens: TokenService) {}

  async canActivate(ctx: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
      ctx.getHandler(),
      ctx.getClass(),
    ])
    if (isPublic) return true

    const req = ctx.switchToHttp().getRequest()
    req.user = await this.tokens.verify(req.headers.authorization)
    return Boolean(req.user)
  }
}
```

Guard `false` dönerse Nest 403 verir. Kimlik yoksa 401 doğru koddur, bunun için guard içinde `UnauthorizedException` fırlat.

### Örnek: doğrulama

```ts
app.useGlobalPipes(
  new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
)

export class CreateUserDto {
  @IsEmail() email!: string
  @IsString() @MinLength(8) password!: string
}
```

- `whitelist` DTO’da olmayan alanları atar. Böylece kullanıcı gövdeye `isAdmin: true` ekleyemez.
- `forbidNonWhitelisted` atmak yerine 400 döner.
- `transform` düz nesneyi DTO örneğine çevirir.

Nest 12, Zod ya da Valibot gibi şema kütüphaneleri için `StandardSchemaValidationPipe` de sunar. class-validator desteği sürer.

### Örnek: süre ölçümü

```ts
@Injectable()
export class TimingInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler) {
    const start = performance.now()
    return next.handle().pipe(
      finalize(() => console.log(ctx.getHandler().name, performance.now() - start)),
    )
  }
}
```

`finalize` handler hata verse de çalışır. `tap` ile yazsaydın hatalı istekler ölçülmezdi.

## Aklında kalsın

- Middleware, guard, interceptor, pipe, handler, interceptor.
- Guard pipe’tan önce çalışır: önce yetki, sonra gövde.
- Interceptor dönüşte ters sırayla çalışır.
- Filter en yakından başlar: route, controller, global.

## Tuzaklar

- Rol kontrolünü middleware’e koymak. Orada `@Roles()` bilgisi yoktur.
- Pipe’ın guard’dan önce çalıştığını sanmak.

## Devamı sorulabilir

- Yalnızca `POST /users` için `x-api-key` isteyen bir guard nasıl yazarsın?
- Bütün yanıtları `{ data, timestamp }` içine nerede sararsın?
