---
id: ai-tool-calling
baslik: Tool calling nasıl çalışır, tool’u kim çalıştırır, nasıl güvenli tutarsın?
soru_en: Product wants the support chatbot to look up orders and cancel one if asked. Explain how tool calling works, who executes what, and how you keep it safe.
konu: yapay-zeka
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["ai","tool-calling","function-calling","agents","authorization","zod"]
kaynaklar: ["ios:ai-tool-calling"]
ilgili: ["ai-agent-loop-workflow","ai-tool-design","ai-mcp-basics","ai-agent-guardrails-permissions"]
sahip: w7
---
## Soru

Ürün ekibi destek botunun “kullanıcının siparişlerine bakmasını ve istenirse birini iptal etmesini” istiyor.

**Tool calling nasıl çalışır, neyi kim çalıştırır ve güvenliği nasıl sağlarsın?**

## İpuçları

1. Model API’ni doğrudan çağırır mı?
2. Gidiş gelişi anlat: tool tanımları gider, çağrı isteği gelir, sonuç geri döner.
3. Kullanıcının 123 numaralı siparişi iptal edip edemeyeceğine kim karar verir: model mi, kodun mu?
4. Döngüyü kur: çağrı yoksa metni döndür, varsa doğrula, yetkilendir, çalıştır, sonucu ekle. Adım sınırı koy.

## Kısa cevap

==Model hiçbir şey çalıştırmaz, yalnızca “şu fonksiyonu şu argümanlarla çağır” der.== Sunucum argümanı doğrular, oturumdaki kullanıcıya göre yetkilendirir, çalıştırır ve sonucu modele geri verir. İptal gibi işlemlerde kullanıcıdan onay isterim.

## Cevap

### Gidiş geliş

```text
1. Sen → model:   mesajlar + tool tanımları (ad, açıklama, JSON Schema)
2. Model → sen:   cancelMyOrder { orderId: "123" }   ← yalnızca öneri
3. Sen:           doğrula → yetkilendir → çalıştır
4. Sen → model:   tool sonucu
5. Model → sen:   "123 numaralı siparişiniz iptal edildi."
```

Model birden çok tool isteyebilir. Hepsinin sonucunu sonraki mesajda birlikte gönder.

### Döngü

```ts
for (let step = 0; step < 5; step++) {
  const res = await llm.chat({ messages, tools })
  messages.push({ role: 'assistant', content: res.text, toolCalls: res.toolCalls })
  if (res.toolCalls.length === 0) return res.text

  for (const call of res.toolCalls) {
    const tool = registry.get(call.name)
    const args = tool?.schema.safeParse(call.arguments)
    const result = !tool || !args?.success
      ? { error: 'invalid_tool_call' }
      : await tool.run(args.data, { userId: session.userId }) // kimlik oturumdan
    messages.push({ role: 'tool', toolCallId: call.id, content: JSON.stringify(result) })
  }
}
throw new Error('tool loop exceeded')
```

Sonuçlardan önce modelin kendi mesajını da geçmişe eklemeyi unutma. API’ler sonucu, onu isteyen çağrıyla eşleştirir.

### Yetki kodda yaşar

```ts
async function cancelMyOrder({ orderId }: { orderId: string }, ctx: { userId: string }) {
  const order = await db.order.findFirst({ where: { id: orderId, userId: ctx.userId } })
  if (!order) return { error: 'order_not_found' } // başkasının siparişi de bu cevabı alır
  if (order.status !== 'pending') return { error: 'not_cancellable', status: order.status }
  return { needsConfirmation: true, summary: `Cancel order ${order.number}, ${order.total} ${order.currency}` }
}
```

Prompt’a “yalnız kendi siparişlerini iptal et” yazmak kontrol değildir, prompt injection onu aşabilir.

### Güvenlik listesi

- **Dar tool:** `listMyOrders`, `cancelMyOrder`. `runSql` ya da genel bir HTTP tool’u verme.
- **Onay:** yıkıcı ya da pahalı işlemi arayüzde kullanıcıya sor.
- **Idempotency ve kayıt:** her çağrıyı kullanıcı, argüman ve sonuçla kaydet.
- **Az veri:** tool’un döndürdüğü her şey cevapta görünebilir.
- **Sınır:** adım sayısı ve süre.

Bazı sağlayıcılar argümanın şemaya uymasını garanti eden katı bir mod sunar (Claude’da `strict: true`). Biçimi garanti eder, yetkiyi etmez.

### Mülakat cümlesi

==Modele, API’mi çağıran güvenilmeyen bir istemci gibi davranırım:== aynı doğrulama, aynı yetkilendirme, üstüne yıkıcı işlemde insan onayı.

## Aklında kalsın

- Model önerir, sunucu çalıştırır.
- Argümanı şemayla doğrula.
- Kimlik oturumdan gelir.
- Dar tool, onay, adım sınırı, kayıt.

## Tuzaklar

- Yetkiyi sistem prompt’una bırakmak.
- Genel amaçlı SQL ya da HTTP tool’u açmak.

## Devamı sorulabilir

- MCP bu tasarımı nasıl değiştirirdi?
- Tool çağıran bir akışı nasıl test edersin?

## Kaynaklar

- [Claude Docs: Tool use overview](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)
