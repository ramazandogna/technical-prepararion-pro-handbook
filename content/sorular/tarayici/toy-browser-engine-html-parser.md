---
id: toy-browser-engine-html-parser
baslik: Tarayıcı HTML metnini ağaca nasıl çevirir? Küçük bir parser yaz
soru_en: How does a browser engine turn an HTML string into a DOM tree? Write a small parser, and say where a real one differs.
konu: tarayici
zorluk: zor
onem: iyi
tur: kod
dakika: 20
etiketler: ["html","parser","dom","tokenizer","recursion"]
kaynaklar: ["repo:content/kaynak/repolar/toy-browser-engine/README.md"]
ilgili: ["fe-critical-rendering-path","lang-lexing-parsing-ast","cs-warm-valid-parentheses","fe-browser-architecture"]
sahip: w3
---
## Soru

`parse(html)` yaz: HTML metnini element, text ve comment node’larından oluşan bir ağaca çevirsin. `<br>` gibi kapanmayan etiketleri ve attribute’ları tanısın, kapanmamış etikette çökmek yerine uyarı toplasın. Sonra gerçek bir tarayıcının neyi farklı yaptığını anlat.

```text
<ul class="menu"><li>Ev<br></li><li><a href="/hakkinda">Hakkında</a></ul><!-- son -->
```

## İpuçları

1. İki iş var: metni parçalara ayırmak ve parçaları ağaca yerleştirmek.
2. Yeni gelen node kimin çocuğu? O an açık olan elementleri hangi veri yapısı tutar?
3. Açılış etiketi yığına girer, kapanış etiketi yığından çıkarır. `<br>` neden hiç girmemeli?
4. `<` gördüğünde dört olasılık var: comment, kapanış, açılış ya da düz metin. Kapanış gelince eşini yığında yukarıdan aşağı ara.

## Kısa cevap

Parser iki aşamalıdır: tokenizer metni etiket, metin ve comment parçalarına böler, tree builder bunları ağaca yerleştirir. ==Açık elementler bir yığında durur, yeni node her zaman yığının tepesindekinin çocuğu olur.== Tarayıcı farkı hatada gösterir: HTML standardı bozuk girdinin bile hangi ağacı üreteceğini tanımlar.

## Cevap

### Akış

```text
"<li>Ev<br></li>"
   tokenizer    -> [<li>] ["Ev"] [<br>] [</li>]
   tree builder -> yığın: ul > li   "Ev" ve br, li'nin çocuğu; </li> li'yi yığından çıkarır
```

### Kod

```js
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img',
  'input', 'link', 'meta', 'source', 'track', 'wbr'])

export function parse(html) {
  let i = 0
  const root = { type: 'root', children: [] }
  const stack = [root] // açık elementler
  const warnings = []
  const top = () => stack.at(-1)

  while (i < html.length) {
    const rest = html.slice(i)

    if (rest.startsWith('<!--')) { // comment
      const end = html.indexOf('-->', i + 4)
      top().children.push({ type: 'comment', text: html.slice(i + 4, end === -1 ? undefined : end) })
      i = end === -1 ? html.length : end + 3

    } else if (/^<\/[a-z]/i.test(rest)) { // kapanış etiketi
      const end = html.indexOf('>', i)
      if (end === -1) { warnings.push('bitmemiş etiket'); break }
      const name = html.slice(i + 2, end).trim().toLowerCase()
      const at = stack.findLastIndex((n) => n.name === name)
      if (at > 0) {
        for (const n of stack.slice(at + 1)) warnings.push(`kapanmamış <${n.name}>`)
        stack.length = at // eşine kadar hepsini kapat
      } else {
        warnings.push(`eşi olmayan </${name}>`)
      }
      i = end + 1

    } else if (/^<[a-z]/i.test(rest)) { // açılış etiketi
      const m = /^<([a-z][a-z0-9-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/i.exec(rest)
      if (!m) { warnings.push('bitmemiş etiket'); break }
      const node = { type: 'element', name: m[1].toLowerCase(), attrs: parseAttrs(m[2]), children: [] }
      top().children.push(node)
      if (!VOID.has(node.name)) stack.push(node)
      i += m[0].length

    } else { // metin
      const next = html.indexOf('<', i + 1)
      const end = next === -1 ? html.length : next
      top().children.push({ type: 'text', text: html.slice(i, end) })
      i = end
    }
  }
  for (const n of stack.slice(1)) warnings.push(`kapanmamış <${n.name}>`)
  return { root, warnings }
}

function parseAttrs(src) {
  const attrs = {}
  const re = /([^\s=\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g
  for (const [, key, dq, sq, bare] of src.matchAll(re)) attrs[key.toLowerCase()] = dq ?? sq ?? bare ?? ''
  return attrs
}
```

Sorudaki girdi için sonuç, ikinci `li` kapanmadığı halde doğru bir ağaç ve tek bir uyarıdır:

```text
root
  ul {class: menu}
    li
      "Ev"
      br
    li
      a {href: /hakkinda}
        "Hakkında"
  comment " son "
uyarı: kapanmamış <li>
```

Aynı işi özyineleme ile de yapabilirsin: `parseElement` kendi çocukları için kendini çağırır. Orada yığını çağrı yığını tutar, çok derin HTML’de taşma riski doğar.

### Tarayıcı neyi farklı yapar?

==XML parser bozuk girdiyi reddeder, HTML parser onarır.== Chrome’un aynı girdilere verdiği sonuç:

| Girdi | Oluşan ağaç |
|---|---|
| `<p>bir<p>iki` | `<p>bir</p><p>iki</p>` |
| `<b>kalın <i>ikisi</b> italik</i>` | `<b>kalın <i>ikisi</i></b><i> italik</i>` |
| `<table>merhaba<tr><td>1</table>` | `merhaba<table><tbody><tr><td>1</td></tr></tbody></table>` |

- `p`, `li` ve `td` gibi elementler yenisi gelince kendiliğinden kapanır. Bizim parser iç içe koyardı.
- Yanlış iç içe geçmiş biçim etiketleri yeniden kurulur.
- Tabloda yeri olmayan metin dışarı alınır, eksik `tbody` eklenir.

Ayrıca gerçek parser `&amp;` gibi karakterleri çözer, `<script>` ve `<style>` içini etiket aramadan okur, gelen baytları parça parça işler ve klasik script’te durur. Script `document.write` ile girdiye yeni metin ekleyebildiği için tokenizer ile tree builder iç içe çalışır.

### Maliyet

Mantık doğrusaldır, ama bu kod her turda `slice` aldığı için uzun metinde gereksiz kopya üretebilir. Gerçek tokenizer karakter karakter ilerleyen bir durum makinesidir.

## Aklında kalsın

- Tokenizer parçalar, tree builder yerleştirir.
- Açık elementler yığında durur.
- Void element yığına girmez.
- HTML standardı hatanın sonucunu da tanımlar.

## Tuzaklar

- HTML’i tek regex ile parse etmeye çalışmak. İç içe yapıyı regex saymaz.
- React’te `<table>` içine doğrudan `<tr>` koymak. Sunucudan gelen HTML’e tarayıcı `tbody` ekler, hydration uyuşmazlığı çıkar.
- Bu oyuncak parser’ı kullanıcı HTML’ini temizlemek için kullanmak. Tarayıcıyla farklı ağaç üreten her sanitizer güvenlik açığıdır.

## Devamı sorulabilir

- Bu ağaçtan sonra CSS nasıl eşleştirilir?
- HTML ağdan parça parça gelirse kodun nasıl değişir?
