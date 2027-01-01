---
id: cs-bit-manipulation
baslik: Herkesin çift olduğu dizide tek kalanı ek bellek olmadan nasıl bulursun?
soru_en: Every number appears twice except one. Find it in O(n) time and O(1) extra space.
konu: algoritma
zorluk: kolay
onem: ek
tur: kod
dakika: 5
etiketler: ["bit-manipulation","xor"]
kaynaklar: ["ios:cs-bit-manipulation"]
ilgili: ["cs-big-o-analysis","cs-warm-first-unique-char"]
sahip: w2
---
## Soru

Bir dizide her sayı **iki kez**, yalnızca biri bir kez geçiyor. O(n) zaman ve **O(1) ek bellek** ile hangisi bulur?

- a) Sıralayıp komşu çiftlere bakmak
- b) Bütün sayıları XOR’lamak
- c) `Map` ile saymak
- d) Toplamdan, benzersiz değerler toplamının iki katını çıkarmak

## İpuçları

1. O(1) ek bellek, değerleri saklayan her çözümü eler.
2. Hangi bit işlemi iki eşit sayıyı sıfıra çevirir?
3. Sıra önemli değilse çiftler yan yana olmasa da birbirini götürür.

## Kısa cevap

Doğru seçenek b. ==`x ^ x` sıfır, `x ^ 0` ise `x` eder ve sıra önemli değildir, bu yüzden çiftler birbirini götürür.== Geriye tek kalan sayı kalır.

## Cevap

### Çözüm

```ts
const singleNumber = (nums: readonly number[]): number =>
  nums.reduce((acc, n) => acc ^ n, 0)

singleNumber([4, 1, 2, 1, 2]) // 4
```

```text
4 ^ 1 ^ 2 ^ 1 ^ 2
= 4 ^ (1 ^ 1) ^ (2 ^ 2)
= 4 ^ 0 ^ 0
= 4
```

O(n) zaman, O(1) bellek.

### Diğerleri neden olmaz?

- **a:** O(n log n). Ya girdiyi değiştirir ya kopya ister.
- **c:** O(n) zaman ama O(n) bellek.
- **d:** Benzersizleri bulmak `Set` ister, yine O(n) bellek.

### Bilmeye değer işlemler

| İfade | Ne yapar? |
| --- | --- |
| `n & 1` | tek mi? |
| `n & (n - 1)` | en düşük 1 bitini siler |
| `flags \| mask` | biti açar |
| `flags & ~mask` | biti kapatır |
| `flags & mask` | bit açık mı? |

Pozitif bir sayı ikinin kuvvetiyse tek biti 1’dir, yani `n & (n - 1)` sıfır olur. Günlük kodda bitler en çok izin bayraklarında görülür: okuma 1, yazma 2, silme 4.

### JavaScript sınırı

==Bit işlemleri sayıyı 32 bit işaretli tam sayıya çevirir.== `2 ** 31 | 0` sonucu `-2147483648` olur. Kesirli kısım da atılır. Daha büyük değerler için `BigInt` kullan. `>>>` işaretsiz sağa kaydırır.

## Aklında kalsın

- XOR eşit çiftleri siler.
- `n & (n - 1)` en düşük 1’i siler.
- JavaScript’te sınır 32 bit.

## Tuzaklar

- Büyük id’lerde `| 0` ile tam sayıya çevirmek. Değer bozulur.
- Sayılar üçer kez geçiyorsa XOR’un çalışacağını sanmak.

## Devamı sorulabilir

- Tek geçen iki sayı olsaydı nasıl ayırırdın?
- 0’dan n’e kadar sayılardan biri eksikse XOR ile nasıl bulursun?
