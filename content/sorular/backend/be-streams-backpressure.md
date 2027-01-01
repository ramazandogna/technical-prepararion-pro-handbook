---
id: be-streams-backpressure
baslik: CSV dışa aktarma üretimde belleği bitiriyor. Stream ile nasıl düzeltirsin?
soru_en: This export endpoint works in development but runs out of memory in production on large tables. Explain the problem and fix it.
konu: backend
zorluk: zor
onem: iyi
tur: hata-bul
dakika: 8
etiketler: ["node","stream","backpressure","bellek","postgresql"]
kaynaklar: ["ios:be-streams-backpressure","repo:software-engineering-roadmap/gates/02-node-internals.md"]
ilgili: ["be-libuv-threadpool-cpu-bound","be-int-file-uploads-presigned","be-node-memory-leak"]
sahip: w5
---
## Soru

Bu endpoint geliştirmede çalışıyor, üretimde büyük tabloda **belleği bitiriyor**. Sorunu açıkla ve düzelt.

```js
app.get('/export', async (req, res) => {
  const rows = await db.query('SELECT * FROM events') // milyonlarca satır
  let csv = 'id,type,created_at\n'
  for (const r of rows) csv += r.id + ',' + r.type + ',' + r.created_at + '\n'
  res.send(csv)
})
```

## İpuçları

1. En yoğun anda verinin ne kadarı bellekte duruyor?
2. Satırları veritabanından parça parça alıp yanıta yazabilir misin?
3. İstemci yavaş indiriyorsa ürettiğin veri nerede birikir?
4. `write()` `false` dönerse dur, `drain` olayını bekle. `pipeline()` bunu senin yerine yapar.

## Kısa cevap

Kod önce bütün satırları, sonra dev bir metni bellekte tutuyor; bellek tablo kadar büyüyor. Satırları cursor ile okuyup dönüştürür ve doğrudan yanıta akıtırım. ==`pipeline()` yavaş istemcide veritabanı okumasını da yavaşlatır, buna backpressure denir.==

## Cevap

### Bellek nereye gidiyor?

1. Sürücü milyonlarca satırı dizi olarak döner.
2. `csv` metni bütün çıktıyı ikinci kez tutar.
3. Aynı anda birkaç dışa aktarma çalışırsa süreç çöker.

`--max-old-space-size` ile belleği artırmak yalnızca çökme gününü erteler.

### Uçtan uca akıt

```js
const { pipeline } = require('node:stream/promises')
const { Transform } = require('node:stream')
const QueryStream = require('pg-query-stream')

const cell = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`

app.get('/export', async (req, res, next) => {
  const client = await pool.connect()
  let failed
  try {
    const rows = client.query(
      new QueryStream('SELECT id, type, created_at FROM events ORDER BY id', [], { batchSize: 500 }),
    )
    const toCsv = new Transform({
      writableObjectMode: true,
      transform(r, _enc, cb) {
        cb(null, [r.id, r.type, r.created_at.toISOString()].map(cell).join(',') + '\n')
      },
    })
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.write('id,type,created_at\n')
    await pipeline(rows, toCsv, res)
  } catch (err) {
    failed = err
    if (res.headersSent) res.destroy(err)   // yanıt başladı, 500 dönemeyiz
    else next(err)
  } finally {
    client.release(failed)                  // hata varsa bağlantıyı havuza geri koyma
  }
})
```

Artık bellekte yalnızca birkaç yüz satır durur, tablo ne kadar büyük olursa olsun.

### Backpressure

Yazılabilir bir stream’in iç tamponu `highWaterMark`’ı geçince `write()` `false` döner. Bu “dur, `drain` gelince devam et” demektir.

```text
PostgreSQL  ->  Transform  ->  HTTP yanıtı  ->  yavaş istemci
    dur     <-     dolu    <-      dolu     <-      okumuyor
```

`readable.on('data', (d) => res.write(d))` bu işareti yok sayar ve fark bellekte birikir.

### Neden .pipe() değil?

`.pipe()` backpressure’ı yönetir, ama bir aşama hata verince diğerlerini kapatmaz. İstemci bağlantıyı kesince veritabanı sorgusu açık kalabilir. ==`pipeline()` hata ya da kopmada bütün stream’leri kapatır.==

### Bilinen bedel

Dışa aktarma süresince bir veritabanı bağlantısı ve uzun bir okuma açık kalır. Çok büyük raporda işi kuyruğa al, dosyayı nesne deposuna yaz ve kullanıcıya indirme linki ver. Mümkünse okuma replikası kullan.

Nesne modundaki stream’de `highWaterMark` nesne sayısıdır, normal modda bayt.

## Aklında kalsın

- Veriyi toplama, akıt.
- `write()` `false` dönerse beklenir.
- `pipeline()` hatayı ve kapanışı yönetir.
- Yanıt başladıktan sonra durum kodu değişmez.

## Tuzaklar

- Bellek sınırını yükseltip sorunu çözülmüş saymak.
- Veritabanı bağlantısını `finally` içinde bırakmamak.
- CSV hücrelerini tırnaklamamak. Virgül içeren değer kolonları kaydırır.

## Devamı sorulabilir

- Büyük bir yüklemeyi belleğe almadan S3’e nasıl aktarırsın?
- Aynı fikir kuyruklarda nasıl görünür?
