---
id: ip-handling-mistakes
baslik: Mülakatın ortasında yaklaşımının yanlış olduğunu fark ettin: nasıl toparlarsın?
soru_en: While testing, you realise your whole approach is wrong for one category of input. How do you handle it?
konu: mulakat-sureci
zorluk: kolay
onem: iyi
tur: davranis
dakika: 3
etiketler: ["hata","toparlanma","sogukkanlilik","sliding-window","prefix-sum"]
kaynaklar: ["ios:ip-handling-mistakes"]
ilgili: ["ip-being-stuck","ip-testing-your-solution","beh-failure-mistake"]
sahip: w7
---
## Soru

Test ederken bütün yaklaşımının bir girdi türünde yanlış olduğunu fark ettin. Örneğin negatif sayılar sliding window çözümünü bozuyor. **Nasıl davranırsın?**

## İpuçları

1. Soğukkanlılık da puanlanır.
2. Tek bir durum mu bozuk, yoksa yaklaşımın dayandığı varsayım mı?
3. Var olan kod uyarlanabilir mi, yön mü değiştirmelisin? Kalan süre ne diyor?

## Kısa cevap

Hatayı adıyla söyler, ne kadarını bozduğuna bakar ve kalan süreye göre uyarlar ya da yön değiştiririm. Sonra bozulan örneği yeniden denerim. ==Kendi hatanı sakince bulup toparlamak, üretim sorununda nasıl davranacağını gösterir.==

## Cevap

### Dört adım

1. **Adını koy.** “This breaks with negative numbers: shrinking the window no longer guarantees a smaller sum.” Tekrar tekrar özür dilemene gerek yok.
2. **Kapsamı belirle.** Tek durumsa bir kontrol yeter. Varsayım bozulduysa yaklaşım değişir.
3. **Süreye göre karar ver.** Zaman varsa yön değiştir, yoksa sınırı söyle ve çözümü anlat.
4. **Bozulan örneği yeniden dene.**

### Örnek: neden yaklaşım değişmeli?

Sliding window, “sağa genişletince toplam büyür, soldan daraltınca küçülür” varsayımına dayanır. Toplamı hedefe **eşit** bir alt dizi ararken negatif sayı bu varsayımı yıkar:

```text
nums = [4, -3, 2], hedef = 3
pencere [4]   toplam 4 > 3  →  daralt, 4 atılır
ama doğru cevap [4, -3, 2] = 3, pencere onu artık bulamaz
```

Prefix sum ve hash map toplamın artmasını gerektirmez:

```ts
function hasSubarraySum(nums: number[], target: number): boolean {
  const seen = new Set([0])
  let sum = 0
  for (const n of nums) {
    sum += n
    if (seen.has(sum - target)) return true
    seen.add(sum)
  }
  return false
}
```

Hâlâ O(n), ama artık O(n) ek alan kullanır. Bu bedeli de söyle.

### Süre yoksa

```text
"With three minutes left I won't rewrite it. This version is correct for
 non-negative input. For negatives I'd use prefix sums with a hash set."
```

### Sözlü hatada da aynısı

“Actually, I said `Promise.all` cancels the others. It doesn't, it just rejects early. Let me correct that.” ==Düzeltilen yanlış unutulur, savunulan yanlış nota geçer.==

## Aklında kalsın

- Hatayı düz bir cümleyle söyle.
- Yerel düzeltme mi, yön değişikliği mi?
- Kararı kalan süre belirler.
- Bozulan örneği yeniden dene.

## Tuzaklar

- Bildiğin bir hatayı mülakatçı görmez umuduyla saklamak.
- Uzun uzun özür dilemek.

## Devamı sorulabilir

- Mülakatçı hatayı senden önce söylerse ne yaparsın?
