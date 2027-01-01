---
id: test-nestjs-testcontainers
baslik: İki eşzamanlı davet kabulünü mock’lu test neden yakalayamadı?
soru_en: A mocked-repository test passes, but in production two concurrent invite accepts both succeeded. Write one unit test and one integration test, and explain what each can and cannot catch.
konu: test
zorluk: orta
onem: sart
tur: kod
dakika: 20
etiketler: ["nestjs","testcontainers","postgresql","prisma","vitest"]
kaynaklar: ["ios:test-nestjs-testcontainers"]
ilgili: ["be-test-testcontainers","test-doubles","db-upsert-race-condition","test-levels-mc"]
sahip: w3
---
## Soru

`InvitesService.accept(token, userId)` davetin süresini denetler, kullanıcıyı workspace’e ekler ve daveti kullanılmış işaretler; hepsi **tek transaction** içinde. Aşağıdaki test geçiyor ama production’da **aynı daveti aynı anda kullanan iki kişi de kabul edildi**. Bir unit, bir integration testi yaz. Hangisi neyi yakalar?

```ts
const repo = {
  findInvite: vi.fn().mockResolvedValue({ id: 'i1', workspaceId: 'w1', expiresAt: future, usedAt: null }),
  addMember: vi.fn().mockResolvedValue(undefined),
  markUsed: vi.fn().mockResolvedValue(undefined),
}
const service = new InvitesService(repo as any)

it('daveti kabul eder', async () => {
  await service.accept('tok', 'u1')
  expect(repo.addMember).toHaveBeenCalledWith('w1', 'u1')
  expect(repo.markUsed).toHaveBeenCalledWith('i1')
})
```

## İpuçları

1. Hata eşzamanlılıkta. `vi.fn()` iki transaction’ın yarışmasını üretebilir mi?
2. Mock’u iyi olduğu işte tut: “süresi geçmiş”, “zaten kullanılmış” gibi dallar.
3. Yarış için gerçek PostgreSQL ve gerçek migration gerekir. Testten geçici bir container nasıl açılır?
4. İki `accept` çağrısını `Promise.allSettled` ile birlikte başlat; tam olarak biri başarılı olmalı. Düzeltme: `WHERE used_at IS NULL` koşullu UPDATE.

## Kısa cevap

Mock’ta transaction, kilit ve constraint yok, bu yüzden yarış hiç oluşmaz. ==Mock servisin kararını, gerçek veritabanı sorgunun ve transaction’ın davranışını sınar.== Kurallar için hızlı unit test, yarış için Testcontainers ile gerçek PostgreSQL kullanırım.

## Cevap

### Yarış nasıl oluştu?

```text
İstek A: SELECT davet (used_at boş)
İstek B: SELECT davet (used_at boş)   <- ikisi de geçerli sandı
İstek A: üye ekle, used_at yaz, COMMIT
İstek B: üye ekle, used_at yaz, COMMIT
```

Varsayılan izolasyon seviyesi olan Read Committed bunu engellemez. “Hepsi transaction içinde” demek yetmez.

### 1. Unit test: kurallar

```ts
import { Test } from '@nestjs/testing'

it('süresi geçmiş daveti reddeder ve hiçbir şey yazmaz', async () => {
  const repo = {
    findInvite: vi.fn().mockResolvedValue({ id: 'i1', workspaceId: 'w1', expiresAt: past, usedAt: null }),
    acceptOnce: vi.fn(),
  }
  const moduleRef = await Test.createTestingModule({
    providers: [InvitesService, { provide: InvitesRepository, useValue: repo }],
  }).compile()

  await expect(moduleRef.get(InvitesService).accept('tok', 'u1')).rejects.toThrow(InviteExpiredError)
  expect(repo.acceptOnce).not.toHaveBeenCalled()
})
```

Milisaniyeler sürer, her kural için bir tane yaz.

### 2. Integration test: gerçek PostgreSQL

```ts
import { execSync } from 'node:child_process'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'

let container: StartedPostgreSqlContainer
let prisma: PrismaService
let service: InvitesService

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:18-alpine').start()
  process.env.DATABASE_URL = container.getConnectionUri()
  execSync('npx prisma migrate deploy', { env: process.env, stdio: 'inherit' })

  const moduleRef = await Test.createTestingModule({ imports: [InvitesModule] }).compile()
  prisma = moduleRef.get(PrismaService)
  service = moduleRef.get(InvitesService)
}, 60_000)

afterEach(() => prisma.$executeRawUnsafe('TRUNCATE invites, memberships, workspaces, users CASCADE'))
afterAll(async () => { await prisma?.$disconnect(); await container?.stop() })

it('eşzamanlı iki kabulden yalnızca biri geçer', async () => {
  const { token } = await seedInvite(prisma)

  const results = await Promise.allSettled([service.accept(token, 'u1'), service.accept(token, 'u2')])

  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
  expect(await prisma.membership.count()).toBe(1)
})
```

Yarış zamanlamaya bağlıdır. Testi hatalı kodla birkaç kez çalıştır ve **kırıldığını gör**, yoksa yakaladığından emin olamazsın.

### 3. Düzeltme

```ts
await prisma.$transaction(async (tx) => {
  const { count } = await tx.invite.updateMany({
    where: { id: invite.id, usedAt: null }, // ikinci istek 0 satır bulur
    data: { usedAt: new Date() },
  })
  if (count === 0) throw new InviteAlreadyUsedError()
  await tx.membership.create({ data: { workspaceId: invite.workspaceId, userId } })
})
```

==Kontrol ile yazma aynı UPDATE cümlesinde olduğu için ikinci istek satır kilidini bekler, sonra koşulu sağlamaz.== `SELECT ... FOR UPDATE` da çalışır. Üyelikteki `(workspace_id, user_id)` unique constraint’i burada yetmez: iki **farklı** kullanıcı yarışıyor.

### Maliyeti nasıl tutarsın?

- Container’ı test başına değil dosya ya da çalıştırma başına aç.
- Testleri `TRUNCATE` ile ayır. Transaction’ı geri alma yöntemi, kodun kendisi transaction ve eşzamanlılık kullanıyorsa uygun değildir.
- SQLite PostgreSQL’in kilit davranışını taklit etmez.

## Aklında kalsın

- Mock karar, gerçek DB davranış sınar.
- Transaction tek başına yarışı önlemez.
- Yarış testini önce hatalı kodda kır.
- Koşullu UPDATE ve satır sayısı kontrolü.

## Tuzaklar

- Yalnızca “metot çağrıldı mı” diye bakmak.
- Her test için yeni container açmak.

## Devamı sorulabilir

- Bu testleri GitHub Actions’ta nasıl çalıştırırsın?
- Ne zaman `TRUNCATE`, ne zaman rollback seçersin?
