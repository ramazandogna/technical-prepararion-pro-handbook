---
id: cs-warm-dedupe-latest-by-key
baslik: Tekrarlı kayıtlardan her id için en yenisini nasıl seçersin?
soru_en: Keep one record per id: the newest by updatedAt, in the order each id first appeared.
konu: algoritma
zorluk: kolay
onem: sart
tur: kod
dakika: 8
etiketler: ["hash-map","dedupe","date"]
kaynaklar: ["ios:cs-warm-dedupe-latest-by-key"]
ilgili: ["cs-warm-group-orders-by-customer","fe-coding-array-object"]
sahip: w2
---
## Soru

Sayfalı iki API çağrısını birleştirdin ve tekrar eden kullanıcılar oluştu. Her `id` için `updatedAt` değeri en yeni olanı tut. Çıktı, id’lerin ilk göründüğü sırada olsun.

```ts
type UserRecord = { id: string; name: string; updatedAt: string } // ISO tarih
```

## İpuçları

1. “Bu id için şimdiye kadarki en iyi kayıt” bilgisini O(1)’de nerede tutarsın?
2. Yeni kayıt geldiğinde yalnızca daha yeniyse değiştir.
3. `Map`’te var olan bir anahtara yeniden `set` yapınca anahtarın sırası değişir mi?
4. Tarihleri string olarak karşılaştırmak ne zaman güvenlidir?

## Kısa cevap

`id` anahtarlı bir `Map` tutar, gelen kayıt daha yeniyse üzerine yazarım. ==`Map` var olan anahtarı güncellerken ilk eklenme sırasını korur, istenen sıra bedavaya gelir.== Zaman O(n), bellek benzersiz id sayısı kadardır.

## Cevap

### Desen: anahtar başına en iyiyi tut

```ts
function dedupeLatest(records: readonly UserRecord[]): UserRecord[] {
  const byId = new Map<string, UserRecord>()
  for (const r of records) {
    const current = byId.get(r.id)
    if (!current || Date.parse(r.updatedAt) > Date.parse(current.updatedAt)) {
      byId.set(r.id, r)
    }
  }
  return [...byId.values()]
}
```

### Tarih karşılaştırması

`Date.parse` milisaniye verir, saat dilimi farkını doğru ele alır. ISO string’leri doğrudan karşılaştırmak yalnızca hepsi aynı biçimdeyse ve `Z` ile bitiyorsa doğrudur.

Bozuk tarih `NaN` verir ve `NaN` ile yapılan her karşılaştırma `false` döner. Sonuç sıraya bağlıdır: bozuk tarihli kayıt sonradan gelirse kazanamaz, ama **ilk** gelirse onu kimse geçemez. Veri güvenilir değilse bunu kapat:

```ts
const time = (r: UserRecord) => {
  const t = Date.parse(r.updatedAt)
  return Number.isNaN(t) ? -Infinity : t
}
```

### Eşitlik

`>` eşit tarihte ilk kaydı tutar, `>=` sonuncuyu. Hangisinin istendiğini sor.

### Kısa ama yanlış çözüm

`new Map(records.map((r) => [r.id, r]))` en yeniyi değil, listede **en son geleni** tutar. ==Yalnızca girdi zaten tarihe göre artan sıradaysa doğrudur.==

Tarihe göre azalan sıralayıp ilkini almak da çalışır ama O(n log n) olur ve ilk görünme sırasını bozar.

### Kayıtlar saatlerce akarsa?

Bellek sınırsız büyüyemez. Son duruma bir veritabanında tut ve yazarken koşul koy: yalnızca gelen `updated_at` daha yeniyse güncelle. Kısa bir zaman aralığı yeterliyse süre sınırlı bir cache (örneğin Redis’te TTL) kullanılır.

## Aklında kalsın

- Anahtar başına en iyi: `Map`.
- Güncelleme sırayı bozmaz.
- Tarihi sayıya çevirip karşılaştır.
- Eşitlik ve bozuk tarih için kuralı söyle.

## Tuzaklar

- “Son gelen” ile “en yeni” kavramını karıştırmak.
- `filter` ve `findIndex` ile çözmek. O(n²) olur.

## Devamı sorulabilir

- Silinmiş kayıtları nasıl temsil edersin?
- İki sunucunun saati farklıysa “en yeni”ye güvenebilir misin?
