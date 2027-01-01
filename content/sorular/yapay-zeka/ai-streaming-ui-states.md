---
id: ai-streaming-ui-states
baslik: Tool kullanan bir AI sohbetinin arayüzünde hangi durumları gösterirsin?
soru_en: Build the chat UI for an assistant that streams text, calls tools and sometimes needs approval. Which states do you model and what usually goes wrong?
konu: yapay-zeka
zorluk: orta
onem: iyi
tur: kod
dakika: 12
etiketler: ["ai","streaming","react","ai-sdk","ui","erisilebilirlik","tool-calling"]
kaynaklar: []
ilgili: ["ai-streaming-endpoint-to-ui","ai-agent-guardrails-permissions","ai-debug-stream-leak-vue"]
sahip: w7
---
## Soru

Asistan metni akıtıyor, sipariş arıyor ve iptal etmeden önce onay istiyor. Bu sohbetin **arayüzünü** tasarla.

Hangi durumları modellersin? Mesajı tek bir `string` olarak tutmak neden yetmez? Akan metinde en sık ne bozulur?

## İpuçları

1. Bir cevap içinde metin, tool çağrısı, yine metin olabilir. Tek string bunu taşır mı?
2. Tool çağrısının yaşam döngüsünü say: girdi yazılıyor, çalışıyor, onay bekliyor, bitti, hata, reddedildi.
3. Kullanıcı yukarı kaydırıp eski mesajı okurken yeni token gelirse ne olmalı?
4. Ekran okuyucu her token’da konuşursa ne olur?

## Kısa cevap

Mesajı sıralı **parçalardan** oluşan bir dizi olarak tutar, her parçayı kendi durumuna göre çizerim. ==Kullanıcı her an şunu bilmeli: çalışıyor mu, benden bir şey mi bekliyor, bitti mi, koptu mu?== Kaydırmayı ve ekran okuyucuyu akışa karşı korurum.

## Cevap

### Mesaj parçalardan oluşur

Vercel AI SDK bu modeli kullanır. Kendi protokolünü yazsan da aynı yapı işe yarar:

```tsx
function AssistantMessage({ message, onApproval }: Props) {
  return message.parts.map((part, i) => {
    if (part.type === 'text') return <Markdown key={i} text={part.text} />
    if (part.type !== 'tool-cancelOrder') return null

    switch (part.state) {
      case 'input-streaming':
      case 'input-available':
        return <Status key={i}>Sipariş hazırlanıyor…</Status>
      case 'approval-requested':
        return (
          <Confirm
            key={i}
            text={`#${part.input.orderId} numaralı sipariş iptal edilsin mi?`}
            onYes={() => onApproval({ id: part.approval.id, approved: true })}
            onNo={() => onApproval({ id: part.approval.id, approved: false })}
          />
        )
      case 'approval-responded':
        return <Status key={i}>Cevabın iletildi…</Status>
      case 'output-available':
        return <Status key={i}>İptal edildi</Status>
      case 'output-denied':
        return <Status key={i}>İptal edilmedi</Status>
      case 'output-error':
        return <ErrorNote key={i}>{part.errorText}</ErrorNote>
    }
  })
}
```

`onApproval` olarak `useChat`’in `addToolApprovalResponse` fonksiyonunu verirsin. ==Arayüzdeki onay yalnızca bir istektir, sunucu onu ve yetkiyi yeniden doğrular.==

### Mesajın genel durumu

`gönderildi → akıyor → bitti | durduruldu | hata`

- **Gönderildi:** ilk token gelene kadar bir gösterge.
- **Durduruldu:** yarım metni silme, “durduruldu” diye işaretle ve yeniden üretme seçeneği ver.
- **Hata:** gelen kısmı koru, yeniden dene butonu koy.

### En sık bozulanlar

1. **Yarım Markdown.** `**kalın` henüz kapanmamıştır, kod bloğu da öyle. Yarım girdiye dayanıklı bir parser kullan ve çıktıyı temizle.
2. **Her token’da render.** Saniyede onlarca güncelleme uzun sohbeti yavaşlatır. Token’ları biriktirip kare başına bir kez yaz, biten mesajları `memo` ile sabitle.
3. **Kaydırmayı çalmak.** Yalnız kullanıcı zaten en alttaysa aşağı kaydır:

```ts
const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80
if (nearBottom) el.scrollTop = el.scrollHeight
```

4. **Ekran okuyucu gürültüsü.** Akan metni doğrudan `aria-live` bölgesine koyma. Ayrı bir bölgede yalnız “Yanıt yazılıyor” ve “Yanıt hazır” de.
5. **Kaybolan odak.** Onay kutusu gelince odağı zorla taşıma, varlığını duyur ve klavyeyle ulaşılır yap.

### Durdur butonu

Akış süresince Gönder’in yerini Durdur alır. Sayfa yenilenince süren akışa yeniden bağlanan bir yapı kurduysan, bağlantının kapanması üretimi durdurmaz. O durumda Durdur ayrı bir endpoint çağırmalıdır.

## Aklında kalsın

- Mesaj string değil, parça dizisi.
- Her tool parçasının kendi durumu var, onay ve ret dahil.
- Yarım metni koru, kopmayı gizleme.
- Kaydırma ve ekran okuyucu kullanıcıya ait.

## Tuzaklar

- Yalnız `isLoading` ile yetinmek.
- Onayı yalnızca istemcide denetlemek.
- Akan Markdown’ı temizlemeden HTML olarak basmak.

## Devamı sorulabilir

- Sayfa yenilenince süren cevaba nasıl geri bağlanırsın?
- Bu bileşeni gerçek modele gitmeden nasıl test edersin?

## Kaynaklar

- [AI SDK: Chatbot tool usage](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-tool-usage)
- [AI SDK: Chatbot resume streams](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-resume-streams)
- [MDN: ARIA live regions](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions)
