---
id: be-conc-completablefuture
baslik: İki servis çağrısını CompletableFuture ile nasıl paralel yaparsın?
soru_en: Fetch a user and their orders in parallel with CompletableFuture, with a timeout and a fallback. How is it different from Future?
konu: eszamanlilik
zorluk: orta
onem: iyi
tur: kod
dakika: 6
etiketler: ["java","completablefuture","async","spring"]
kaynaklar: ["sbe:be-conc-completablefuture"]
ilgili: ["be-conc-executor","be-conc-virtual-threads","js-promise-combinators"]
sahip: w4
---
## Soru

Profil sayfası 200 ms süren kullanıcı ve 300 ms süren sipariş çağrısını sırayla yapıyor. İkisini paralel yap, 2 saniyelik timeout ve yedek cevap ekle. `Future` ile farkını anlat.

## İpuçları

1. İki çağrı birbirine bağlı mı? Değilse toplam süre ne olabilir?
2. İki sonucu birleştiren metot `thenCombine`’dır.
3. Executor vermezsen iş hangi havuzda çalışır?

## Kısa cevap

İki çağrıyı `supplyAsync` ile kendi havuzumda başlatır, `thenCombine` ile birleştiririm. Süre 500 ms’den yaklaşık 300 ms’ye iner. ==`Future` sonucu almak için bloklanmayı gerektirir, `CompletableFuture` ise sonraki adımı, hatayı ve timeout’u zincirler.==

## Cevap

### Kod

```java
CompletableFuture<User> user =
    CompletableFuture.supplyAsync(() -> userClient.get(id), ioPool);
CompletableFuture<List<Order>> orders =
    CompletableFuture.supplyAsync(() -> orderClient.list(id), ioPool);

ProfileDto dto = user.thenCombine(orders, ProfileDto::new)
    .orTimeout(2, TimeUnit.SECONDS)
    .exceptionally(ex -> ProfileDto.fallback(id))
    .join();
```

- `ioPool` ver. Vermezsen iş ortak ForkJoinPool’da çalışır ve bloklanan HTTP çağrıları herkesin havuzunu doldurur.
- `orTimeout` yalnız bu zinciri sonlandırır, arkadaki HTTP isteğini iptal etmez. HTTP client’a da timeout koy.
- `exceptionally` her hatayı yutar. Yedek dönmeden önce logla.

### Metotlar ve Promise karşılıkları

| CompletableFuture | JavaScript | İş |
|---|---|---|
| `thenApply` | `.then(x => y)` | Sonucu dönüştür |
| `thenCompose` | `.then(x => promise)` | Sonuca bağlı yeni async iş |
| `thenCombine` | `Promise.all([a, b])` | İki sonucu birleştir |
| `allOf` | `Promise.all` | Hepsini bekle, sonuç `Void` |
| `anyOf` | `Promise.race` | İlk bitenin sonucu |
| `exceptionally` | `.catch` | Hata için değer üret |
| `handle` | `.then(ok, err)` | Başarı ve hatayı birlikte ele al |

`allOf` sonuçları vermez, kendin toplarsın:

```java
CompletableFuture.allOf(futures.toArray(CompletableFuture[]::new)).join();
List<Price> prices = futures.stream().map(CompletableFuture::join).toList();
```

### Virtual thread ile

```java
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
  Future<User> user = executor.submit(() -> userClient.get(id));
  Future<List<Order>> orders = executor.submit(() -> orderClient.list(id));
  return new ProfileDto(user.get(), orders.get());
}
```

==Java 21+ kullanıyorsan düz bloklayan kod çoğu zaman daha okunaklıdır.== Structured concurrency (`StructuredTaskScope`), biri hata verince diğerini iptal etmeyi de üstlenir. Java 27’de hâlâ preview.

## Aklında kalsın

- Bağımsız çağrılarda süre toplam değil, en uzun olandır.
- I/O için kendi executor’ını ver.
- `thenApply` = map, `thenCompose` = flatMap.

## Tuzaklar

- İki `supplyAsync` arasına `join()` koymak. Kod yine sıralı çalışır.
- `get()` ile `join()` farkını bilmemek. `join` checked exception fırlatmaz.

## Devamı sorulabilir

- Biri hata verirse diğer çağrıyı nasıl iptal edersin?
- 100 ürün fiyatını çekerken karşı servisi nasıl korursun?
