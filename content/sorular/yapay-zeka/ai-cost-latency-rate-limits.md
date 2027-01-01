---
id: ai-cost-latency-rate-limits
baslik: LLM özelliğin pahalı, yavaş ve 429 alıyor: neyi ölçer, neyi değiştirirsin?
soru_en: The monthly LLM bill tripled, p95 latency is 9 seconds and you get 429s at peak. What do you measure, and which levers do you pull, in what order?
konu: yapay-zeka
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 8
etiketler: ["ai","maliyet","latency","rate-limit","cache","performans","bullmq"]
kaynaklar: ["ios:ai-cost-latency-rate-limits"]
ilgili: ["ai-prompt-caching","ai-context-management","ai-observability","ai-evals-testing"]
sahip: w7
---
## Soru

LLM ile çalışan özet özelliğin çok kullanılıyor. Aylık fatura üç katına çıktı, p95 gecikme 9 saniye ve yoğun saatte sağlayıcıdan **429** geliyor.

**Neyi ölçersin, hangi önlemleri hangi sırayla alırsın?**

## İpuçları

1. Maliyeti ve gecikmeyi çoğunlukla token’lar belirler. Hangi token daha yavaş üretilir?
2. Algılanan gecikme ile toplam gecikme farklı. Streaming hangisini düşürür?
3. Aynı özet iki kez servis edilebilir mi? Cache anahtarında ne olmalı?
4. Sıra: ölç, prompt’u kısalt, çıktıyı sınırla, sonucu sakla, küçük modele yönlendir, stream et, 429 için kuyruk kur.

## Kısa cevap

Önce istek başına token, ilk token süresi ve maliyeti ölçerim. Sonra token’ı azaltır, sonucu saklar, kolay işi küçük modele yönlendirir ve trafiği kuyrukla düzleştiririm. ==Streaming cevabı hızlandırmaz, yalnızca daha erken başlatır.==

## Cevap

### Kaba model

```text
maliyet  ≈ giriş token × giriş fiyatı + çıkış token × çıkış fiyatı
gecikme  ≈ TTFT + çıkış token × token başına süre
```

TTFT, ilk token’a kadar geçen süredir. Çıkış token’ları sırayla üretildiğinden uzun cevap hem yavaş hem genellikle pahalıdır.

### Önce ölç

İstek başına: giriş ve çıkış token’ı, model, TTFT, toplam süre, cache isabeti, maliyet, hangi özellik ve müşteri. Faturanın çoğu genelde birkaç çağrı noktasından ya da dev bir prompt’tan çıkar.

### Kaliteyi bozmayan önlemler

1. **Prompt’u kısalt.** Tekrarlı talimatı sil, bütün doküman yerine ilgili parçayı gönder, sohbet geçmişini sınırla.
2. **Çıktıyı sınırla.** “5 madde” iste ve token üst sınırı koy.
3. **Sonucu sakla.** Aynı dokümanın özeti herkes için aynıysa bir kez üret:

```ts
const key = createHash('sha256')
  .update(JSON.stringify([tenantId, PROMPT_VERSION, MODEL, normalize(text)]))
  .digest('hex')
```

Prompt ya da model değişince anahtar da değişir, eski özet kendiliğinden devre dışı kalır. `tenantId` bir müşterinin verisinin diğerine gitmesini önler.

4. **Prompt caching.** Uzun ve sabit kısmı başa koy, sağlayıcı o kısmı daha ucuza ve hızlı işlesin.
5. **Stream et.** Toplam süre aynı kalır, kullanıcı ilk kelimeyi erken görür.
6. **Önceden üret.** Özeti sayfa açılınca değil, doküman yüklenince arka plan işinde hazırla.

### Kaliteyi riske atan önlemler

- **Küçük modele yönlendirme:** kolay girdiyi ucuz modele ver.
- **Semantic cache:** benzer soruya saklı cevabı döndürür. “İptal ederim” ile “iptal edemem” benzer görünebilir.

==Bu ikisini yalnız eval sonucu iyiyse aç.==

### 429 gelince

- Jitter’lı exponential backoff kullan, `Retry-After`’a uy.
- Beklemesi sorun olmayan işi sınırlı eşzamanlılıkla çalışan kuyruğa al. Bazı sağlayıcılar böyle işler için daha ucuz bir toplu (batch) API sunar.
- Kendi **kullanıcı başına kotanı** koy ki tek kullanıcı ortak limiti tüketmesin.

## Aklında kalsın

- Önce token ve TTFT ölç.
- Çıkış token’ı gecikmenin ana kaynağı.
- Cache anahtarı: girdi, prompt sürümü, model, tenant.
- 429 için backoff, kuyruk ve kullanıcı kotası.

## Tuzaklar

- Eval olmadan semantic cache açmak.
- “Streaming üretimi hızlandırır” demek.
- Anahtara prompt sürümünü koymayıp eski cevabı servis etmek.

## Devamı sorulabilir

- Müşteri başına LLM maliyetini nasıl hesaplarsın?

## Kaynaklar

- [Claude Docs: Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
