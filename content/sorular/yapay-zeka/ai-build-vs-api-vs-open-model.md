---
id: ai-build-vs-api-vs-open-model
baslik: Hazır API mi, kendi sunucunda açık model mi, fine-tuning mi? Nasıl karar verirsin?
soru_en: The CTO asks whether you should self-host an open-weight model or fine-tune, citing cost and a large customer's data-residency requirement. How do you decide?
konu: yapay-zeka
zorluk: zor
onem: iyi
tur: karsilastirma
dakika: 8
etiketler: ["ai","open-weight","fine-tuning","self-hosting","mimari","veri-yerlesimi"]
kaynaklar: ["ios:ai-build-vs-api-vs-open-model"]
ilgili: ["ai-rag-system-design","ai-evals-testing","ai-cost-latency-rate-limits"]
sahip: w7
---
## Soru

AI özelliğin hazır bir model API’siyle çalışıyor. CTO, maliyeti ve büyük bir müşterinin “veri ülke dışına çıkmasın” şartını öne sürüyor ve soruyor: **open-weight bir modeli kendimiz mi barındıralım, fine-tuning mi yapalım?**

Nasıl karar verirsin?

## İpuçları

1. Seçenekleri değil, önce ölçütleri yaz.
2. Kendin barındırırsan maliyet yalnızca GPU saati mi? Ekip başka neyi üstlenir?
3. Fine-tuning davranışı mı öğretir, güncel bilgiyi mi?
4. Veri yerleşimi şartını sağlamanın daha ucuz bir yolu var mı?

## Kısa cevap

Kendi eval setimde kalite, kendi hacmimde maliyet, gecikme, veri şartı ve ekip kapasitesiyle karar veririm. ==Varsayılan, ince bir arayüzün arkasındaki hazır API’dir.== Kendi sunucuma ancak ölçülmüş bir kısıt ya da sözleşme zorlarsa geçerim.

## Cevap

### Karşılaştırma

Open-weight, ağırlıkları indirilebilen ve kendi donanımında çalıştırabildiğin modeldir.

| | Hazır API | Kendin barındırdığın model | Fine-tuning |
| --- | --- | --- | --- |
| Kalite | Genelde en güçlü genel modeller | Değişir, dar işte çoğu zaman yeterli | Biçim, üslup ve dar işi iyileştirir |
| Maliyet | Token başına | GPU, boş kapasite, nöbet | Eğitim, eval ve barındırma |
| Veri kontrolü | Sözleşme ve bölge | Tam | Çalıştığı yere bağlı |
| Yayına çıkış | En hızlı | En yavaş | Orta |

### CTO’nun iki gerekçesi

**Maliyet.** Kendi GPU’n yüksek ve **düzenli** hacimde kazandırır, boşta durduğu saatte de para yazar. Kabaca hesap:

```text
API maliyeti    = aylık token × token fiyatı
Kendi maliyetin = GPU saat ücreti × 730 × kopya sayısı + mühendis zamanı
```

Ölçekleme, model güncelleme, içerik güvenliği ve gece nöbeti artık senindir. Küçük ekipte asıl maliyet budur.

**Veri yerleşimi.** Kendin barındırmadan önce sağlayıcının ve bulut platformlarının bölgesel dağıtım ve kurumsal veri koşullarına bak. Şart çoğu zaman burada karşılanır. Sözleşmedeki ifadeyi hukukla doğrula: “saklama” ile “işleme” farklı şartlardır.

### Fine-tuning ne zaman?

==Fine-tuning davranış öğretir, RAG bilgi getirir.== Biçim, üslup ya da kendi etiketlerinle sınıflandırma için uygundur, küçük bir modeli dar bir işte büyüğün düzeyine yaklaştırabilir. Her hafta değişen fiyat listesini öğretmek için yanlış araçtır. Önce prompt, örnek ve RAG’i dene.

### Önerin

1. Modeli küçük bir arayüzün arkasına al:

```ts
interface LlmProvider {
  generate(req: { messages: Message[]; schema?: object; signal?: AbortSignal }): Promise<Generation>
  embed(texts: string[]): Promise<number[][]>
}
```

2. Eval setini iki üç adayda çalıştır. Aralarında yönetilen bir serviste çalışan open-weight model de olsun.
3. Maliyeti beklenen hacimle hesapla.
4. Şartı olan müşteriye bölgesel dağıtım öner.
5. Hacim ya da sözleşme gerektirirse kararı yeniden aç.

Arayüz geçişi ucuzlatır ama bedava yapmaz: her modelde prompt’u ve eval’i yeniden gözden geçirirsin.

## Aklında kalsın

- Önce ölçüt, sonra seçenek.
- Kendi barındırmanın maliyetinde boş GPU ve nöbet de var.
- Veri yerleşimi çoğu zaman bölgesel API ile çözülür.
- Davranış için fine-tuning, bilgi için RAG.

## Tuzaklar

- “Açık model bedava.”
- Sık değişen bilgiyi fine-tuning ile öğretmek.
- Kararı genel benchmark tablosuyla vermek.

## Devamı sorulabilir

- Sağlayıcı arayüzün tool calling ve streaming’i nasıl taşırdı?
