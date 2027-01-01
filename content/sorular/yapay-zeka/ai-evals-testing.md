---
id: ai-evals-testing
baslik: LLM kullanan bir özelliği nasıl test eder ve kötüleşmediğini nasıl kanıtlarsın?
soru_en: A teammate wants to change the prompt and switch to a cheaper model. How do you know it did not get worse, given the output is not deterministic?
konu: yapay-zeka
zorluk: orta
onem: sart
tur: kavram
dakika: 7
etiketler: ["ai","evals","test","golden-set","llm-as-judge","ci"]
kaynaklar: ["ios:ai-evals-testing"]
ilgili: ["ai-evals-ci-agents","ai-structured-output-zod","ai-observability"]
sahip: w7
---
## Soru

Ekip arkadaşın bilet özeti özelliğinde prompt’u değiştirip daha ucuz bir modele geçmek istiyor. **Kötüleşmediğini nereden bileceksin?** Çıktısı her seferinde değişen bir özelliği nasıl test edersin?

## İpuçları

1. Deterministik olan kısmı (ayrıştırma, tool akışı, prompt kurma) model kalitesinden ayır.
2. Eski ve yeni sürümü hangi girdiler üzerinde karşılaştırırsın?
3. Bazı özellikleri kod kontrol eder, bazıları için değerlendirici gerekir. O değerlendiriciye neden güveniyorsun?
4. Sıra: sahte LLM ile unit test, golden set, kod kontrolleri ve LLM-as-judge, CI’da eski ile yeniyi karşılaştırma, canlı izleme.

## Kısa cevap

Kendi kodumu sahte bir LLM ile normal testlerle sınarım. Model davranışını ise gerçek örneklerden kurduğum sabit bir sette ölçer, eski ve yeni sürümü yan yana koyarım. ==Prompt da koddur, regresyon testi olmadan değişmez.==

## Cevap

### 1. Deterministik kısım: normal testler

LLM istemcisini sahtesiyle değiştir ve sana ait her şeyi test et: prompt kurma, şema doğrulama ve onarım, tool akışı, stream ve iptal, hata yolları, 429 sonrası yeniden deneme. Bunlar her commit’te çalışır.

### 2. Golden set

Golden set, beklentisi yazılmış sabit girdi listesidir.

- Gerçek ve anonimleştirilmiş girdilerden kur. Başlangıç için gerçek hatalardan seçilmiş 20–50 örnek yeter, sonra büyüt.
- Sınır durumlarını ve geçmiş hataları ekle.
- Her örneğe beklenti yaz: geçmesi gereken bilgi, kategori, kaynak doküman.
- Repoda sürümle.

### 3. Değerlendiriciler, ucuzdan pahalıya

- **Kod:** şema geçerli mi, uzunluk sınırında mı, zorunlu bilgi var mı, kaynak numarası doğru mu?
- **LLM-as-judge:** bir modelin başka bir çıktıyı dar bir soruyla puanlaması. Örnek: “Özet müşterinin istediği işlemi söylüyor mu? evet/hayır”. ==Önce insan etiketleriyle karşılaştır, uyuşmuyorsa ona güvenme.==
- **İnsan:** riskli değişikliklerde küçük bir örneklem.

```ts
import { expect, test } from 'vitest'
import { golden } from './golden'

test.each(golden)('özet istenen işlemi koruyor: $id', async ({ input, mustMention }) => {
  const out = await summarize(input)
  expect(SummarySchema.safeParse(out).success).toBe(true)
  for (const fact of mustMention) expect(out.text.toLowerCase()).toContain(fact)
})
```

### 4. Karşılaştır ve kapı koy

Eski ve yeni sürümü aynı sette çalıştır. Kategori başına geçme oranına, maliyete ve gecikmeye bak. Çıktı oynaksa her girdiyi birkaç kez çalıştır.

CI’da prompt, model, arama ya da şema değişince bu seti koştur. Puan eşiğin altına inerse ya da “mutlaka geçmeli” örneklerden biri düşerse build kırılsın.

### 5. Yayından sonra

Kademeli aç, eski sürüme dönüş yolunu açık tut. Kullanıcı geri bildirimini, doğrulama hatasını ve “bilmiyorum” oranını izle. Canlıda çıkan her hata golden set’e yeni bir satır olur.

## Aklında kalsın

- Kendi kodun için unit test, model için istatistiksel eval.
- Set gerçek girdilerden ve geçmiş hatalardan oluşur.
- Önce kod kontrolü, sonra kalibre edilmiş LLM-as-judge.
- Aynı sette eski ile yeniyi karşılaştır.

## Tuzaklar

- “Birkaç prompt denedim, iyi görünüyordu.”
- İnsanla karşılaştırılmamış bir LLM hakeme güvenmek.
- Ham model metnine snapshot testi yazmak.

## Devamı sorulabilir

- Kaç örnek yeterli?
- RAG’de arama adımını nasıl ölçersin?

## Kaynaklar

- [Anthropic: Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
