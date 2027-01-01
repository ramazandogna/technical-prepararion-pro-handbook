---
id: cs-warm-valid-parentheses
baslik: Parantezlerin doğru kapandığını stack ile nasıl denetlersin?
soru_en: Return true if every bracket is closed by the same type in the correct order.
konu: algoritma
zorluk: kolay
onem: sart
tur: kod
dakika: 8
etiketler: ["stack","string"]
kaynaklar: ["ios:cs-warm-valid-parentheses"]
ilgili: ["cs-monotonic-stack","be-dsa-queue-deque"]
sahip: w2
---
## Soru

Yalnızca `()[]{}` içeren bir string veriliyor. Her parantez doğru türle ve doğru sırada kapanıyorsa `true` döndür.

Örnekler: `"()[]{}"` doğru, `"{[]}"` doğru, `"(]"` yanlış, `"([)]"` yanlış.

## İpuçları

1. En son açılan parantez ne zaman kapanmalı?
2. Son giren ilk çıkar davranışını hangi yapı verir?
3. Kapanıştan açılışa giden bir tablo kur. Kapanış gelince stack’in tepesi onun açılışı olmalı.
4. Döngü hatasız bitti ama stack boş değil. Cevap ne?

## Kısa cevap

Açılışı stack’e eklerim, kapanışta tepeyi alıp eşleşiyor mu diye bakarım. ==Sonunda stack boş olmalı, yoksa açık kalmış parantez vardır.== Zaman O(n), bellek O(n).

## Cevap

### Desen: stack

Parantezler iç içe geçer. En son açılan ilk kapanmalıdır, bu tam olarak LIFO’dur.

```ts
const OPENER: Record<string, string> = { ')': '(', ']': '[', '}': '{' }

function isValid(s: string): boolean {
  if (s.length % 2 === 1) return false
  const stack: string[] = []
  for (const ch of s) {
    const opener = OPENER[ch]
    if (opener === undefined) stack.push(ch)
    else if (stack.pop() !== opener) return false
  }
  return stack.length === 0
}
```

### `"([)]"` neden yanlış?

```text
(   stack: (
[   stack: ( [
)   tepe [, beklenen (   yanlış
```

### İki kenar durumu

- **Boş stack’te kapanış:** `")("`. `pop()` `undefined` döner ve hiçbir açılışa eşit olmaz. Ek kontrol gerekmez.
- **Açık kalan:** `"(("`. Döngü hata bulmaz, bu yüzden sonda `stack.length === 0` dönmelisin.

### Ne zaman sayaç yeter?

Tek tür parantez varsa bir sayaç yeterlidir: hiç eksiye düşmemeli ve sıfırda bitmeli. Bu O(1) bellektir. ==Birden çok türde sayaç yetmez, çünkü `"([)]"` ile `"([])"` ayrımını göremez.==

Metinde başka karakterler de varsa, örneğin `"fn(a[0])"`, açılış ya da kapanış olmayanları atla.

Aynı fikir HTML etiketi eşleştiren ayrıştırıcılarda ve editörlerin parantez vurgusunda kullanılır.

## Aklında kalsın

- İç içe yapı: stack.
- Kapanıştan açılışa tablo.
- Sonda stack boş mu diye bak.
- Tek türde sayaç yeter.

## Tuzaklar

- Döngü bitince doğrudan `true` dönmek.
- Her tür için ayrı sayaç tutmak.

## Devamı sorulabilir

- Geçerli yapmak için en az kaç parantez eklemek gerekir?
- Hatalı parantezin konumunu nasıl bildirirsin?
