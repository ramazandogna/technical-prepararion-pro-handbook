---
id: ai-structured-output-zod
baslik: LLM’den güvenilir yapılandırılmış veri nasıl alırsın? Zod ile doğrula
soru_en: Your app extracts job posting fields with an LLM, but sometimes the model returns prose, missing fields or salaryMin greater than salaryMax. Design and code a reliable extraction function in TypeScript.
konu: yapay-zeka
zorluk: orta
onem: sart
tur: kod
dakika: 15
etiketler: ["ai","structured-output","zod","typescript","json-schema","validation"]
kaynaklar: ["ios:ai-structured-output-zod"]
ilgili: ["ai-tool-calling","ai-evals-testing","ai-observability"]
sahip: w7
---
## Soru

Uygulaman iş ilanlarından LLM ile `{ title, salaryMin, salaryMax, currency, remote, skills[] }` çıkarıyor. Model bazen düz metin dönüyor, bazen alan eksik oluyor, bazen de `salaryMin > salaryMax` geliyor.

TypeScript ile **güvenilir bir çıkarma fonksiyonu** tasarla ve yaz. `llm.complete({ messages, responseFormat? })` string döndürüyor.

## İpuçları

1. Sağlayıcı JSON modu sunsa bile doğrulamayı atlar mıydın?
2. Tek bir şema sana hem TypeScript tipini, hem istekteki JSON Schema’yı, hem de çalışma zamanı kontrolünü verebilir.
3. `salaryMin <= salaryMax` gibi alanlar arası kural sağlayıcı şemasında ifade edilemez. Nereye yazarsın?
4. İskelet: `safeParse`, başarısızsa hataları prompt’a ekleyip bir kez daha dene, sonra tipli hata döndür.

## Kısa cevap

Çıktıyı sağlayıcının şema desteğiyle kısıtlarım, sonra dışarıdan gelen veri gibi zod ile doğrularım. ==Şema biçimi garanti eder, doğruluğu garanti etmez.== Hata olursa zod mesajlarıyla sınırlı sayıda yeniden dener, sonra tipli bir hata döndürürüm.

## Cevap

### Şema desteği varken neden hâlâ doğrularsın?

- Biçim doğru olsa da **değer yanlış** olabilir.
- Sağlayıcılar JSON Schema’nın her anahtar sözcüğünü desteklemez.
- Çıktı token sınırında kesilirse JSON yarım kalır. Model isteği reddederse de şemaya uyan bir cevap gelmez.

==Model çıktısı, istek gövdesi gibi güvenilmeyen girdidir.==

### Tek şema, üç kullanım

```ts
import { z } from 'zod'

export const JobPosting = z.object({
  title: z.string().min(1),
  salaryMin: z.number().int().nonnegative().nullable(),
  salaryMax: z.number().int().nonnegative().nullable(),
  currency: z.enum(['JPY', 'USD', 'EUR']).nullable(),
  remote: z.enum(['remote', 'hybrid', 'onsite', 'unknown']),
  skills: z.array(z.string()).max(30),
}).refine(
  (j) => j.salaryMin == null || j.salaryMax == null || j.salaryMin <= j.salaryMax,
  { message: 'salaryMin must be <= salaryMax', path: ['salaryMin'] },
)
export type JobPosting = z.infer<typeof JobPosting>
```

- `z.infer` tipi verir.
- `z.toJSONSchema()` (Zod 4) isteğe koyacağın şemayı üretir.
- `safeParse` çalışma zamanında kontrol eder.

`refine` içindeki kural bir JavaScript fonksiyonudur, üretilen JSON Schema’ya girmez. Modele ayrıca söylemek istersen prompt’a yaz. Asıl kontrol `safeParse`’ta kalır.

### Sınırlı onarım döngüsü

```ts
type Result =
  | { ok: true; data: JobPosting }
  | { ok: false; error: 'validation_failed'; raw: string }

export async function extractJob(posting: string, maxAttempts = 2): Promise<Result> {
  const messages = [
    { role: 'system', content: 'Extract fields. Use null when the posting does not state a value. Never guess.' },
    { role: 'user', content: posting },
  ]
  let raw = ''
  for (let i = 0; i < maxAttempts; i++) {
    raw = await llm.complete({ messages, responseFormat: z.toJSONSchema(JobPosting) })
    let json: unknown
    try { json = JSON.parse(raw) } catch { json = undefined }

    const parsed = JobPosting.safeParse(json)
    if (parsed.success) return { ok: true, data: parsed.data }

    messages.push(
      { role: 'assistant', content: raw },
      { role: 'user', content: 'Invalid: ' + JSON.stringify(parsed.error.issues) + '. Return corrected JSON only.' },
    )
  }
  return { ok: false, error: 'validation_failed', raw }
}
```

### Tasarım kararları

- **`optional` yerine `nullable`:** “ilanda yazmıyor” açık bir değer olur, model tahmin etmeye itilmez.
- **Serbest metin yerine enum:** “Remote”, “uzaktan”, “WFH” aynı değere iner.
- **Sınırlı deneme:** sonsuz döngü hem para hem süre harcar.
- **Tipli hata:** çağıran taraf ne yapacağına karar vermek zorunda kalır: insana gönder ya da “çıkarılamadı” göster.
- **Ölçüm:** doğrulama hatalarını prompt sürümüyle birlikte kaydet. Oran yükselirse son değişikliğe bakarsın.

## Aklında kalsın

- Kısıtlı çıktı hatayı azaltır, doğrulamanın yerini tutmaz.
- Tek zod şeması: tip, JSON Schema, çalışma zamanı kontrolü.
- Alanlar arası kural `refine` içinde yaşar.
- Yeniden deneme sınırlı, sonuç tipli olsun.

## Tuzaklar

- Metnin içinden regex ile JSON ayıklayıp `as JobPosting` demek.
- Sınırsız yeniden deneme.
- Sağlayıcının `refine` kuralını uyguladığını sanmak.

## Devamı sorulabilir

- Prompt ile şemayı birlikte nasıl sürümlersin?
- Yapılandırılmış bir cevabı nasıl stream edersin?

## Kaynaklar

- [Zod: JSON Schema](https://zod.dev/json-schema)
