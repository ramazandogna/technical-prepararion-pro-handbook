---
id: be-dsa-patterns
baslik: Bir algoritma sorusunda hangi kalıbı kullanacağını nasıl anlarsın?
soru_en: How do you recognise which pattern a coding problem needs?
konu: algoritma
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 7
etiketler: ["patterns","two-pointers","sliding-window","bfs","dfs"]
kaynaklar: ["sbe:be-dsa-patterns","repo:software-engineering-roadmap/gates/08-algorithms.md"]
ilgili: ["cs-warm-two-sum-map","cs-sliding-window-longest-unique","cs-graph-bfs-dfs-grid","cs-greedy-vs-dp-coins"]
sahip: w2
---
## Soru

Her cümle için ilk aklına gelen kalıbı ve veri yapısını söyle:

1. Toplamı hedefe eşit iki eleman bul.
2. Tekrarsız karakterli en uzun alt dizi.
3. Labirentte en az adımla çıkış.
4. Derslerin ön koşullarına göre sıralanması.
5. En sık geçen k kelime.
6. Bir tutarı en az sayıda parayla ödemek.

## İpuçları

1. Soruda iki şeye bak: girdinin özelliği (sıralı mı, ardışık mı, graf mı) ve istenen şey (en uzun, en kısa, kaç tane).
2. “Ardışık” ve “en uzun” birlikte geçiyorsa pencereyi düşün. “En az adım” geçiyorsa katman katman gezmeyi.
3. Bağımlılık varsa yönlü graf vardır. Her adımda en küçük ya da en büyük gerekiyorsa heap.
4. Seçimler birbirini etkiliyor ve aynı alt problem tekrar çıkıyorsa DP.

## Kısa cevap

Sırayla: hash map, sliding window, BFS, topolojik sıralama, heap, dynamic programming. ==Kalıbı soru metnindeki iki ipucu ele verir: girdinin yapısı ve istenen sonucun türü.== Önce kaba kuvveti ve maliyetini söyler, sonra tekrar eden işi hangi yapının kaldıracağını ararım.

## Cevap

### Tanıma tablosu

| Soruda görürsen | Dene |
| --- | --- |
| var mı, kaç kez, eşini bul | hash map, set |
| sıralı dizi, iki ya da üç eleman | two pointers |
| ardışık parça, en uzun, en kısa | sliding window |
| aralık toplamı, negatif sayı | prefix sum |
| en büyük k, sıradaki en küçük | heap |
| iç içe yapı, bir sonraki büyük | stack |
| en az adım, katman | BFS |
| bütün yollar, bağlı parça | DFS |
| bütün seçenekleri üret | backtracking |
| önce bu sonra şu | topolojik sıralama |
| aynı grupta mı, birleştir | union-find |
| sıralı ya da tek yönlü değişen koşul | binary search |
| önek arama | trie |
| en iyi değer, tekrar eden alt problem | DP |
| çakışan aralıklar | başlangıca göre sırala |

### İki iskelet

Hash map: “aradığım şeyi daha önce gördüm mü?”

```java
int[] twoSum(int[] nums, int target) {
    Map<Integer, Integer> seen = new HashMap<>();
    for (int i = 0; i < nums.length; i++) {
        Integer j = seen.get(target - nums[i]);
        if (j != null) return new int[] {j, i};
        seen.put(nums[i], i);
    }
    return new int[0];
}
```

Sliding window: sağı büyüt, kural bozulunca solu ilerlet.

```java
int longestUnique(String s) {
    Map<Character, Integer> last = new HashMap<>();
    int best = 0;
    for (int l = 0, r = 0; r < s.length(); r++) {
        char ch = s.charAt(r);
        if (last.containsKey(ch)) l = Math.max(l, last.get(ch) + 1);
        last.put(ch, r);
        best = Math.max(best, r - l + 1);
    }
    return best;
}
```

İkisi de O(n) zaman kullanır. Kaba kuvvet O(n²) olurdu.

### Mülakatta sıra

1. Soruyu kendi cümlenle tekrar et, kenar durumlarını sor: boş girdi, tekrar, negatif sayı, boyut.
2. Kaba kuvveti ve karmaşıklığını söyle.
3. ==Kaba kuvvetin hangi işi tekrar yaptığını bul.== Kalıp o tekrarı kaldıran şeydir.
4. Kodu yazarken sesli düşün, sonra küçük bir örnekle elle yürüt.
5. Zaman ve bellek karmaşıklığını sorulmadan söyle.

### Boyut da ipucudur

| n | Genelde yeten |
| --- | --- |
| 20 civarı | O(2ⁿ), backtracking |
| birkaç bin | O(n²) |
| 100 bin ve üstü | O(n log n) ya da O(n) |

## Aklında kalsın

- Girdinin yapısı ve istenen sonuç kalıbı seçer.
- Önce kaba kuvvet, sonra tekrar eden işi kaldır.
- Negatif sayı varsa toplam penceresi bozulur.
- Karmaşıklığı sorulmadan söyle.

## Tuzaklar

- Kalıbı bulunca soruyu netleştirmeden koda başlamak.
- Sessizce yazmak. Mülakatçı düşünceni göremez.

## Devamı sorulabilir

- Aynı soru hem heap hem sıralama ile çözülüyorsa nasıl seçersin?
- Greedy’nin doğru olduğunu nasıl savunursun?
