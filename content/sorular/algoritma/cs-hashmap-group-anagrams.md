---
id: cs-hashmap-group-anagrams
baslik: Anagram kelimeleri hangi anahtarla gruplarsın?
soru_en: Group the words that are anagrams of each other. Which key do you use, and what does it cost?
konu: algoritma
zorluk: orta
onem: sart
tur: kod
dakika: 10
etiketler: ["hash-map","string","canonical-key"]
kaynaklar: ["ios:cs-hashmap-group-anagrams"]
ilgili: ["cs-warm-first-unique-char","cs-warm-group-orders-by-customer","be-dsa-hashmap"]
sahip: w2
---
## Soru

Küçük harfli kelimelerden oluşan dizide anagram olanları grupla. Sıra önemli değil.

`["eat","tea","tan","ate","nat","bat"]` için `[["eat","tea","ate"],["tan","nat"],["bat"]]`.

## İpuçları

1. Anagramlar aynı harfleri aynı sayıda içerir. Hepsi için aynı olan tek bir değer üretebilir misin?
2. O değeri `Map` anahtarı yap, kelimeyi grubuna ekle.
3. En kısa anahtar: harfleri sırala. Daha hızlısı: 26 harfin sayısı.
4. Sayıları ayraçsız birleştirirsen `1,11` ile `11,1` ne olur?

## Kısa cevap

Her kelimeden, anagramlarında aynı çıkan bir anahtar üretir ve `Map`’te gruplarım. ==Anahtar sıralanmış harfler ya da harf sayıları olabilir.== Sıralama O(k log k), sayma O(k) sürer, k kelime uzunluğudur.

## Cevap

### Desen: türetilmiş anahtarla gruplama

İki kelimeyi birbiriyle karşılaştırmak O(n²) çift demektir. Ortak bir biçime çevirmek bunu tek geçişe indirir.

```ts
function groupAnagrams(words: readonly string[]): string[][] {
  const groups = new Map<string, string[]>()
  for (const word of words) {
    const key = letterKey(word)
    const group = groups.get(key)
    if (group) group.push(word)
    else groups.set(key, [word])
  }
  return [...groups.values()]
}

function letterKey(word: string): string {
  const counts = new Array<number>(26).fill(0)
  for (let i = 0; i < word.length; i++) counts[word.charCodeAt(i) - 97]++
  return counts.join(',') // ayraç şart
}
```

### Hangi anahtar?

| Anahtar | Zaman | Ne zaman? |
| --- | --- | --- |
| `[...word].sort().join('')` | O(n·k log k) | kısa kelime, hızlı yazım |
| 26 sayı | O(n·k) | uzun kelime, sabit alfabe |

Mülakatta önce kısa olanı yaz, sonra log terimini nasıl kaldıracağını söyle. Bellek iki durumda da O(n·k).

### Ayraç neden gerekli?

`counts.join('')` yazarsan “1 a, 11 b” ile “11 a, 1 b” aynı başlangıcı üretir: `111...`. ==Ayraç iki farklı sayımın aynı anahtara düşmesini önler.==

### Türkçe harf gelirse?

26’lık dizi `ç`, `ğ`, `ş` için bozulur. Sıralanmış harf anahtarı her Unicode karakterde çalışır: `[...word.normalize('NFC')].sort().join('')`. `normalize` gerekir, çünkü `ş` tek karakter ya da `s` ile ayrı işaret olarak gelebilir.

### Aynı kalıp nerede?

- Büyük küçük harf ve boşluk farkını yok sayarak tekrar eden kayıtları bulmak.
- URL’leri sorgu parametrelerini sıralayarak cache anahtarına çevirmek.

## Aklında kalsın

- Eş sayılanlara aynı anahtarı ver.
- `Map<anahtar, dizi>` ile tek geçiş.
- Sayım anahtarında ayraç kullan.
- Alfabe varsayımını sor.

## Tuzaklar

- Diziyi anahtar yapmak. `Map` diziyi referansla karşılaştırır, hiçbir grup birleşmez.
- Harflerin ASCII kodlarını toplayıp anahtar yapmak. Farklı kelimeler aynı toplamı verebilir.

## Devamı sorulabilir

- Yalnızca iki kelimenin anagram olduğunu nasıl kontrol edersin?
- Uzun bir metinde bir kelimenin anagramlarını nasıl bulursun?
