---
id: cs-prefix-sum-subarray-k
baslik: Toplamı k olan alt dizileri negatif sayılar varken nasıl sayarsın?
soru_en: Return how many contiguous subarrays sum to k. Why does a sliding window fail here?
konu: algoritma
zorluk: zor
onem: iyi
tur: kod
dakika: 15
etiketler: ["prefix-sum","hash-map","array"]
kaynaklar: ["ios:cs-prefix-sum-subarray-k"]
ilgili: ["cs-warm-two-sum-map","cs-sliding-window-longest-unique"]
sahip: w2
---
## Soru

**Negatif sayı içerebilen** bir dizi ve `k` veriliyor. Toplamı `k` olan kaç ardışık alt dizi var? Sliding window burada neden çalışmaz?

## İpuçları

1. `[1, -1, 1]` ve k = 1 için pencereyle dene. Ne zaman daraltacağını nasıl bilirsin?
2. Bir alt dizinin toplamı, iki baştan toplamın farkıdır.
3. Her konumda sor: daha önce kaç kez `prefix - k` gördüm?
4. Sayaç `Map`’ini `{0: 1}` ile başlat. Neden?

## Kısa cevap

Baştan o ana kadarki toplamı tutar, daha önce kaç kez `prefix - k` gördüğümü `Map`’ten okurum. ==Alt dizi toplamı iki prefix’in farkıdır, farkın k olması için eski prefix `prefix - k` olmalıdır.== Zaman ve bellek O(n).

## Cevap

### Pencere neden olmaz?

Sliding window, pencere büyüdükçe toplamın artmasına güvenir. Negatif sayı gelince büyütmek toplamı azaltabilir. Daraltma kararı için kural kalmaz.

### Desen: prefix sum ve hash map

```ts
function subarraySum(nums: readonly number[], k: number): number {
  const seen = new Map<number, number>([[0, 1]]) // boş başlangıç
  let prefix = 0
  let count = 0
  for (const n of nums) {
    prefix += n
    count += seen.get(prefix - k) ?? 0
    seen.set(prefix, (seen.get(prefix) ?? 0) + 1)
  }
  return count
}
```

### Elle yürüt: `[1, -1, 1]`, k = 1

```text
n    prefix  aranan  bulunan  sayaç
1    1       0       1        1
-1   0       -1      0        1
1    1       0       2        3
```

Üç alt dizi: ilk `[1]`, son `[1]` ve dizinin tamamı.

### İki kritik satır

- **`[[0, 1]]`:** index 0’dan başlayan alt dizileri saydırır.
- ==Önce ara, sonra ekle.== Tersini yaparsan k = 0 iken boş alt diziler de sayılır.

Bu, Two Sum ile aynı düşüncedir: eksik parçayı geçmişte ara.

### Kalıbın diğer kullanımları

- Çok sayıda aralık toplamı: `P[r + 1] - P[l]`, O(n) hazırlıktan sonra her sorgu O(1).
- k’ye bölünebilen toplam: prefix yerine `((prefix % k) + k) % k` sakla.
- Eşit sayıda 0 ve 1 içeren en uzun parça: 0’ı -1 say, her prefix’in **ilk** index’ini sakla.
- Matriste dikdörtgen toplamı: iki boyutlu prefix.

## Aklında kalsın

- Alt dizi toplamı: iki prefix’in farkı.
- `Map` 0’ı bir kez görmüş olarak başlar.
- Önce ara, sonra ekle.
- Negatif varsa pencere yok.

## Tuzaklar

- `Set` kullanmak. Aynı prefix birden çok kez görülebilir, adet gerekir.
- JavaScript’te `%` işleminin negatif sonuç verebildiğini unutmak.

## Devamı sorulabilir

- Sayı yerine en uzun alt diziyi istesem `Map`’te ne saklarsın?
- Bütün sayılar pozitif olsaydı O(1) bellekle çözer miydin?
