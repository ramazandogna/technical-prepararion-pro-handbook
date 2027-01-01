---
id: cs-sliding-window-longest-unique
baslik: Tekrarsız en uzun alt diziyi tek geçişte nasıl bulursun?
soru_en: Return the length of the longest substring without repeating characters.
konu: algoritma
zorluk: orta
onem: sart
tur: kod
dakika: 12
etiketler: ["sliding-window","hash-map","string"]
kaynaklar: ["ios:cs-sliding-window-longest-unique"]
ilgili: ["cs-prefix-sum-subarray-k","be-dsa-patterns","alg-two-pointers-three-sum"]
sahip: w2
---
## Soru

Bir string içinde karakterleri tekrar etmeyen en uzun **ardışık** parçanın uzunluğunu döndür.

`"abcabcbb"` için 3, `"pwwkew"` için 3, `"abba"` için 2.

## İpuçları

1. Cevap ardışık bir aralık. Sağ ucu büyütüp gerektiğinde sol ucu ilerletebilir misin?
2. Her karakterin en son görüldüğü index’i bir `Map`’te tut.
3. Tekrar gelince sol ucu önceki konumun bir sağına taşı.
4. `"abba"` örneğinde son `a` geldiğinde önceki `a` pencerenin dışındadır. Sol uç geri gitmemeli.

## Kısa cevap

Tekrarsız bir pencere tutar, sağ ucu birer birer büyütürüm. Karakter pencerenin içinde tekrar ederse sol ucu önceki konumun sağına atlatırım. ==Sol uç asla geri gitmez, bu yüzden toplam O(n)’dir.==

## Cevap

### Desen: değişken boyutlu sliding window

Pencere kurala uyuyorsa büyüt, bozulunca soldan daralt. Bu, kuralın büyüdükçe yalnızca bozulabildiği sorularda çalışır: tekrar bir kez girdiyse pencereyi büyütmek onu gidermez.

```ts
function longestUnique(s: string): number {
  const lastSeen = new Map<string, number>()
  let left = 0
  let best = 0
  for (let right = 0; right < s.length; right++) {
    const ch = s[right]
    const prev = lastSeen.get(ch)
    if (prev !== undefined && prev >= left) left = prev + 1
    lastSeen.set(ch, right)
    best = Math.max(best, right - left + 1)
  }
  return best
}
```

### prev >= left neden şart?

```text
"abba"
right=2 (b)  önceki b index 1, left = 2
right=3 (a)  önceki a index 0, pencere dışında
             kontrol olmasa left = 1 olur, pencere "bba" çıkar ve 3 döner
```

==Map eski konumları da tutar, pencerenin içinde olup olmadığını sen denetlersin.==

### Karmaşıklık

Zaman O(n). Bellek O(min(n, alfabe boyutu)). Kaba kuvvet bütün aralıkları denediği için en az O(n²) olur.

### Genel iskelet

“En fazla k farklı karakter” gibi sorularda sayaç tutup solu adım adım ilerletirsin:

```ts
function longestWithKDistinct(s: string, k: number): number {
  const counts = new Map<string, number>()
  let left = 0
  let best = 0
  for (let right = 0; right < s.length; right++) {
    counts.set(s[right], (counts.get(s[right]) ?? 0) + 1)
    while (counts.size > k) {
      const n = counts.get(s[left])! - 1
      if (n === 0) counts.delete(s[left])
      else counts.set(s[left], n)
      left++
    }
    best = Math.max(best, right - left + 1)
  }
  return best
}
```

### Ne zaman çalışmaz?

Toplamı k olan alt dizi arıyorsun ve sayılar negatif olabiliyorsa pencere işe yaramaz. Büyütmek toplamı azaltabilir, ne zaman daraltacağını bilemezsin. Orada prefix sum kullanılır.

## Aklında kalsın

- Ardışık ve en uzun: sliding window.
- Büyüt, bozulunca daralt.
- Sol uç geri gitmez.
- Kural tek yönlü bozulmuyorsa pencere çalışmaz.

## Tuzaklar

- `prev >= left` kontrolünü unutmak.
- Substring (ardışık) ile subsequence (ardışık olmayan) kavramını karıştırmak.

## Devamı sorulabilir

- Uzunluk yerine parçanın kendisini nasıl döndürürsün?
- Hedef karakterlerin hepsini içeren en kısa pencereyi nasıl bulursun?
