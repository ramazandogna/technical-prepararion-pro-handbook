---
id: cs-trie-autocomplete
baslik: Önekle arama için trie nasıl yazılır, ne zaman gereksizdir?
soru_en: Implement a trie with insert and suggest(prefix, limit). When would you use it instead of filtering an array?
konu: algoritma
zorluk: zor
onem: ek
tur: kod
dakika: 18
etiketler: ["trie","string","prefix","dfs"]
kaynaklar: ["ios:cs-trie-autocomplete"]
ilgili: ["cs-graph-bfs-dfs-grid","cs-warm-debounce"]
sahip: w2
---
## Soru

`insert(word)` ve `suggest(prefix, limit)` metotları olan bir **trie** yaz. `suggest`, önekle başlayan en fazla `limit` kelime döndürsün. Diziyi filtrelemek yerine ne zaman bunu seçersin?

## İpuçları

1. Her düğüm iki şey tutar: harften çocuğa giden bir `Map` ve “burada bir kelime bitiyor” işareti.
2. `suggest` iki aşamadır: önek boyunca in, sonra oradan kelimeleri topla.
3. `limit` dolunca aramayı hemen kes.
4. Veri birkaç bin kelimeyse bu yapıya gerçekten gerek var mı?

## Kısa cevap

Trie, kelimeleri harf harf bir ağaçta tutar, ortak önekler aynı yolu paylaşır. ==Önek düğümüne ulaşmak yalnızca önek uzunluğuna bağlıdır, kelime sayısına bağlı değildir.== Birkaç bin kelimelik arayüzde düz `filter` yeter, trie büyük sözlük ve çok sorguda değer.

## Cevap

### Kod

```ts
class TrieNode {
  children = new Map<string, TrieNode>()
  isWord = false
}

class Trie {
  private readonly root = new TrieNode()

  insert(word: string): void {
    let node = this.root
    for (const ch of word) {
      let next = node.children.get(ch)
      if (!next) {
        next = new TrieNode()
        node.children.set(ch, next)
      }
      node = next
    }
    node.isWord = true
  }

  suggest(prefix: string, limit = 10): string[] {
    let node = this.root
    for (const ch of prefix) {
      const next = node.children.get(ch)
      if (!next) return []
      node = next
    }
    const out: string[] = []
    const collect = (n: TrieNode, path: string): void => {
      if (out.length >= limit) return
      if (n.isWord) out.push(path)
      for (const [ch, child] of n.children) {
        if (out.length >= limit) return
        collect(child, path + ch)
      }
    }
    collect(node, prefix)
    return out
  }
}
```

### isWord neden gerekli?

```text
c - a - r*        * kelime sonu
        └ t*
```

==İşaret olmazsa “car” kelimesi, “cart” yolunun içindeki bir ara düğümden ayırt edilemez.==

### Karmaşıklık

L kelime, P önek uzunluğu:

- `insert`: O(L).
- `suggest`: O(P) ile düğüme iniş, sonra gezilen alt ağaç. `limit` bunu keser.
- Bellek yüksektir: her düğüm bir nesne ve bir `Map`.

### Trie mi, filter mı?

| Durum | Seçim |
| --- | --- |
| Birkaç bin öğe, tarayıcı | `filter` ve `startsWith` |
| Sıralı, değişmeyen liste | binary search ile önek aralığı |
| Büyük sözlük, çok sorgu | trie |
| Gerçek ürün araması | backend’de arama index’i, istemcide debounce |

Trie ayrıca en uzun önek eşleşmesinde (IP yönlendirme) ve kelime oyunlarında kullanılır.

## Aklında kalsın

- Düğüm: çocuklar ve kelime sonu işareti.
- Önce öneke in, sonra topla.
- `limit` ile erken dur.
- Küçük veride `filter` yeter.

## Tuzaklar

- Öneri sırasını sormamak. Buradaki sıra ekleme sırasına bağlıdır.
- Büyük küçük harf ve Türkçe `İ` için normalleştirme yapmamak.

## Devamı sorulabilir

- Önerileri popülerliğe göre nasıl sıralarsın?
- Kelime silmeyi nasıl eklersin?
