---
id: cs-warm-first-unique-char
baslik: Bir string’de yalnızca bir kez geçen ilk karakteri nasıl bulursun?
soru_en: Return the index of the first character that appears exactly once, or -1.
konu: algoritma
zorluk: kolay
onem: iyi
tur: kod
dakika: 8
etiketler: ["hash-map","string","counting"]
kaynaklar: ["ios:cs-warm-first-unique-char"]
ilgili: ["cs-hashmap-group-anagrams","cs-heap-top-k"]
sahip: w2
---
## Soru

Bir string’de tam bir kez geçen **ilk karakterin index’ini** döndür, yoksa -1.

`"leetcode"` için 0, `"loveleetcode"` için 2, `"aabb"` için -1.

## İpuçları

1. Bir karakterin tek olduğunu, string’in sonunu görmeden bilebilir misin?
2. İlk geçişte her karakteri say.
3. İkinci geçişte string’i baştan gez, sayısı 1 olan ilk yeri döndür.

## Kısa cevap

Önce bütün karakterleri sayarım, sonra string’i baştan gezip sayısı 1 olan ilkini döndürürüm. ==Tek olup olmadığı string’in tamamına bağlıdır, bu yüzden iki geçiş gerekir.== Zaman O(n), bellek farklı karakter sayısı kadardır.

## Cevap

### Desen: say, sonra sor

```ts
function firstUniqChar(s: string): number {
  const counts = new Map<string, number>()
  for (let i = 0; i < s.length; i++) {
    counts.set(s[i], (counts.get(s[i]) ?? 0) + 1)
  }
  for (let i = 0; i < s.length; i++) {
    if (counts.get(s[i]) === 1) return i
  }
  return -1
}
```

İkinci geçiş `Map` üzerinde değil string üzerinde yapılır. Aradığın şey index’tir ve “ilk”, string’deki sıraya göredir.

### Karmaşıklık

Zaman O(n), bellek O(k), k farklı karakter sayısı. Girdi yalnızca `a-z` ise 26 elemanlı sabit dizi yeter.

`s.indexOf(ch) === s.lastIndexOf(ch)` her karakter için çalışır ama O(n²) olur.

### Emoji gelirse

`s[i]` UTF-16 birimi verir, emoji iki birim tutar. ==`for...of` ise karakteri bütün verir, iki yöntemi karıştırırsan sayımlar uyuşmaz.== Emoji önemliyse iki geçişte de `const chars = [...s]` üzerinde çalış ve dönen index’in bu diziye ait olduğunu söyle.

### Akış sürümü

Karakterler tek tek gelir ve her gelişte ilk tek karakter sorulur. Sayım ve bir kuyruk tut: kuyruğun başındaki karakterin sayısı 1’i geçtiyse at. Her karakter kuyruğa en fazla bir kez girer, ekleme başına maliyet amortized O(1) olur.

## Aklında kalsın

- Önce say, sonra string’i gez.
- İki geçiş hâlâ O(n).
- Alfabeyi sor: `a-z` mi, Unicode mu?

## Tuzaklar

- Düz nesnenin anahtar sırasına güvenmek. Rakam gibi görünen anahtarlar öne geçer.
- Boş string’i unutmak. Cevap -1.

## Devamı sorulabilir

- En sık geçen karakteri aynı kalıpla nasıl bulursun?
- Büyük küçük harf farkı yok sayılırsa Türkçede `I` ve `i` ne yapar?
