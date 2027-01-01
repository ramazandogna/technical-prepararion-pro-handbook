---
id: js-promise-combinators
baslik: Dashboard verilerini paralel çekerken Promise.all mı allSettled mı kullanırsın?
soru_en: A dashboard loads user, orders and recommendations in parallel. Which combinator do you use, and how do you handle errors?
konu: javascript
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 7
etiketler: ["promise","async-await","abortcontroller","hata-yonetimi"]
kaynaklar: ["ios:js-promise-combinators","sbe:fe-js-promise-async"]
ilgili: ["js-mc-promise-all","js-async-foreach-bug","fe-js-errors","js-mc-fetch-retry-timeout"]
sahip: w2
---
## Soru

Dashboard üç veriyi paralel yüklüyor: kullanıcı, siparişler, öneriler. Öneriler servisi bazen hata veriyor. Hangi birleştiriciyi seçersin? `all`, `allSettled`, `race` ve `any` farkını ve hata yönetimini anlat.

## İpuçları

1. Önce ürün sorusunu sor: öneriler gelmezse sayfa işe yaramaz mı?
2. Her birleştirici için iki şeyi yaz: ne zaman resolve olur, ne zaman reject olur. Hangisi hiç reject olmaz?
3. `Promise.all` erken reject olunca diğer `fetch` istekleri durur mu?
4. Zorunlu veriyi `all`, isteğe bağlı veriyi `allSettled` ile al. Zaman aşımı için `AbortSignal.timeout(ms)` kullan.

## Kısa cevap

Kullanıcı ve siparişler için `Promise.all`, öneriler için `allSettled` kullanırım. Böylece öneriler bozulunca sayfa yine açılır. ==`Promise.all` reject olunca diğer işler iptal olmaz, çalışmaya devam eder.==

## Cevap

### Farklar

| Birleştirici | Resolve | Reject | Ne için? |
| --- | --- | --- | --- |
| `all` | hepsi başarılı, sıra korunur | ilk hata | hepsi şart olan veri |
| `allSettled` | hepsi sonuçlanınca | hiç | kısmi başarı yeterli |
| `race` | ilk sonuçlanan başarılıysa | ilk sonuçlanan hatalıysa | zaman yarışı |
| `any` | ilk başarılı | hepsi hatalı, `AggregateError` | yedek kaynak |

![Promise birleştiricilerinin resolve ve reject koşulları](img/fe-promise-combinators.png)

### Dashboard kodu

```ts
async function loadDashboard(id: string) {
  const critical = Promise.all([getUser(id), getOrders(id)])
  const optional = Promise.allSettled([getRecommendations(id)])

  const [user, orders] = await critical
  const [recs] = await optional

  return {
    user,
    orders,
    recommendations: recs.status === 'fulfilled' ? recs.value : [],
  }
}
```

İki grup da `await` satırından önce başlar, yani üç istek aynı anda yoldadır.

### Sıralı mı, paralel mi?

```js
const user = await getUser(id)
const orders = await getOrders(id) // toplam süre: a + b

const [u, o] = await Promise.all([getUser(id), getOrders(id)]) // toplam süre: en uzunu
```

İkinci istek birincinin sonucunu kullanmıyorsa sıralı `await` boşuna bekletir. `await` fonksiyonu duraklatır, thread’i değil.

### İptal ve zaman aşımı

Promise’in iptal yöntemi yoktur. İşi durdurmak için `fetch` çağrısına `AbortSignal` ver:

```js
async function loadUser(id) {
  const res = await fetch(`/api/users/${id}`, { signal: AbortSignal.timeout(5000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
```

==`fetch` 404 ve 500 yanıtında reject olmaz, yalnızca yanıt hiç alınamazsa olur.== Bu yüzden `res.ok` kontrolü şart.

### Hata yönetimi

- `try/catch` bloğunu hatayla bir şey yapabildiğin yere koy: yedek içerik göster, tekrar dene, raporla.
- Yakalanmayan reject `unhandledrejection` olayını tetikler. Node 15’ten beri varsayılan davranış, process’in hata koduyla kapanmasıdır.

## Aklında kalsın

- `all` ilk hatada düşer, `allSettled` hiç düşmez.
- Erken reject diğer işleri durdurmaz, `AbortSignal` durdurur.
- Bağımsız istekleri önce başlat, sonra bekle.
- `fetch` için `res.ok` kontrolünü unutma.

## Tuzaklar

- Zaman aşımını `race` ile yazıp isteğin iptal olduğunu sanmak. İstek arkada sürer.
- `any` ile `race` farkını karıştırmak. `any` hataları atlar, `race` atlamaz.

## Devamı sorulabilir

- Bir istek başarısız olursa üstel bekleme ile nasıl tekrar denersin?
- İlk hatada diğer iki isteği de nasıl iptal edersin?
