---
id: be-rate-limiting-realtime
baslik: Birden çok sunucuda API anahtarı başına dakikada 100 isteği nasıl sınırlarsın?
soru_en: Implement rate limiting of 100 requests per minute per API key across several instances. Which algorithm and storage do you choose?
konu: backend
zorluk: zor
onem: iyi
tur: tasarim
dakika: 8
etiketler: ["rate-limiting","redis","lua","nginx","token-bucket"]
kaynaklar: ["ios:be-rate-limiting-realtime","sbe:be-api-rate-limit"]
ilgili: ["be-api-redis","be-sse-vs-websocket","net-proxies-load-balancers","be-api-status-codes"]
sahip: w5
---
## Soru

API birkaç sunucuda çalışıyor. Her API anahtarı **dakikada 100 istek** atabilmeli. Hangi algoritmayı ve depoyu seçersin? Sınır aşılınca ne dönersin, Redis çökerse ne olur?

## İpuçları

1. Sayaç her sunucunun belleğinde olsaydı 5 sunucuda gerçek sınır kaç olurdu?
2. Sabit dakika penceresinde 12:00:59’da 100, 12:01:00’da 100 istek gelirse ne olur?
3. Kısa süreli patlamaya izin verip ortalamayı korumak için belirli hızda dolan bir kova düşün.
4. Oku, hesapla, yaz adımları araya istek girmeden çalışmalı. Redis’te bunu Lua script sağlar.

## Kısa cevap

Sayaç sunucular arasında paylaşılmalı, bu yüzden Redis’te tutarım. Kısa patlamaya izin veren token bucket’ı, atomik olması için Lua script ile yazarım. Aşımda 429 ve `Retry-After` döner, Redis çökünce açık mı kapalı mı kalınacağına endpoint’e göre karar veririm.

## Cevap

### Neden sınır?

Kötüye kullanımı, şifre denemelerini, beklenmeyen faturayı ve tek müşterinin herkesi yavaşlatmasını önler.

### Algoritmalar

| Algoritma | Nasıl | Zayıf yanı |
|---|---|---|
| Fixed window | Dakika başına sayaç | Sınırda iki katı istek geçebilir |
| Sliding window log | Her isteğin zamanı saklanır | Çok bellek |
| Sliding window counter | Önceki pencere ağırlıklı eklenir | Yaklaşık sonuç, ucuz |
| Token bucket | Kova sabit hızla dolar, istek bir jeton alır | İki ayar ister: hız ve kapasite |
| Leaky bucket | Çıkış hızı sabit | Patlamaları bekletir |

==Sabit pencerede sınır anında kısa sürede 200 istek geçebilir.== API’ler için varsayılanım token bucket’tır.

Token bucket’ın bedelini de söyle: kova doluyken 100 istek gelir, aynı dakikada 100 jeton daha dolar. İlk dakikada toplam 200’e yakın istek geçebilir. Sınır sözleşmeyle kesin 100 ise sliding window kullan ya da kapasiteyi küçült.

### Token bucket, atomik

```text
-- KEYS[1]=kova, ARGV: kapasite, saniyede dolan jeton
local t = redis.call('TIME')
local now = tonumber(t[1]) + tonumber(t[2]) / 1e6
local cap, rate = tonumber(ARGV[1]), tonumber(ARGV[2])

local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local tokens = tonumber(b[1]) or cap
local ts = tonumber(b[2]) or now

tokens = math.min(cap, tokens + (now - ts) * rate)
local allowed = tokens >= 1
if allowed then tokens = tokens - 1 end

redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('EXPIRE', KEYS[1], math.ceil(cap / rate) * 2)
local retry = allowed and 0 or math.ceil((1 - tokens) / rate)
return { allowed and 1 or 0, math.floor(tokens), retry }
```

```ts
const [allowed, remaining, retryAfter] = await redis.eval(
  script, 1, `rl:${apiKey}`, 100, 100 / 60,
) as [number, number, number]

res.setHeader('X-RateLimit-Remaining', remaining)
if (!allowed) return res.status(429).setHeader('Retry-After', retryAfter).end()
```

Script çalışırken başka komut araya girmez. Saat Redis’ten alınır, sunucuların saat farkı önemsizleşir.

En basit sürüm sabit penceredir:

```text
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return n
```

`INCR` ve `EXPIRE`’ı ayrı ayrı gönderme. Arada süreç ölürse anahtar hiç silinmez ve müşteri sonsuza kadar engellenir.

### Nerede?

- **Kenarda:** Nginx ya da CDN, IP bazlı kaba sınır. Trafik uygulamana ulaşmaz.

```text
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
location /api/ { limit_req zone=api burst=20 nodelay; limit_req_status 429; }
```

Nginx aşımda varsayılan olarak 503 döner, `limit_req_status` bu yüzden var.

- **Uygulamada:** Kullanıcı, anahtar ve plan bazlı ince sınır. Java’da Bucket4j ile Redis, Node’da `rate-limiter-flexible` hazır çözümdür.

Login gibi uçlara daha sıkı sınır koy ve hem IP hem hesap bazında say. Yalnız IP, aynı ağdaki herkesi cezalandırır. Yalnız hesap, saldırganın kullanıcıyı kilitlemesine yarar.

### Redis çökerse

- **Açık kal:** İstekleri geçir. Normal API için doğru, sınırlayıcı yüzünden ürün durmamalı.
- **Kapalı kal:** Reddet. Login ya da pahalı işlemler için düşün.

## Aklında kalsın

- Sayaç paylaşılan yerde.
- Token bucket patlamaya izin verir, ortalamayı korur.
- Lua ile atomik.
- 429 ve `Retry-After`.
- Redis yokken ne olacağı önceden belli.

## Tuzaklar

- Load balancer arkasında bellek içi sayaç kullanmak.
- Uydurulabilen `X-Forwarded-For` değerine göre sınırlamak.

## Devamı sorulabilir

- Aynı anda kullanıcı ve IP bazlı sınırı nasıl uygularsın?
- Pahalı ve ucuz endpoint’leri tek kotada nasıl sayarsın?
