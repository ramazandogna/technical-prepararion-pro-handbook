---
id: be-rt-threadpool-saturation-output
baslik: Beş pbkdf2 çağrısı ve bir timer: ne zaman, hangi sırayla yazar?
soru_en: One pbkdf2 call takes about 500 ms on an 8-core machine with the default thread pool. What does this print and when, and what changes with pool size 5 or pbkdf2Sync?
konu: backend
zorluk: orta
onem: iyi
tur: cikti
dakika: 6
etiketler: ["node","libuv","thread-pool","crypto"]
kaynaklar: ["ios:be-rt-threadpool-saturation-output"]
ilgili: ["be-libuv-threadpool-cpu-bound","be-event-loop-phases"]
sahip: w5
---
## Soru

Bir `pbkdf2` çağrısı yaklaşık **500 ms** CPU harcıyor, makine 8 çekirdekli, `UV_THREADPOOL_SIZE` verilmemiş. Ne yazar, yaklaşık ne zaman?

`UV_THREADPOOL_SIZE=5` yaparsan ya da `pbkdf2Sync` kullanırsan ne değişir?

```js
const crypto = require('node:crypto')
const start = Date.now()
const log = (label) => console.log(label, Math.round((Date.now() - start) / 100) * 100)

for (let i = 1; i <= 5; i++) {
  crypto.pbkdf2('pw', 'salt', 300_000, 64, 'sha512', () => log('hash ' + i))
}
setTimeout(() => log('timer'), 0)
```

## İpuçları

1. Hash’ler hesaplanırken ana thread meşgul mü?
2. libuv havuzunda varsayılan kaç thread var?
3. Beş iş, dört çalışan. Beşinci iş ne zaman başlar?
4. `Sync` sürümünde iş havuza gitmez. O zaman timer’a ne olur?

## Kısa cevap

Önce `timer` yaklaşık 0 ms’de, sonra dört hash 500 ms civarında, beşincisi 1000 ms civarında yazılır. ==Havuzda 4 thread olduğu için beşinci iş sıra bekler.== Havuz 5 olursa hepsi 500 ms’de biter; `pbkdf2Sync` ise ana thread’i bloklar ve timer en son gelir.

## Cevap

### Varsayılan havuz

```text
timer 0
hash 2 500      ilk dördün sırası garanti değil
hash 1 500
hash 4 500
hash 3 500
hash 5 1000
```

Async `pbkdf2` libuv havuzunda çalışır. Ana thread boş kaldığı için timer hemen yazar. Dört iş dört çekirdekte paralel ilerler. Beşinci, bir thread boşalınca başlar.

İlk dört arasında sıra işletim sisteminin zamanlamasına bağlıdır. “1, 2, 3, 4” diye söz verme.

### Değişiklikler

| Durum | Hash’ler | Timer |
|---|---|---|
| Havuz 4 | 500, 500, 500, 500, 1000 | 0 |
| Havuz 5 | Hepsi 500 | 0 |
| `pbkdf2Sync` | 500, 1000, 1500, 2000, 2500 | 2500, en son |

`pbkdf2Sync`’te timer çok önce dolmuştur, ama ana thread döngüyü bitirmeden callback’i çalıştıramaz. Sunucuda bu, 2,5 saniye boyunca hiçbir isteğin ilerlememesi demektir.

Havuz boyutunu süreç başlarken ver:

```bash
UV_THREADPOOL_SIZE=8 node server.js
```

Çekirdek sayısından çok fazla thread, CPU işini hızlandırmaz, çekirdekleri paylaştırır.

### Üretimdeki sonucu

==Havuz ortaktır: şifre hash’leme yoğunluğu, ilgisiz bir dosya okumayı ya da DNS çözümlemesini bekletebilir.== `fs`, `dns.lookup`, `zlib` ve async crypto aynı thread’leri kullanır.

Ağ soketleri havuzu kullanmaz. Ama handler içinde `fs` ya da DNS bekleyen istek yine etkilenir. Giriş trafiği yoğunsa hash’lemeyi ayrı bir worker havuzuna taşımayı düşün.

## Aklında kalsın

- Varsayılan havuz 4 thread.
- Aynı gruptaki işlerin bitiş sırası garanti değil.
- `Sync` sürüm event loop’u durdurur.
- Havuzu `fs`, `dns.lookup`, `zlib` ve crypto paylaşır.

## Tuzaklar

- Beş hash’in de 500 ms’de biteceğini söylemek.
- Ağ I/O’sunun havuzu kullandığını sanmak.

## Devamı sorulabilir

- Makine 2 çekirdekli olsaydı süreler nasıl değişirdi?
- Event loop gecikmesini üretimde nasıl ölçersin?
