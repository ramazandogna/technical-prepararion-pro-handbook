---
id: fe-integ-batching
baslik: Ekrandaki 50 avatar 50 istek atıyor: tek istekte nasıl toplarsın?
soru_en: What is request batching? Write a small batcher that merges many small loads into one request.
konu: frontend
zorluk: zor
onem: ek
tur: kod
dakika: 15
etiketler: ["batching","dataloader","performance","deduplication"]
kaynaklar: ["sbe:fe-integ-batching"]
ilgili: ["cs-warm-debounce","js-event-loop-order","fe-integ-data-fetching"]
sahip: w3
---
## Soru

Listedeki her `<Avatar userId>` kendi kullanıcısını çekiyor ve sayfa 50 istek atıyor. Backend’de `GET /users?ids=1,2,3` var. Bileşenleri değiştirmeden istekleri birleştiren bir `load(id)` yaz.

## İpuçları

1. 50 çağrı aynı anda geliyor. İlk çağrıda hemen istek atmak yerine ne kadar beklemen yeter?
2. Her çağıran kendi sonucunu beklemeli. Kuyruğa id’nin yanında ne koyarsın?
3. `queueMicrotask` ile bütün senkron çağrılar bitince kuyruğu boşalt, sonuçları id’ye göre dağıt.

## Kısa cevap

Aynı turda gelen çağrıları kuyruğa alır, microtask’ta tek istekle çeker, sonucu id’ye göre her çağırana dağıtırım. ==Batching hepsini birleştirir, debounce yalnızca sonuncuyu bırakır.== Backend’in toplu endpoint sunması şarttır.

## Cevap

### Kod

```ts
type Waiter<V> = { resolve: (v: V | undefined) => void; reject: (e: unknown) => void }

export function createBatcher<K, V>(
  fetchMany: (keys: K[]) => Promise<Map<K, V>>,
  maxSize = 100,
) {
  let queue = new Map<K, Waiter<V>[]>()

  async function run(batch: Map<K, Waiter<V>[]>) {
    try {
      const result = await fetchMany([...batch.keys()])
      for (const [key, waiters] of batch) waiters.forEach((w) => w.resolve(result.get(key)))
    } catch (e) {
      for (const waiters of batch.values()) waiters.forEach((w) => w.reject(e))
    }
  }

  function flush() {
    const batch = queue
    queue = new Map() // yeni çağrılar yeni gruba
    if (batch.size > 0) void run(batch)
  }

  return function load(key: K): Promise<V | undefined> {
    return new Promise((resolve, reject) => {
      if (queue.size === 0) queueMicrotask(flush)
      const waiters = queue.get(key) ?? []
      waiters.push({ resolve, reject })
      queue.set(key, waiters)
      if (queue.size >= maxSize) flush()
    })
  }
}
```

```ts
const loadUser = createBatcher<string, User>(async (ids) => {
  const users = await http<User[]>(`/users?ids=${ids.map(encodeURIComponent).join(',')}`)
  return new Map(users.map((u) => [u.id, u]))
})

await Promise.all([loadUser('1'), loadUser('2'), loadUser('1')]) // tek istek: ids=1,2
```

### Neden böyle?

- Microtask, o anda çalışan senkron kod bitince çalışır. React aynı commit’teki effect’leri art arda çalıştırdığı için 50 avatar tek gruba düşer. Çağrılar zamana yayılıyorsa 10 ms’lik `setTimeout` kullan.
- `Map` aynı id’yi bir kez ister ama her bekleyene cevap verir.
- ==Sonuç id’ye göre eşlenir, sıraya göre değil.== Sunucu sırayı değiştirebilir ya da kaydı atlayabilir.
- `maxSize` URL uzunluğunu ve sunucu yükünü sınırlar.

Bu desen DataLoader olarak bilinir, GraphQL sunucusunda N+1 sorguyu çözer. Cache burada yok, onu TanStack Query’ye bırak: `queryFn: () => loadUser(id)`. Query, `undefined` sonucu hata saydığı için bulunamayan kayıtta `null` döndür.

### Batching’den önce bak

1. Liste endpoint’i kullanıcıyı zaten içinde döndürebilir mi? En temiz çözüm budur.
2. Aynı istek iki kez mi gidiyor? Bu **deduplication**'dır.
3. Yazarken mi gidiyor? Bu **debounce**'tur.
4. Ekran beş endpoint mi istiyor? Ekrana özel bir BFF endpoint’i düşün.

HTTP/2 bağlantı maliyetini düşürür, ama 50 yetki kontrolü ve 50 sorgu yine çalışır.

### Bedeli

Gruptaki en yavaş kayıt herkesi bekletir, bir hata bütün grubu düşürür ve tek tek cache’lenebilen URL’ler kaybolur.

## Aklında kalsın

- Kuyruk, kısa pencere, toplu istek, dağıtım.
- Batching birleştirir, debounce eler.
- Kimliğe göre eşle.
- Önce API’yi düzeltmeyi sor.

## Tuzaklar

- Kuyruğu `await`’ten sonra boşaltmak. O arada gelen çağrılar kaybolur.
- Bulunamayan id’nin promise’ini hiç çözmemek.

## Devamı sorulabilir

- Kısmi hata dönen bir toplu endpoint’i nasıl ele alırsın?
- İptal (`AbortSignal`) bu yapıya nasıl eklenir?
