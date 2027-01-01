---
id: cs-warm-two-sum-map
baslik: Two Sum’ı O(n²)’den O(n)’e nasıl indirirsin?
soru_en: Return the indices of two different elements that add up to target. Start with brute force, then make it O(n).
konu: algoritma
zorluk: kolay
onem: sart
tur: kod
dakika: 8
etiketler: ["hash-map","two-pointers","array"]
kaynaklar: ["ios:cs-warm-two-sum-map"]
ilgili: ["be-dsa-patterns","alg-two-pointers-three-sum","cs-prefix-sum-subarray-k"]
sahip: w2
---
## Soru

`nums` ve `target` veriliyor. Toplamı `target` olan **iki farklı elemanın index’ini** döndür. Tam bir cevap olduğunu varsay. Önce kaba kuvveti söyle, sonra O(n) yap.

Örnek: `twoSum([2, 7, 11, 15], 9)` sonucu `[0, 1]`.

## İpuçları

1. Kaba kuvvette iç döngü her seferinde hangi soruyu soruyor?
2. `nums[i]` için gereken eş `target - nums[i]`. Bunu O(1)’de arayabilir misin?
3. Geçtiğin sayıların değerinden index’ine bir `Map` tut. Önce ara, sonra ekle.

## Kısa cevap

Geçtiğim sayıları değerden index’e giden bir `Map`’te tutarım ve her elemanda eksik kalan eşi ararım. ==İç döngünün yaptığı arama O(1)’e iner, toplam O(n) olur.== Bedeli O(n) bellektir.

## Cevap

### Desen: hash map ile tamamlayıcı arama

Kaba kuvvet bütün çiftleri dener: O(n²) zaman, O(1) bellek. İç döngü hep "`target - x` var mı?" diye sorar. Bu bir aramadır, hash map tam bu işi yapar.

```ts
function twoSum(nums: number[], target: number): [number, number] {
  const seen = new Map<number, number>() // değer -> index
  for (let i = 0; i < nums.length; i++) {
    const j = seen.get(target - nums[i])
    if (j !== undefined) return [j, i]
    seen.set(nums[i], i)
  }
  throw new Error('Çözüm yok')
}
```

### Adım adım

`[2, 7, 11, 15]`, hedef 9:

```text
i=0  x=2  eş 7 yok   map {2:0}
i=1  x=7  eş 2 var   sonuç [0, 1]
```

### İki ayrıntı

- ==Önce ara, sonra ekle.== `[3]` ve hedef 6 için önce ekleseydin 3 kendisiyle eşleşirdi. `[3, 3]` ise doğru çalışır, çünkü ikinci 3 birinciyi bulur.
- `j !== undefined` yaz, `if (j)` değil. Index 0 falsy’dir.

Zaman O(n), bellek O(n).

### Değişen soru, değişen çözüm

| Değişiklik | Yaklaşım |
| --- | --- |
| Dizi sıralı | iki uçtan two pointers, O(1) bellek |
| Çift sayısı isteniyor | değerden adede `Map` |
| Üç sayı | sırala, her eleman için two pointers, O(n²) |
| Toplamı k olan alt dizi | prefix sum ve `Map` |

## Aklında kalsın

- “Bunu tamamlayanı gördüm mü?” sorusu hash map demektir.
- Önce ara, sonra ekle.
- Index 0 falsy tuzağı.
- Sıralı dizide two pointers daha az bellek ister.

## Tuzaklar

- `if (seen.get(x))` yazmak.
- Index istenirken diziyi sıralamak. Özgün index’ler kaybolur.

## Devamı sorulabilir

- Bütün benzersiz çiftleri nasıl döndürürsün?
- Sayılar akış olarak gelirse ne değişir?
