---
id: js-async-foreach-bug
baslik: async forEach neden “all saved” yazısını erken basıyor?
soru_en: The message all saved appears while saves are still running, and errors never reach the catch. What is wrong? Fix it in two ways.
konu: javascript
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 6
etiketler: ["async-await","foreach","promise"]
kaynaklar: ["ios:js-async-foreach-bug"]
ilgili: ["js-promise-combinators","js-promise-pool","fe-js-errors"]
sahip: w2
---
## Soru

Kayıtlar sürerken “all saved” yazılıyor ve hatalar `catch` bloğuna hiç düşmüyor. Nedeni ne? İki farklı şekilde düzelt.

```js
async function saveAll(users) {
  try {
    users.forEach(async (user) => {
      await api.save(user)
    })
    console.log('all saved')
  } catch (err) {
    console.error('failed', err)
  }
}
```

## İpuçları

1. `async` callback bir promise döndürür. `forEach` callback’in dönüş değerini ne yapar?
2. Bu promise’leri kimse beklemiyorsa log ne zaman yazılır?
3. Reject geldiğinde `try` bloğu hâlâ çalışıyor mu?
4. Promise’leri elinde tut: sıralı iş için `for...of` ile `await`, paralel iş için `map` ile `Promise.allSettled`.

## Kısa cevap

==`forEach`, callback’in döndürdüğü promise’leri çöpe atar.== Bütün kayıtları başlatır ve hemen biter, hatalar da `try` bloğu kapandıktan sonra gelir. Sıralı iş için `for...of`, paralel iş için `map` ve `Promise.all` ya da `allSettled` kullanırım.

## Cevap

### İki belirti, tek neden

1. `forEach` senkron döner, log hemen yazılır.
2. Reject daha sonra, `try` dışında gerçekleşir. Yakalayan olmadığı için `unhandledrejection` olur. Node’da bu varsayılan olarak process’i kapatır.

`await users.forEach(...)` yazmak da işe yaramaz, çünkü `forEach` `undefined` döndürür.

### Düzeltme 1: sıralı

Sıra önemliyse ya da API hız sınırı koyuyorsa:

```js
async function saveAllInOrder(users) {
  try {
    for (const user of users) {
      await api.save(user)
    }
    console.log('all saved')
  } catch (err) {
    console.error('failed', err) // ilk hatada durur
  }
}
```

### Düzeltme 2: paralel

```js
async function saveAllInParallel(users) {
  const results = await Promise.allSettled(users.map((u) => api.save(u)))
  const failed = users.filter((_, i) => results[i].status === 'rejected')
  if (failed.length > 0) console.error(`${failed.length} kayıt başarısız`, failed)
  else console.log('all saved')
  return failed // tekrar denemek için
}
```

Tek hata bütün işlemi düşürmeliyse `Promise.all` kullan. ==Binlerce kayıtta sınırsız paralellik API’yi boğar, eşzamanlılık sınırı koy.==

### Diğer dizi metotları

| Metot | Async callback ile |
| --- | --- |
| `map` | promise dizisi verir, `Promise.all` ile beklenir |
| `filter`, `some`, `find` | yanlış çalışır, her promise truthy’dir |
| `every` | yanlış çalışır, hep `true` döner |
| `reduce` | yalnızca içeride `await acc` yazarsan çalışır |

Async filtre için önce sonuçları topla:

```js
async function filterAsync(items, predicate) {
  const keep = await Promise.all(items.map(predicate))
  return items.filter((_, i) => keep[i])
}
```

## Aklında kalsın

- `forEach` promise beklemez.
- Beklenmeyen promise’in hatası `try/catch` dışına kaçar.
- Sıralı: `for...of`. Paralel: `map` ve birleştirici.
- Büyük listede eşzamanlılık sınırı.

## Tuzaklar

- `forEach` önüne `await` koymak.
- `filter` içine `async` callback vermek.

## Devamı sorulabilir

- `for await...of` bu sorunda ne zaman işe yarar?
- Yarısı başarısız olan bir toplu kaydı kullanıcıya nasıl gösterirsin?
