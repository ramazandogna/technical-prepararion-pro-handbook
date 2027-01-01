---
id: ai-agent-loop-workflow
baslik: Agent ile workflow arasındaki fark nedir? Basit bir agent döngüsü yaz
soru_en: What is the difference between an LLM workflow and an agent? Write a minimal agent loop and explain how it stops.
konu: yapay-zeka
zorluk: orta
onem: sart
tur: kod
dakika: 12
etiketler: ["ai","agents","tool-calling","workflow","typescript"]
kaynaklar: []
ilgili: ["ai-tool-calling","ai-context-management","ai-agent-guardrails-permissions","ai-multi-agent-when"]
sahip: w7
---
## Soru

Ekip “faturaları işleyen bir agent” istiyor. **Workflow ile agent arasındaki farkı** açıkla, hangisini seçeceğini söyle ve **en küçük agent döngüsünü** TypeScript ile yaz. Döngü hangi durumlarda durur?

Elinde `llm.chat({ messages, tools, signal })` var. `{ text, toolCalls, usage }` döndürüyor.

## İpuçları

1. Sıradaki adıma kim karar veriyor: senin kodun mu, model mi?
2. Adımları önceden yazabiliyorsan agent’a ihtiyacın var mı?
3. Döngünün gövdesi: modeli çağır, tool isterse çalıştır, sonucu mesajlara ekle, tekrarla.
4. “Model bitirdi” dışında en az üç durma koşulu düşün: adım, bütçe, süre.

## Kısa cevap

Workflow’da adımların sırasını kod belirler, agent’ta model her turda ne yapacağına kendisi karar verir. ==Adımları önceden yazabiliyorsan workflow yaz.== Agent, tool kullanan bir modelin döngüsüdür ve mutlaka adım, bütçe ve süre sınırı taşır.

## Cevap

### Fark kararı kimin verdiğinde

| | Workflow | Agent |
| --- | --- | --- |
| Sırayı belirleyen | Kod | Model |
| Öngörülebilirlik | Yüksek | Düşük |
| Maliyet ve gecikme | Sınırlı | Görevle büyür |
| Uygun iş | Adımları belli iş | Adım sayısı önceden bilinmeyen iş |

Fatura örneğinde adımlar bellidir: alanları çıkar, doğrula, tutarı siparişle karşılaştır, uyuşmuyorsa insana gönder. Bu bir **workflow**’dur. “Bu müşterinin ödemesi neden eşleşmiyor, araştır” ise agent işine benzer, çünkü bakılacak yer bulunan şeye göre değişir.

### Sık kullanılan workflow kalıpları

- **Zincirleme:** bir adımın çıktısı sonrakinin girdisi, arada kod kontrolü.
- **Yönlendirme:** girdiyi sınıflandır, uygun prompt’a ya da modele gönder.
- **Paralelleştirme:** bağımsız parçaları aynı anda çalıştır.
- **Orchestrator-workers:** bir model işi böler, diğerleri yapar.
- **Evaluator-optimizer:** biri üretir, diğeri eleştirir.

### En küçük agent döngüsü

```ts
type Ctx = { userId: string; signal: AbortSignal }

export async function runAgent(goal: string, ctx: Ctx, limits = { steps: 10, tokens: 100_000 }) {
  const messages: Message[] = [{ role: 'user', content: goal }]
  let tokens = 0

  for (let step = 0; step < limits.steps; step++) {
    const res = await llm.chat({ messages, tools: toolDefs, signal: ctx.signal })
    tokens += res.usage.inputTokens + res.usage.outputTokens
    messages.push({ role: 'assistant', content: res.text, toolCalls: res.toolCalls })

    if (res.toolCalls.length === 0) return { status: 'done', text: res.text }
    if (tokens > limits.tokens) return { status: 'budget_exceeded', messages }

    // model tek turda birden çok tool isteyebilir
    const results = await Promise.all(res.toolCalls.map((call) => runTool(call, ctx)))
    messages.push(...results)
  }
  return { status: 'step_limit', messages }
}

async function runTool(call: ToolCall, ctx: Ctx): Promise<Message> {
  const reply = (content: unknown, isError = false): Message =>
    ({ role: 'tool', toolCallId: call.id, content: JSON.stringify(content), isError })

  const tool = registry.get(call.name)
  if (!tool) return reply({ error: 'unknown tool' }, true)
  const args = tool.schema.safeParse(call.arguments)
  if (!args.success) return reply({ error: args.error.issues }, true)
  try {
    return reply(await tool.run(args.data, ctx))
  } catch {
    return reply({ error: 'tool failed, try another way or report it' }, true)
  }
}
```

### Koddaki kararlar

- **Hata modele geri döner.** Tool hatası döngüyü kırmaz. Model hatayı okur ve yolunu değiştirir.
- **Her tool çağrısına bir sonuç.** Modelin istediği her çağrının cevabı, kendi `id`’siyle sonraki turda gitmeli.
- **Sıralama.** Birbirine bağlı ya da veri değiştiren tool’ları `Promise.all` yerine sırayla çalıştır.
- **Kimlik `ctx`’ten gelir,** modelin yazdığı argümandan değil.

### Nerede durur?

1. Model artık tool istemiyor.
2. Adım sınırı doldu.
3. Token ya da para bütçesi bitti.
4. Süre doldu ya da kullanıcı iptal etti (`signal`).
5. İnsan onayı gerekiyor: durumu kaydet, onay gelince sürdür.

==Sınıra takılan agent yarım işi “bitti” diye sunmamalı, durumu açıkça döndürmeli.==

## Aklında kalsın

- Workflow’da sırayı kod, agent’ta model belirler.
- En basit çözümle başla, ölçülen bir kazanç varsa karmaşıklaştır.
- Agent, tool kullanan bir modelin sınırlı döngüsüdür.
- Hatalar adım adım birikir, bu yüzden sınır ve test şart.

## Tuzaklar

- Adımları belli bir iş için agent kurmak.
- Yalnızca “model bitti desin” koşuluna güvenmek.
- Tool hatasında tüm çalışmayı düşürmek.

## Devamı sorulabilir

- Agent aynı tool’u aynı argümanla tekrar tekrar çağırırsa ne yaparsın?
- Uzun süren bir agent’ı sunucu yeniden başladığında nasıl sürdürürsün?

## Kaynaklar

- [Anthropic: Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- [Claude Docs: Parallel tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use)
