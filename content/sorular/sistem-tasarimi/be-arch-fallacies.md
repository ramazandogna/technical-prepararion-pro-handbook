---
id: be-arch-fallacies
baslik: Dağıtık sistemlerin 8 yanılgısı kodda nasıl hataya dönüşür?
soru_en: What are the eight fallacies of distributed computing, and how do they affect design?
konu: sistem-tasarimi
zorluk: kolay
onem: ek
tur: kavram
dakika: 5
etiketler: ["distributed-systems","network","timeout","architecture"]
kaynaklar: ["sbe:be-arch-fallacies"]
ilgili: ["be-arch-resilience","be-arch-monolith-micro","hata-enjeksiyonu"]
sahip: w6
---
## Soru

Dağıtık sistemlerde geliştiricilerin yanlışlıkla doğru saydığı sekiz varsayım var. Bunları say ve her birinin hangi hataya yol açtığını, karşı önlemini söyle. Bu koddaki varsayımları bul:

```ts
for (const id of orderIds) {
  const order = await fetch(`http://10.0.3.17:8080/orders/${id}`).then((r) => r.json())
  total += order.total
}
```

## İpuçları

1. 200 sipariş için kaç ağ gidiş dönüşü var?
2. Adres neden sabit IP? O makine değişirse?
3. İstek hiç dönmezse döngü ne yapar?

## Kısa cevap

Yanılgılar ağın güvenilir, gecikmesiz, sınırsız, güvenli, değişmez, tek yönetilen, bedava ve tek tip olduğunu sanmaktır. ==Uzak çağrı, yavaşlayabilen ve kaybolabilen bir fonksiyon çağrısı değildir; ayrı tasarım ister.== Timeout, toplu istek, TLS ve service discovery bunların karşılığıdır.

## Cevap

### Sekiz yanılgı ve karşılığı

| Yanılgı | Kodda görünen hata | Önlem |
|---|---|---|
| Ağ güvenilirdir | Timeout ve retry yok | Timeout, idempotent retry, circuit breaker |
| Gecikme sıfırdır | Döngü içinde tek tek çağrı | Toplu uç, paralel istek, cache |
| Bant genişliği sonsuzdur | Her cevapta 2 MB JSON | Sayfalama, yalnız gereken alan, sıkıştırma |
| Ağ güvenlidir | İç trafikte düz HTTP | TLS ya da mTLS, serviste yetki kontrolü |
| Topoloji değişmez | Sabit IP | DNS, service discovery |
| Tek yönetici vardır | Başka ekibin firewall kuralı sürprizi | Sözleşme, gözlemlenebilirlik, runbook |
| Taşıma maliyeti sıfırdır | Bölgeler arası trafik faturası | Aynı bölgede tut, veriyi yerinde işle |
| Ağ tek tiptir | Yalnız ofis ağında deneme | Standart protokol, yavaş ağda test |

### Örnek kodun sorunları

200 sipariş × 5 ms, sıralı 1 saniye eder. Adres sabit, trafik şifresiz, timeout yok, tek hata her şeyi düşürür. Düzeltme:

```ts
const res = await fetch(`${ORDERS_URL}/orders:batchGet`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ ids: orderIds }),
  signal: AbortSignal.timeout(2000),
})
if (!res.ok) throw new Error(`orders ${res.status}`)
const orders: { total: number }[] = await res.json()
const total = orders.reduce((sum, o) => sum + o.total, 0)
```

`ORDERS_URL`, `https://orders.internal` gibi bir ad taşır. Tek gidiş dönüş ve sınırlı bekleme vardır.

### Mimari etkisi

==Erişilebilirlikler çarpılır: her biri yüzde 99,9 olan beş servise sırayla bağımlı istek yaklaşık yüzde 99,5 erişilebilirdir.== Bu, servisi bölerken her ok için ödenen bedeldir. Zincir uzadıkça asenkron iletişim, cache ve fallback değer kazanır.

Gecikmede de benzer etki vardır. Bir sayfa 20 servisi paralel çağırıyorsa en yavaşını bekler. Her birinin p99’u kötü olsa bile isteklerin yaklaşık yüzde 18’i (1 - 0,99²⁰) en az bir yavaş cevaba denk gelir.

## Aklında kalsın

- Ağ kopar, yavaşlar, değişir, dinlenir, para tutar.
- Her uzak çağrıya timeout.
- Döngüde çağrı yerine toplu istek.
- Bağımlılık zinciri erişilebilirliği düşürür.

## Tuzaklar

- Sekiz maddeyi ezberden sayıp hiçbirine önlem söylememek.
- Yerelde her şey aynı makinedeyken ölçüp üretimde aynı hızı beklemek.

## Devamı sorulabilir

- Yavaş ağı yerelde nasıl taklit edersin?
- mTLS neyi kanıtlar, neyi kanıtlamaz?
