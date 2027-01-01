---
id: db-join-output
baslik: LEFT JOIN’de filtre ON’da mı WHERE’de mi? İki sorgu kaç satır döner?
soru_en: Given this data, how many rows does each query return, and why do they differ?
konu: veritabani
zorluk: kolay
onem: sart
tur: cikti
dakika: 5
etiketler: ["sql","join","left-join","null","postgresql"]
kaynaklar: ["ios:db-join-output"]
ilgili: ["be-data-sql-basics","db-window-functions-cte"]
sahip: w5
---
## Soru

Aşağıdaki verilerle iki sorgu kaçar satır döner? Aradaki farkın nedeni ne?

```sql
-- users:  (1,'Aya'), (2,'Ben'), (3,'Chen')
-- orders: (10, user_id 1, 'paid'), (11, user_id 1, 'refunded'), (12, user_id 2, 'refunded')

-- S1
SELECT u.name, o.id FROM users u
LEFT JOIN orders o ON o.user_id = u.id AND o.status = 'paid';

-- S2
SELECT u.name, o.id FROM users u
LEFT JOIN orders o ON o.user_id = u.id
WHERE o.status = 'paid';
```

## İpuçları

1. `LEFT JOIN` soldaki her satırı korur. `ON` yalnızca sağdan hangi satırların eşleşeceğine karar verir.
2. `WHERE`, join bittikten sonra çalışır. Siparişi olmayan kullanıcıda `o.status` nedir?
3. `NULL = 'paid'` yanlış değil, bilinmeyendir. `WHERE` yalnızca doğru olan satırı bırakır.
4. S2’de join sonucu Aya-10, Aya-11, Ben-12, Chen-NULL olur. Filtreyi şimdi uygula.

## Kısa cevap

S1 üç satır, S2 bir satır döner. ==`ON` hangi satırların eşleşeceğini, `WHERE` sonuçta hangi satırların kalacağını belirler.== S2’deki filtre, eşleşmeyen kullanıcıları eleyip `LEFT JOIN`’i `INNER JOIN`’e çevirir.

## Cevap

### S1: 3 satır

| name | id |
|---|---|
| Aya | 10 |
| Ben | NULL |
| Chen | NULL |

Ben’in siparişi var, ama `paid` değil. Eşleşme olmadığı için satırı `NULL` ile tamamlanır.

### S2: 1 satır

Önce join yapılır:

| name | o.id | o.status | `WHERE` sonucu |
|---|---|---|---|
| Aya | 10 | paid | kalır |
| Aya | 11 | refunded | elenir |
| Ben | 12 | refunded | elenir |
| Chen | NULL | NULL | bilinmeyen, elenir |

SQL’de üç mantık değeri vardır: doğru, yanlış, bilinmeyen. `NULL` ile her karşılaştırma bilinmeyen verir. `WHERE` yalnızca doğru olanı tutar.

### Kural

- Sağ tablodan neyin eşleşeceği: `ON`.
- Sonuçta neyin kalacağı: `WHERE`.

==`LEFT JOIN` yazıp sağ tabloyu `WHERE`’de filtrelediysen büyük olasılıkla bir hata vardır.== Tek istisna, eşleşmeyenleri arayan `WHERE o.id IS NULL`.

### Ödenmiş siparişi olmayan kullanıcılar

```sql
SELECT u.*
FROM users u
WHERE NOT EXISTS (
  SELECT 1 FROM orders o
  WHERE o.user_id = u.id AND o.status = 'paid'
);
```

`NOT IN (alt sorgu)` kullanma. Alt sorgu tek bir `NULL` dönerse koşul hiçbir satır için doğru olmaz ve sonuç boş gelir.

## Aklında kalsın

- `ON` eşleştirir, `WHERE` eler.
- `NULL` karşılaştırması bilinmeyendir.
- “Olmayanları bul” için `NOT EXISTS`.

## Tuzaklar

- İki sorgunun aynı sonucu verdiğini sanmak.
- `NULL` dönebilen alt sorguda `NOT IN` kullanmak.

## Devamı sorulabilir

- S2’yi, ödenmiş siparişi olmayan kullanıcılar da görünecek şekilde yaz.
- `INNER JOIN`’de filtreyi `ON` ya da `WHERE`’e koymak sonucu değiştirir mi?
