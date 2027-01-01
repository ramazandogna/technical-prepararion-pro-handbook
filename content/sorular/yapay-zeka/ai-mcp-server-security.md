---
id: ai-mcp-server-security
baslik: Şirket API’ni uzak bir MCP server olarak açıyorsun: güvenliğini nasıl kurarsın?
soru_en: You expose your company's internal API as a remote MCP server. How do you handle authentication, token scope, state and untrusted content?
konu: yapay-zeka
zorluk: zor
onem: iyi
tur: tasarim
dakika: 10
etiketler: ["ai","mcp","guvenlik","oauth","authorization","ssrf"]
kaynaklar: []
ilgili: ["ai-mcp-basics","ai-prompt-injection-data-leak","ai-agent-guardrails-permissions"]
sahip: w7
---
## Soru

Şirketinin sipariş API’sini, müşterilerin AI uygulamalarından bağlanabileceği **uzak bir MCP server** olarak açacaksın. Kimlik, token kapsamı, durum ve güvenilmeyen içerik için **ne yaparsın**?

İlk taslak şöyle:

```ts
// taslak: gelen token'ı olduğu gibi API'ye ilet
const orders = await fetch('https://api.internal/orders', {
  headers: { Authorization: request.headers.get('authorization')! },
})
```

## İpuçları

1. Bu token kimin için üretildi: MCP server için mi, dahili API için mi?
2. `cartId` gibi bir handle’ı bilen herkes sepete erişebilir mi?
3. Kullanıcı başlangıçta hangi yetkilere onay vermeli: hepsine mi, yalnız okumaya mı?
4. Client tarafını da düşün: kötü niyetli bir server, client’ı hangi adrese istek atmaya zorlayabilir?

## Kısa cevap

Token’ın benim server’ım için üretildiğini doğrular, dahili API’ye ayrı bir kimlikle giderim. ==Token passthrough, yani gelen token’ı doğrulamadan iletmek, MCP belirtiminde yasaktır.== Başlangıç yetkisi dardır, handle’lar kullanıcıya bağlıdır ve yazma işlemleri ayrıca yetki ister.

## Cevap

### Taslaktaki hata: token passthrough

Server, başka bir servis için üretilmiş token’ı kabul edip iletiyor. Sonuç:

- Dahili API’nin hız sınırı ve kayıtları kimin çağırdığını göremez.
- Çalınmış bir token, server’ını vekil olarak kullanabilir.

Doğrusu token’ın hedefini (`aud`) denetlemek ve arka tarafa ayrı bir kimlikle gitmektir:

```ts
import { createRemoteJWKSet, jwtVerify } from 'jose'

const jwks = createRemoteJWKSet(new URL('https://auth.example.com/.well-known/jwks.json'))

async function authenticate(header: string | null) {
  const token = header?.replace(/^Bearer /, '')
  if (!token) throw new Unauthorized()
  const { payload } = await jwtVerify(token, jwks, {
    issuer: 'https://auth.example.com',
    audience: 'https://mcp.example.com', // yalnız bu server için üretilmiş token
  })
  return { userId: payload.sub!, scopes: String(payload.scope ?? '').split(' ') }
}
```

Dahili API’ye server’ın kendi kimliğiyle, kullanıcı id’sini ayrıca taşıyarak git ve sahipliği orada da denetle.

### Dar başla, gerektiğinde yükselt

İlk bağlantıda yalnız `orders:read` iste. Kullanıcı iptal etmek isteyince server `orders:write` gerektiğini bildirir, client ek onay alır. `*` ya da `full-access` gibi kapsamlar sızan tek bir token’ın zararını büyütür.

### Durum ve handle

2026-07-28 sürümünden beri protokolde oturum yok. Çağrılar arasında durum gerekiyorsa server bir handle üretir. ==Handle’ı bilmek kimlik kanıtı değildir.== Rastgele üret, süre ver ve kullanıcıya bağla:

```ts
const key = `${auth.userId}:${args.cartId}` // userId doğrulanmış token'dan
const cart = await carts.get(key)
```

Başkasının handle’ı böylece hiçbir şey bulamaz.

### Confused deputy

Server’ın üçüncü taraf bir API’ye tek bir sabit OAuth client id ile gidiyorsa, kullanıcının eski onayı saldırganın client’ı için kullanılabilir. Üçüncü tarafa yönlendirmeden önce **client başına** kendi onay ekranını göster ve `redirect_uri`’yi birebir eşleştir.

### Diğer yön: client’ı koru

- Kötü niyetli server, OAuth keşfinde `http://169.254.169.254/` gibi bir iç adres verebilir. Bu SSRF’tir, yani sunucuna istenmeyen adrese istek attırmaktır. HTTPS şart koş, özel IP aralıklarını engelle.
- Yerel bir MCP server kurmak, bilgisayarında kod çalıştırmaktır. Çalışacak komutu tam göster, onay al, mümkünse sandbox’ta çalıştır.
- Tool açıklaması da güvenilmeyen metindir ve içinde talimat saklayabilir.

## Aklında kalsın

- Token’ın `aud` alanı senin server’ın olmalı, token iletilmez.
- Küçük kapsamla başla, gerektikçe yükselt.
- Handle kullanıcıya bağlı, rastgele ve süreli.
- Server da client da birbirine güvenmez.

## Tuzaklar

- “Dahili ağda” diye yetkilendirmeyi atlamak.
- Token’daki kapsamı görüp kaynak sahipliğini denetlememek.
- REST API’ndeki her endpoint’i tool olarak açmak.

## Devamı sorulabilir

- Bir tool’un açıklaması güncellemeyle değişirse kullanıcı onayı hâlâ geçerli mi?
- Kimin ne yaptığını hangi kayıtla izlersin?

## Kaynaklar

- [MCP: Security Best Practices](https://modelcontextprotocol.io/docs/tutorials/security/security_best_practices)
- [MCP 2026-07-28: Authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)
