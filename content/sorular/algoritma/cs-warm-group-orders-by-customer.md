---
id: cs-warm-group-orders-by-customer
baslik: Sipariş listesinden müşteri başına toplamı tek geçişte nasıl çıkarırsın?
soru_en: Return one entry per customer with total spend and order count, sorted by total, counting only paid orders.
konu: algoritma
zorluk: kolay
onem: sart
tur: kod
dakika: 10
etiketler: ["hash-map","aggregation","sorting"]
kaynaklar: ["ios:cs-warm-group-orders-by-customer"]
ilgili: ["cs-warm-dedupe-latest-by-key","fe-js-collections","fe-coding-array-object"]
sahip: w2
---
## Soru

Düz bir sipariş listesi geliyor. Müşteri başına toplam harcama ve sipariş sayısı döndür, toplamı büyük olan önce gelsin. Yalnızca `paid` siparişler sayılsın.

```ts
type Order = { id: string; customerId: string; amount: number; status: 'paid' | 'refunded' }
type CustomerTotal = { customerId: string; total: number; orders: number }
```

## İpuçları

1. Listeyi gezerken “bu müşterinin şimdiki toplamı” bilgisine O(1)’de ulaşmalısın.
2. Anahtarı `customerId` olan bir `Map` kullan. İade edilenleri döngü içinde atla.
3. Döngüden sonra `map.values()` değerlerini diziye çevirip sayısal karşılaştırıcıyla sırala.
4. Toplamlar eşitse sıra ne olacak? İkinci bir ölçüt ekle.

## Kısa cevap

Siparişleri tek geçişte `customerId` anahtarlı bir `Map`’te toplar, sonra değerleri sıralarım. ==Müşteri başına listeyi yeniden filtrelemek O(n·m) olurdu, `Map` ile O(n) yeter.== Sıralama m müşteri için O(m log m) ekler.

## Cevap

### Desen: anahtara göre toplama

```ts
function totalsByCustomer(orders: Order[]): CustomerTotal[] {
  const totals = new Map<string, CustomerTotal>()
  for (const o of orders) {
    if (o.status !== 'paid') continue
    let t = totals.get(o.customerId)
    if (!t) {
      t = { customerId: o.customerId, total: 0, orders: 0 }
      totals.set(o.customerId, t)
    }
    t.total += o.amount
    t.orders += 1
  }
  return [...totals.values()].sort(
    (a, b) => b.total - a.total || a.customerId.localeCompare(b.customerId),
  )
}
```

`||` ile eklenen ikinci ölçüt eşitlikte sırayı sabitler. Aynı girdi her zaman aynı çıktıyı verir.

### Karmaşıklık

n sipariş, m müşteri: zaman O(n + m log m), ek bellek O(m).

### Söylemeye değer noktalar

- **Para:** `0.1 + 0.2` tam 0.3 etmez. ==Tutarları kuruş gibi en küçük birimde tam sayı sakla==, yalnızca gösterirken böl.
- **Neden `Map`?** Düz nesnede `__proto__` gibi bir müşteri kimliği sorun çıkarır.
- **Karşılaştırıcı:** `sort()` argümansız çağrılırsa değerleri string gibi karşılaştırır.
- **Hazır yol:** ES2024’te `Map.groupBy(orders, (o) => o.customerId)` var. Ama önce bütün grupları bellekte tutar, toplam için bu gereksizdir.

### 10 milyon satır gelirse?

Aynı döngü akış üzerinde de çalışır, çünkü bellekte siparişler değil yalnızca müşteri toplamları durur. Müşteri sayısı da sığmıyorsa `customerId` hash’ine göre parçalara böl ya da işi veritabanına bırak:

```sql
SELECT customer_id, SUM(amount) AS total, COUNT(*) AS orders
FROM orders
WHERE status = 'paid'
GROUP BY customer_id
ORDER BY total DESC, customer_id;
```

## Aklında kalsın

- Anahtara göre topla: `Map`, tek geçiş.
- Filtreyi döngünün içinde yap.
- Para tam sayı olarak tutulur.
- Eşitlik için ikinci ölçüt ekle.

## Tuzaklar

- Her müşteri için `orders.filter(...)` çağırmak.
- `reduce` içinde her adımda nesneyi yaymak. O(n·m) olur.

## Devamı sorulabilir

- Her müşterinin son sipariş tarihini de nasıl eklersin?
- Yalnızca en çok harcayan 10 müşteri gerekirse?
