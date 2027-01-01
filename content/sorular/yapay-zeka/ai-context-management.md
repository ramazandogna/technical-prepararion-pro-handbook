---
id: ai-context-management
baslik: Uzun çalışan bir agent’ta context window dolunca ne yaparsın?
soru_en: Your coding agent works well for ten minutes and then starts forgetting decisions and repeating steps. What is happening, and how do you manage its context?
konu: yapay-zeka
zorluk: orta
onem: sart
tur: kavram
dakika: 8
etiketler: ["ai","agents","context-window","compaction","memory"]
kaynaklar: []
ilgili: ["ai-prompt-caching","ai-agent-loop-workflow","ai-multi-agent-when","ai-cost-latency-rate-limits"]
sahip: w7
---
## Soru

Agent’ın ilk on dakika iyi çalışıyor. Sonra alınan kararları unutuyor, aynı dosyayı tekrar okuyor, maliyeti artıyor. Model 1 milyon token bağlam destekliyor, yani sınıra daha gelmedin.

**Ne oluyor ve bağlamı nasıl yönetirsin?**

## İpuçları

1. Döngünün her turunda modele ne gönderiliyor? Yirminci turda o liste neye benzer?
2. Sığması ile iyi kullanılması aynı şey mi?
3. Mesajların çoğunu ne kaplıyor: kullanıcı metni mi, tool çıktıları mı?
4. Dört araç: eski tool çıktısını sil, özetle, dışarıya not al, alt agent’a devret.

## Kısa cevap

Her turda bütün geçmiş yeniden gönderilir ve bağlam büyüdükçe modelin içindeki bilgiyi bulma başarısı düşer. ==Büyük pencere bütçedir, hedef değildir.== Tool çıktılarını küçültür, eskileri siler, sınıra yaklaşınca özetler, kalıcı kararları bağlam dışında bir dosyada tutarım.

## Cevap

### Neden bozuluyor?

LLM API’si genellikle durumsuzdur: agent her turda önceki mesajları ve tool sonuçlarını tekrar gönderir. Bağlam uzadıkça modelin oradaki bilgiyi doğru hatırlama becerisi azalır. Buna **context rot** denir, modeller arasında derecesi değişir ama hepsinde görülür.

Amaç, istenen davranışı sağlayan **en küçük ve en değerli token kümesini** tutmaktır.

### 1. Girerken küçült

- Tool çıktısına sayfalama, filtre ve üst sınır koy. 4.000 satırlık log yerine eşleşen 30 satırı ver.
- Her şeyi baştan yükleme. Dosya yolu, id ya da link ver, model gerekeni tool ile açsın (**just-in-time**).

### 2. Eskiyeni sil

Otuz tur önceki ham dosya içeriği artık gerekmez. Tool çağrısının kaydını bırak, içeriğini kısalt:

```ts
function clearOldToolResults(messages: Message[], keepLast = 5): Message[] {
  const toolIdx = messages.flatMap((m, i) => (m.role === 'tool' ? [i] : []))
  const stale = new Set(toolIdx.slice(0, -keepLast))
  return messages.map((m, i) =>
    stale.has(i) ? { ...m, content: '[cleared: call the tool again if needed]' } : m,
  )
}
```

Mesajı tümden silme. Çoğu API her tool çağrısının bir sonucu olmasını bekler.

### 3. Özetle (compaction)

Pencere dolmaya yaklaşınca geçmişi özetleyip özetle devam et. Özette şunlar kalmalı: hedef, alınan kararlar ve nedenleri, açık hatalar, değişen dosyalar, sıradaki adım. Önce hiçbir önemli şeyi kaçırmayan bir özet hedefle, sonra kısalt.

### 4. Dışarıya not al

Kararları ve yapılacakları `NOTES.md` gibi bir dosyaya yazdır, yeni pencerede geri okut. ==Özet kayıplıdır, dosya değildir.==

### 5. Alt agent’a devret

Geniş bir aramayı temiz bağlamlı bir alt agent yapar, ana agent’a yalnızca kısa bir sonuç döner. Bedeli daha çok toplam token’dır.

### Cache ile çelişki

Geçmişi her turda değiştirmek prompt cache’i bozar. Temizliği her turda değil, bir eşik aşılınca **toplu** yap.

## Aklında kalsın

- Sığması, iyi kullanılması demek değil.
- En büyük kazanç tool çıktılarını küçültmekte.
- Özet kararları ve nedenlerini taşımalı.
- Kalıcı bilgi bağlamda değil dosyada durur.

## Tuzaklar

- “Daha büyük pencereli modele geçelim” ile yetinmek.
- Özetleyince hedefi ya da kısıtları kaybetmek.
- Her turda geçmişi değiştirip cache’i boşa düşürmek.

## Devamı sorulabilir

- Özetin iyi olduğunu nasıl ölçersin?
- Kullanıcılar arası kalıcı hafızada hangi güvenlik riskleri doğar?

## Kaynaklar

- [Anthropic: Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- [Anthropic: Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)
