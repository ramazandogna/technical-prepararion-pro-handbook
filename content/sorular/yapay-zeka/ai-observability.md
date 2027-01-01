---
id: ai-observability
baslik: Asistan dün yanlış cevap verdi: araştırmak için neyi kaydetmiş olmalıydın?
soru_en: A customer says the assistant gave a wrong answer yesterday afternoon. What would you need to have logged to investigate it, and what goes on a dashboard?
konu: yapay-zeka
zorluk: orta
onem: ek
tur: kavram
dakika: 5
etiketler: ["ai","observability","opentelemetry","logging","tracing","metrik"]
kaynaklar: ["ios:ai-observability"]
ilgili: ["ai-evals-testing","ai-cost-latency-rate-limits","ai-prompt-caching"]
sahip: w7
---
## Soru

Müşteri diyor ki: *“Asistan dün öğleden sonra yanlış cevap verdi.”*

Araştırabilmek için **neyi kaydetmiş ve ölçmüş** olman gerekirdi? Dashboard’a ne koyarsın?

## İpuçları

1. Tek bir kötü cevabı açıklamak için hangi girdiler gerekir?
2. Her metriği AI’a özgü hangi boyutlarla kırarsın?
3. Prompt’ta kullanıcı verisi var. Bu, log tutma biçimini nasıl değiştirir?
4. İstek başına bir trace düşün: arama, model ve tool adımları.

## Kısa cevap

İstek başına tek bir trace tutarım: bulunan parçalar, prompt sürümü, model, token’lar, tool çağrıları ve bitiş nedeni. ==Her cevap, trace id’sinden yeniden kurulabilmeli.== Kişisel veriyi maskeler, metrikleri prompt sürümü ve modele göre kırarım.

## Cevap

### İstek başına bir trace

Trace, bir isteğin geçtiği adımların zaman sıralı kaydıdır, her adıma span denir.

```text
trace 7f3a  "İade süresi kaç gün?"                       2,9 s
 ├─ retrieval   tenant=42  chunks=[881, 102, 977]        120 ms
 ├─ llm         model=…  prompt=v14  in=3.120 out=210    2,6 s
 │              ttft=480 ms  finish=stop
 ├─ tool        getOrder  status=ok                      90 ms
 └─ sonuç       doğrulama=geçti  geri bildirim=olumsuz
```

Bu kayıtla isteği yeniden çalıştırır ve suçluyu ayırırsın:

- **Yanlış parça geldi:** arama sorunu.
- **Doğru parça geldi, cevap yanlış:** prompt ya da model sorunu.
- **`finish=length`:** cevap yarıda kesilmiş.
- **Tool hata döndü:** entegrasyon sorunu.

OpenTelemetry’nin üretken AI için adlandırma kuralları var ve bunlar artık ayrı bir repoda geliştiriliyor. Kendi alan adını uydurmadan önce oraya bak.

### Dashboard

- Günlük maliyet: özellik ve müşteri başına.
- p50 ve p95 TTFT, toplam gecikme.
- Sağlayıcı hatası, 429 ve retry oranı.
- Doğrulama hatası, “bilmiyorum” ve yarıda kesilme oranı.
- Prompt sürümüne göre olumsuz geri bildirim.
- Cache’ten okunan token oranı.

### Alarm

Maliyet sıçraması, 429 artışı, doğrulama hatası sıçraması, gecikme hedefinin aşılması.

### Gizlilik

- Kaydetmeden önce kişisel veriyi maskele.
- Tam metni yalnız gerektiği yerde, kısa süreyle ve sınırlı erişimle tut.
- Metriklere içerik koyma.

==Prompt log’u da müşteri verisidir, aynı silme kuralına tabidir.==

## Aklında kalsın

- İstek başına trace: arama, model, tool, sonuç.
- Prompt sürümü olmadan gerileme bir değişikliğe bağlanamaz.
- Maliyet, TTFT, hata ve geri bildirim yan yana.
- Maskeleme ve kısa saklama süresi.

## Tuzaklar

- Kişisel veri içeren tam prompt’u süresiz saklamak.
- Prompt sürümünü kaydetmemek.

## Devamı sorulabilir

- Kullanıcı hiç geri bildirim vermezse kalite düşüşünü nasıl yakalarsın?

## Kaynaklar

- [OpenTelemetry: GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai)
