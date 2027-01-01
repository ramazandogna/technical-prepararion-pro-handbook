---
id: sd-rate-limiting
baslik: API 10 instance’ta çalışıyor. Dakikada 100 istek sınırını nasıl uygularsın?
soru_en: Design rate limiting for a public API: 100 requests per minute per API key, across 10 instances. Which algorithm, where does the state live, and what does the client see?
konu: sistem-tasarimi
zorluk: orta
onem: iyi
tur: tasarim
dakika: 8
etiketler: ["rate-limiting","token-bucket","redis","lua","api"]
kaynaklar: ["ios:sd-rate-limiting"]
ilgili: ["be-rate-limiting-realtime","be-api-rate-limit","be-arch-api-gateway","sec-brute-force"]
sahip: w6
---
## Soru

Herkese açık bir API’de her API key için **dakikada 100 istek** sınırı koyacaksın. API 10 instance üzerinde çalışıyor. Hangi algoritmayı seçersin, sayaç nerede durur, sınırı aşan client ne görür?

## İpuçları

1. Sabit dakika penceresi kullanırsan 0:59’da ve 1:00’da gelen istekler toplam kaç olabilir?
2. Her instance kendi belleğinde sayarsa gerçek sınır kaça çıkar?
3. “Oku, kontrol et, artır” üç ayrı adımsa aynı anda gelen iki istek ne yapar?
4. Redis’e ulaşılamıyorsa isteği kabul mü edersin, ret mi?

## Kısa cevap

Token bucket seçer, durumu Redis’te tutar ve kontrol ile azaltmayı tek Lua script’inde yaparım. Sınırı aşan istek `429` ve `Retry-After` alır. ==Instance başına bellek sayacı, sınırı instance sayısıyla çarpar.==

## Cevap

### Algoritmalar

| Algoritma | Nasıl | Artısı | Eksisi |
|---|---|---|---|
| Fixed window | Dakika başına sayaç | En basit | Sınırda 2 kat patlama |
| Sliding log | Her isteğin zamanını sakla | Kesin | Bellek istekle büyür |
| Sliding counter | Önceki pencereyi oranıyla kat | Ucuz, iyi yaklaşım | Kesin değil |
| Token bucket | Kova sabit hızda dolar, istek jeton alır | Kısa patlamaya izin verir | İki parametre ayarlanır |
| Leaky bucket | Kuyruk sabit hızda boşalır | Çıkışı düzler | Bekleme ekler |

```text
fixed window'un açığı:
  0:59 -> 100 istek    1:00 -> 100 istek    = 2 saniyede 200 istek
```

Token bucket’ta kapasite patlamayı, dolma hızı ortalamayı belirler. Leaky bucket, kırılgan bir dış servise **senin** attığın istekleri düzlemek için uygundur.

### Ortak ve atomik durum

10 instance ayrı ayrı 100 sayarsa gerçek sınır 1.000’dir. Durumu Redis’e al. Redis script’i tek parça çalıştırdığı için araya başka istek giremez:

```text
-- KEYS[1] = rl:{apiKey}   ARGV: kapasite, saniyede dolan jeton
local cap, rate = tonumber(ARGV[1]), tonumber(ARGV[2])
local t = redis.call('TIME')
local now = tonumber(t[1]) + tonumber(t[2]) / 1e6

local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local tokens = tonumber(b[1]) or cap
local ts = tonumber(b[2]) or now

tokens = math.min(cap, tokens + (now - ts) * rate)
local allowed = tokens >= 1 and 1 or 0
if allowed == 1 then tokens = tokens - 1 end

redis.call('HSET', KEYS[1], 'tokens', tostring(tokens), 'ts', tostring(now))
redis.call('EXPIRE', KEYS[1], math.ceil(cap / rate) + 1)
return { allowed, tostring(tokens) }
```

Dakikada 100 için `cap = 100`, `rate = 100 / 60`. Saat Redis’ten alındığı için instance’ların saat farkı sonucu bozmaz.

Daha basit yol, dakikayı key’e koyup `INCR` ve `EXPIRE` kullanmaktır. Patlama sorununu kabul edersin.

### Client ne görür?

```text
HTTP/1.1 429 Too Many Requests
Retry-After: 12
Content-Type: application/json

{ "error": { "code": "rate_limited", "message": "12 saniye sonra dene" } }
```

Kalan hakkı bildiren header’lar için ortak bir RFC henüz yok. IETF taslağı `RateLimit-Policy` ve `RateLimit` alanlarını tanımlıyor. Eski taslaklardan kalan `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` üçlüsü ve `X-RateLimit-*` hâlâ yaygın. Birini seç, belgele.

### Kararlar

- **Nerede?** Kaba sınır gateway’de, iş başlamadan. İnce sınır (uç nokta, plan) uygulamada.
- **Kime göre?** API key ya da kullanıcı. IP yalnız girişsiz trafikte, çünkü bir ofisin tamamı aynı IP’den çıkabilir.
- **Ağır uçlar** daha çok jeton harcar: arama 1, rapor 20.
- **Redis düşerse**: genel API’de çoğunlukla kabul et (fail open) ve instance içi kaba sınıra geç. Giriş denemesi gibi güvenlik sınırında reddetmek (fail closed) düşünülür.
- ==Rate limiting kimin istediğine, load shedding sunucunun ne kadar dolu olduğuna bakar.== İkisi birbirinin yerine geçmez.

## Aklında kalsın

- Token bucket: patlama + ortalama.
- Durum ortak, güncelleme atomik.
- `429` ve `Retry-After`.
- Redis düşünce ne olacağını önceden seç.

## Tuzaklar

- `GET` ile okuyup ayrı `SET` ile yazmak. İki istek aynı değeri görür.
- `INCR`’den sonra `EXPIRE` çalışmadan çökmek: sayaç hiç sıfırlanmaz. Script kullan.

## Devamı sorulabilir

- Giriş denemelerini API çağrılarından nasıl farklı sınırlarsın?
- Çok yüksek trafikte her istekte Redis’e gitmekten nasıl kaçınırsın?
