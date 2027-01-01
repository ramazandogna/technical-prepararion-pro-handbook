---
id: ai-mcp-basics
baslik: Model Context Protocol (MCP) nedir, hangi sorunu çözer ve 2026’da ne değişti?
soru_en: What is the Model Context Protocol, how does it differ from plain tool calling, and what changed in the 2026-07-28 specification?
konu: yapay-zeka
zorluk: orta
onem: sart
tur: kavram
dakika: 8
etiketler: ["ai","mcp","agents","tool-calling","json-rpc"]
kaynaklar: []
ilgili: ["ai-mcp-server-security","ai-tool-calling","ai-tool-design"]
sahip: w7
---
## Soru

Ekibin aynı “sipariş ara” tool’unu sohbet uygulamasına, IDE asistanına ve dahili agent’a ayrı ayrı yazmış. Biri “MCP kullanalım” diyor.

**MCP nedir, tool calling’den farkı ne, hangi parçalardan oluşur?** Temmuz 2026 sürümünde ne değişti?

## İpuçları

1. N uygulama ile M sistem arasında kaç ayrı entegrasyon yazıyorsun?
2. Tool calling model ile uygulama arasındadır. MCP kimin arasındadır?
3. Üç rol var: host, client, server. Server üç tür şey sunabilir.
4. Son sürümde bağlantının “oturumu” ne oldu? Yük dengeleyici arkasında çalışan bir sunucu için düşün.

## Kısa cevap

MCP, AI uygulamalarını dış tool ve veri kaynaklarına bağlayan açık bir protokoldür ve JSON-RPC 2.0 kullanır. ==Tool calling modelin “şunu çağır” demesidir, MCP o tool’un uygulamaya standart biçimde nasıl ulaştığıdır.== 2026-07-28 sürümüyle protokol stateless oldu: el sıkışma ve oturum kalktı.

## Cevap

### Çözdüğü sorun

Üç uygulama ve beş sistem için on beş ayrı entegrasyon yazmak yerine, her sistem için bir MCP server ve her uygulama için bir MCP client yazarsın.

### Roller

```text
Host (sohbet uygulaması, IDE, agent)
 ├─ Client ── JSON-RPC ── Server: siparişler
 └─ Client ── JSON-RPC ── Server: dokümanlar
```

- **Host:** LLM’i çalıştıran uygulama. Kullanıcı onayı onun sorumluluğu.
- **Client:** host içindeki bağlayıcı.
- **Server:** yetenek ve veri sunan servis.

### Server ne sunar?

- **Tools:** modelin çağırabileceği fonksiyonlar.
- **Resources:** kullanıcı ya da model için bağlam ve veri.
- **Prompts:** kullanıcının seçtiği hazır şablonlar.

Yerelde **stdio**, uzakta **Streamable HTTP** üzerinden konuşur.

### Küçük bir server

```ts
import { McpServer } from '@modelcontextprotocol/server'
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio'
import * as z from 'zod/v4'

const server = new McpServer({ name: 'orders', version: '1.0.0' })

server.registerTool(
  'search_orders',
  {
    description: 'Search orders by customer email. Returns the latest 20 orders.',
    inputSchema: z.object({ email: z.email() }),
  },
  async ({ email }) => {
    const orders = await findOrders(email)
    return { content: [{ type: 'text', text: JSON.stringify(orders) }] }
  },
)

await server.connect(new StdioServerTransport())
```

Paket adı eski örneklerden farklıdır: TypeScript SDK v2 `@modelcontextprotocol/server` ve `/client` olarak ayrıldı. Eski `@modelcontextprotocol/sdk` v1 hattıdır.

### 2026-07-28 sürümünde ne değişti?

- **Stateless.** `initialize` el sıkışması ve `Mcp-Session-Id` kalktı. Her istek protokol sürümünü ve client yeteneklerini `_meta` içinde taşır. Sonuç: sunucu kopyaları yapışkan oturum olmadan yük dengeleyici arkasında çalışır.
- **`server/discover`.** Server sürümlerini ve yeteneklerini bununla duyurur.
- **Durum gerekiyorsa açık handle.** Server bir id üretir, client bunu normal tool argümanı olarak geri verir.
- **Ek bilgi isteme.** Server istek açmak yerine `input_required` sonucu döndürür, client cevabı ekleyip isteği yeniden gönderir.
- **Eskiyenler.** Roots, Sampling ve Logging kullanımdan kaldırılma sürecinde. Yeni kodda kullanma.
- **Tasks** çekirdekten çıkıp resmi bir eklenti oldu.

### Ne zaman gereksiz?

Tool’u yalnızca kendi uygulaman kullanıyorsa düz fonksiyon ve tool calling yeter. ==MCP, aynı yeteneği birden çok AI uygulaması kullanacaksa değer kazanır.==

## Aklında kalsın

- Host, client, server. Tools, resources, prompts.
- Tool calling model ile uygulama arasında, MCP uygulama ile sistem arasında.
- 2026-07-28’den beri stateless: oturum yok, durum açık handle ile taşınır.
- Tek uygulama için MCP şart değil.

## Tuzaklar

- “MCP, tool calling’in yerine geçer” demek. Model yine tool çağırır.
- 2025 öğreticilerindeki `initialize` ve oturum akışını güncel sanmak.
- Protokolün güvenliği kendiliğinden sağladığını düşünmek.

## Devamı sorulabilir

- Var olan REST API’ni olduğu gibi MCP tool’larına çevirir misin?
- Uzak bir MCP server’da kullanıcıyı nasıl yetkilendirirsin?

## Kaynaklar

- [MCP Specification 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28)
- [MCP 2026-07-28: Key Changes](https://modelcontextprotocol.io/specification/2026-07-28/changelog)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
