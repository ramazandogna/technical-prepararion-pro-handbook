---
id: ts-template-literal-events
baslik: “job.created” gibi olay adlarını ve payload’larını nasıl tiplersin?
soru_en: How do you type event names like "job.created" so that invalid names and wrong payloads do not compile?
konu: typescript
zorluk: orta
onem: ek
tur: kod
dakika: 8
etiketler: ["template-literal","mapped-types","events"]
kaynaklar: ["repo:software-engineering-roadmap/gates/01-typescript.md"]
ilgili: ["ts-conditional-mapped-types","js-mc-event-emitter","fe-ts-keyof-typeof"]
sahip: w2
---
## Soru

Uygulamada `job.created`, `report.deleted` gibi olaylar yayılıyor. Geçersiz ad derlenmesin ve her ad kendi payload tipini istesin. Ayrıca `job.` ile başlayan bütün adları veren bir tip yaz.

## İpuçları

1. Adlar iki parçadan oluşuyor: varlık ve eylem. Her parça bir union olabilir.
2. Template literal tip içinde iki union yazarsan sonuç ne olur?
3. Payload’ın hangi varlığa ait olduğunu adın ilk parçasından çıkarman gerekiyor. Parçayı yakalayan anahtar kelime?
4. `E extends `${infer N}.${string}`` noktadan önceki kısmı verir.

## Kısa cevap

İki union’ı template literal tipte birleştiririm, TypeScript bütün kombinasyonları üretir. ==`infer` ile adın ilk parçasını geri alıp payload tipini ondan bulurum.== Yanlış ad da yanlış payload da derlenmez.

## Cevap

### Ad üretimi

```ts
type Entities = {
  job: { id: string; url: string }
  report: { id: string; rows: number }
}
type Action = 'created' | 'updated' | 'deleted'
type EventName = `${keyof Entities}.${Action}`
// 'job.created' | 'job.updated' | ... toplam 6 ad
```

### Addan payload’a

```ts
type Payload<E extends EventName> = E extends `${infer N extends keyof Entities}.${infer A}`
  ? A extends 'deleted'
    ? { id: string } // silinende yalnızca kimlik var
    : Entities[N]
  : never

const log: string[] = []
function emit<E extends EventName>(event: E, payload: Payload<E>): void {
  log.push(`${event}:${payload.id}`)
}

emit('job.created', { id: 'j1', url: 'https://example.com' })
emit('report.deleted', { id: 'r1' })
// emit('job.completed', { id: 'j1' })  hata: böyle bir olay yok
// emit('report.created', { id: 'r1' })  hata: rows eksik
```

`infer N extends keyof Entities` yakalanan parçayı aynı anda sınırlar. Bu sayede `Entities[N]` ek kontrol istemez.

### Bir grubu seçmek

```ts
type JobEvent = Extract<EventName, `job.${string}`>
// 'job.created' | 'job.updated' | 'job.deleted'
```

### Başka kullanım yerleri

- `on${Capitalize<Action>}` ile prop adları: `onCreated`, `onDeleted`.
- Route parametresi: `'/users/:id'` yolundan `{ id: string }` çıkarmak.
- CSS değerleri: `type Px = `${number}px``.

### Sınırlar

==Union’lar çarpılır: 50 varlık ile 20 eylem 1000 üyeli bir tip demektir.== Büyük union derleyiciyi yavaşlatır, çok büyürse TypeScript hata verir. Ayrıca bunlar yalnızca tiptir. Kuyruktan ya da WebSocket’ten gelen olayın adını ve gövdesini çalışma anında yine doğrula.

## Aklında kalsın

- Template literal tip union’ları çarpar.
- `infer` string’in parçasını geri verir.
- `Extract` ile bir grup seçilir.
- Dışarıdan gelen olay yine doğrulanır.

## Tuzaklar

- Payload’ı `unknown` bırakıp yalnızca adı tiplemek. Hatanın yarısı kaçar.
- Adı çalışma anında string birleştirerek üretmek. Sonuç `string` olur, `as const` ya da açık tip gerekir.

## Devamı sorulabilir

- `'/users/:id/posts/:postId'` yolundan parametre tipini nasıl çıkarırsın?
- Olay sürümlerini (`job.created.v2`) bu yapıya nasıl katarsın?
