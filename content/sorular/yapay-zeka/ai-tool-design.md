---
id: ai-tool-design
baslik: Agent yanlış tool’u seçiyor: REST API’ni modele uygun tool’lara nasıl çevirirsin?
soru_en: You exposed 40 REST endpoints as tools and the agent keeps picking the wrong one. How do you redesign the tools?
konu: yapay-zeka
zorluk: orta
onem: iyi
tur: tasarim
dakika: 8
etiketler: ["ai","tool-calling","agents","api-tasarimi","mcp"]
kaynaklar: []
ilgili: ["ai-tool-calling","ai-mcp-basics","ai-context-management"]
sahip: w7
---
## Soru

REST API’ndeki 40 endpoint’i bire bir tool yaptın. Agent sık sık yanlış olanı seçiyor, tek iş için altı çağrı yapıyor ve bağlam UUID’lerle doluyor. **Tool’ları nasıl yeniden tasarlarsın?**

```ts
// şimdiki hali
tools: ['getUsers', 'getUserById', 'getEvents', 'getEventById', 'postEvent', /* +35 */]
// getUsers'ın açıklaması: "Gets users"
```

## İpuçları

1. Bir insan bu listeden doğru olanı hemen seçebilir miydi?
2. Endpoint kaynağı temsil eder. Kullanıcının yapmak istediği iş ne?
3. Modelin sonraki adımı için gereken alanlar hangileri? Gerisi neden dönüyor?
4. “400 Bad Request” okuyan bir model neyi düzelteceğini bilir mi?

## Kısa cevap

Endpoint’i değil işi temsil eden az sayıda tool yaparım: net ad, ne zaman kullanılacağını söyleyen açıklama, kısa ve okunur çıktı, yol gösteren hata mesajı. ==İnsan hangi tool’u seçeceğini bilemiyorsa model de bilemez.== Sonucu gerçek görevlerle ölçerim.

## Cevap

### 1. İşi birleştir

Toplantı kurmak için `getUsers`, `getEvents`, `postEvent` zincirini modele bırakma. Kod zaten biliyor:

```ts
const scheduleEvent = {
  name: 'calendar_schedule_event',
  description:
    'Finds a free slot for all attendees and creates the event. ' +
    'Use this to create meetings. To only look at the calendar, use calendar_search.',
  schema: z.object({
    title: z.string(),
    attendee_emails: z.array(z.email()).min(1),
    duration_minutes: z.number().int().min(15).max(480),
    earliest: z.iso.datetime({ offset: true }).describe('ISO 8601 with offset, e.g. 2027-01-12T09:00:00+09:00'),
  }),
}
```

Az çağrı, az token ve az hata olasılığı demektir.

### 2. Ad ve açıklama

- Önek kullan: `calendar_search`, `crm_search`. Aynı işi yapan tool’lar karışmaz.
- Açıklamada **ne zaman kullanılacağını ve kullanılmayacağını** yaz.
- Parametre adı açık olsun: `user` değil `user_id`.

### 3. Çıktıyı küçült

```ts
// önce: 40 alan, UUID'ler, null'lar
// sonra:
const result = { events: [{ id: 'evt_12', title: 'Planlama', start: '2027-01-12T10:00+09:00' }], total: 134, next_page: 2 }
```

Okunur ad ver, sayfala, varsayılan bir üst sınır koy. Ayrıntı gerekiyorsa `response_format: 'concise' | 'detailed'` gibi bir seçenek sun.

### 4. Hata yol göstersin

```text
Kötü:  400 Bad Request
İyi:   duration_minutes must be between 15 and 480. You sent 600.
       Split it into two events or ask the user for a shorter duration.
```

==Hata mesajı, modelin bir sonraki prompt’udur.==

### 5. Yanlış kullanımı zorlaştır

Tehlikeli seçeneği varsayılan yapma, serbest metin yerine enum kullan, yazan ve okuyan tool’ları ayır.

### 6. Ölç

Gerçek kullanıma benzeyen, birkaç adım isteyen görevler yaz. Başarı, tool çağrısı sayısı, token ve hata oranını eski setle karşılaştır. Transcript’i oku: model bir açıklamayı yanlış anlıyorsa metinde düzelt.

## Aklında kalsın

- Endpoint’i değil işi tool yap.
- Açıklama, ne zaman kullanılmayacağını da söyler.
- Çıktı kısa, okunur ve sayfalı.
- Hata mesajı düzeltme yolunu gösterir.

## Tuzaklar

- OpenAPI dosyasından otomatik üretilen listeyi olduğu gibi vermek.
- Aynı işi yapan iki tool bırakmak.
- Her sorunu daha uzun sistem prompt’uyla çözmeye çalışmak.

## Devamı sorulabilir

- Gerçekten yüzlerce tool gerekiyorsa ne yaparsın? (Tool’ları aratıp yalnız gerekenin tanımını yüklemek.)
- Bir tool’un şemasını bozmadan nasıl değiştirirsin?

## Kaynaklar

- [Anthropic: Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)
- [Anthropic: Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
