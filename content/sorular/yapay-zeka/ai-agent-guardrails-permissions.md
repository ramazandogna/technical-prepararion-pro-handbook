---
id: ai-agent-guardrails-permissions
baslik: Üretimde iş yapan bir agent’ın yetkilerini ve guardrail’lerini nasıl tasarlarsın?
soru_en: An agent will issue refunds and update customer records in production. How do you design its permissions, approvals and guardrails?
konu: yapay-zeka
zorluk: zor
onem: sart
tur: tasarim
dakika: 12
etiketler: ["ai","agents","guvenlik","guardrails","authorization","owasp"]
kaynaklar: []
ilgili: ["ai-prompt-injection-data-leak","ai-tool-calling","ai-mcp-server-security","ai-agent-loop-workflow"]
sahip: w7
---
## Soru

Destek agent’ı artık iade yapacak ve müşteri kaydını güncelleyecek. **Yetkilerini, onay akışını ve guardrail’lerini tasarla.** “Prompt’a kurallarını yazdık” cevabı neden yetmez?

## İpuçları

1. Agent kimin kimliğiyle çalışıyor: kendi servis hesabı mı, kullanıcı mı?
2. Bütün işlemler aynı riskte mi? Geri alınabilirlik ve tutar için üç kademe düşün.
3. Hangi kural prompt’ta, hangisi kodda durmalı?
4. Yanlış giderse: kim ne yapmış görebiliyor musun, durdurabiliyor musun, geri alabiliyor musun?

## Kısa cevap

Agent kullanıcının yetkisini aşamayan kısa ömürlü bir kimlikle çalışır ve tool’ları dardır. İşlemleri riske göre ayırırım: okuma otomatik, küçük ve geri alınabilir işlem limitli, riskli işlem insan onaylı. ==Prompt davranışı yönlendirir, sınırı kod koyar.==

## Cevap

### Prompt neden sınır değildir?

Model talimatı çoğu zaman uygular, her zaman değil. Okuduğu bir bilet ona başka bir talimat da verebilir. Kesin olması gereken her kural, modelin dışında çalışan kodda durmalıdır.

### 1. Kimlik

- Agent’a herkesin verisini gören bir servis hesabı verme.
- İşlemi başlatan kullanıcıyla sınırlı, kısa ömürlü ve dar kapsamlı bir token kullan.
- Kayıtta iki kimlik de görünsün: hangi kullanıcı adına, hangi agent çalışması.

### 2. Risk kademeleri

| İşlem | Karar |
| --- | --- |
| Sipariş görüntüleme | Otomatik |
| 50 € altı iade, günlük limit içinde | Otomatik, kaydedilir |
| 50 € üstü iade, adres değişikliği | İnsan onayı |
| Hesap silme, toplu işlem | Agent’a tool olarak hiç verilmez |

Tutarlar örnektir, iş birimiyle belirlersin.

### 3. Politika kodda

```ts
type Decision = { kind: 'allow' } | { kind: 'approve'; reason: string } | { kind: 'deny'; reason: string }

export async function decideRefund(args: { orderId: string; amount: number }, ctx: Ctx): Promise<Decision> {
  const order = await orders.findOwned(args.orderId, ctx.customerId) // sahiplik sorguda
  if (!order) return { kind: 'deny', reason: 'order not found for this customer' }
  if (args.amount > order.refundable) return { kind: 'deny', reason: 'amount exceeds refundable total' }
  const today = await refunds.sumToday(ctx.customerId)
  if (args.amount > 50 || today + args.amount > 100) return { kind: 'approve', reason: 'over automatic limit' }
  return { kind: 'allow' }
}
```

Reddetme nedeni modele döner, böylece kullanıcıya doğru açıklamayı yapar. İade çağrısı ayrıca idempotency key taşır: agent adımı tekrarlarsa para iki kez gitmez.

### 4. İyi bir onay ekranı

Onaylayan kişi **çalışacak işlemin kendisini** görmeli: “#123 siparişine 80 € iade”. Modelin yazdığı özet yeterli değildir. Onay o argümanlara bağlanmalı. Argüman değişirse onay geçersiz olur. Çok sık onay istersen insanlar okumadan basar, bu yüzden düşük riskli işlemi otomatikleştir.

### 5. Çevresel sınırlar

- Adım, süre, token ve para bütçesi.
- Kod çalıştırıyorsa sandbox ve dışarıya izinli ağ listesi.
- Girdi ve çıktı filtreleri: kişisel veri maskeleme, yasak içerik. Yardımcı kattır, tek savunma değildir.
- Her tool çağrısı için değiştirilemez kayıt, anında kapatma anahtarı, geri alma yolu.

### OWASP ile eşle

OWASP’ın 2026 agentic listesinden bu tasarımın karşıladıkları: Agent Goal Hijack (ASI01), Tool Misuse and Exploitation (ASI02), Identity and Privilege Abuse (ASI03), Human-Agent Trust Exploitation (ASI09).

## Aklında kalsın

- Agent, adına çalıştığı kullanıcıdan fazlasını yapamaz.
- Karar riske ve geri alınabilirliğe göre: otomatik, onaylı, yasak.
- Kesin kural kodda, tarz ve ton prompt’ta.
- Kayıt, kapatma anahtarı ve geri alma yolu baştan tasarlanır.

## Tuzaklar

- Her şeye onay isteyip onayı anlamsızlaştırmak.
- Onay ekranında gerçek argümanlar yerine model özetini göstermek.
- İkinci bir modeli tek güvenlik katmanı yapmak.

## Devamı sorulabilir

- Onay iki saat sonra gelirse agent’ın durumunu nerede tutarsın?
- Bu politikayı nasıl test edersin?

## Kaynaklar

- [OWASP Top 10 for Agentic Applications 2026](https://genai.owasp.org/ai-security-initiative/top-10-for-agentic-applications/)
- [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/)
- [Anthropic: Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
