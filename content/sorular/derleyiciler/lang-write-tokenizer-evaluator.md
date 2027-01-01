---
id: lang-write-tokenizer-evaluator
baslik: Aritmetik ifade hesaplayan bir tokenizer ve parser yaz
soru_en: Implement evaluate(expr) for integers, + - * /, parentheses and whitespace with correct precedence, without eval.
konu: derleyiciler
zorluk: zor
onem: iyi
tur: kod
dakika: 25
etiketler: ["parser","lexer","recursive-descent","typescript"]
kaynaklar: ["ios:lang-write-tokenizer-evaluator"]
ilgili: ["lang-lexing-parsing-ast","lang-eslint-custom-rule"]
sahip: w4
---
## Soru

`evaluate(expr: string): number` yaz. Tam sayı, `+ - * /`, parantez ve boşluğu desteklesin, işlem önceliği doğru olsun. `eval` ve `Function` yasak.

```ts
evaluate('2 + 3 * (4 - 1)') // 11
evaluate('7 - 2 - 1')       // 4
evaluate('2 * (3')          // SyntaxError
```

## İpuçları

1. İşi ikiye böl: önce metni token listesine çevir, sonra listeyi işle.
2. Her öncelik düzeyi için bir fonksiyon yaz: `expr` (+ −), `term` (× ÷), `factor` (sayı ya da parantez).
3. `expr`, `term`’i çağırır. Çarpma bu yüzden toplamadan önce biter.
4. `7 - 2 - 1` soldan hesaplanmalı. Özyineleme yerine döngü kullan.

## Kısa cevap

Recursive descent parser yazarım: her öncelik düzeyi bir fonksiyon olur. ==Yüksek öncelikli işlem, düşük öncelikli fonksiyonun içinden çağrıldığı için önce hesaplanır.== Her düzeydeki `while` döngüsü soldan birleşmeyi sağlar, toplam süre O(n)’dir.

## Cevap

### Gramer

```text
expr   := term   (('+' | '-') term)*
term   := factor (('*' | '/') factor)*
factor := SAYI | '(' expr ')' | '-' factor
```

### Kod

```ts
type Token = { kind: 'num'; value: number } | { kind: 'op'; value: string }

function tokenize(src: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < src.length) {
    const ch = src[i]!
    if (/\s/.test(ch)) { i++; continue }
    if (/[0-9]/.test(ch)) {
      let j = i
      while (j < src.length && /[0-9]/.test(src[j]!)) j++
      tokens.push({ kind: 'num', value: Number(src.slice(i, j)) })
      i = j
      continue
    }
    if ('+-*/()'.includes(ch)) { tokens.push({ kind: 'op', value: ch }); i++; continue }
    throw new SyntaxError(`Unexpected "${ch}" at ${i}`)
  }
  return tokens
}

export function evaluate(src: string): number {
  const tokens = tokenize(src)
  let pos = 0

  // Sıradaki token verilen operatörlerden biriyse tüket ve döndür
  function take(...ops: string[]): string | null {
    const t = tokens[pos]
    if (t?.kind === 'op' && ops.includes(t.value)) { pos++; return t.value }
    return null
  }

  function expr(): number {
    let left = term()
    for (let op = take('+', '-'); op; op = take('+', '-')) {
      const right = term()
      left = op === '+' ? left + right : left - right
    }
    return left
  }

  function term(): number {
    let left = factor()
    for (let op = take('*', '/'); op; op = take('*', '/')) {
      const right = factor()
      if (op === '/' && right === 0) throw new RangeError('Division by zero')
      left = op === '*' ? left * right : left / right
    }
    return left
  }

  function factor(): number {
    if (take('-')) return -factor()
    if (take('(')) {
      const value = expr()
      if (!take(')')) throw new SyntaxError('Expected )')
      return value
    }
    const t = tokens[pos]
    if (t?.kind !== 'num') throw new SyntaxError('Expected a number')
    pos++
    return t.value
  }

  const result = expr()
  if (pos !== tokens.length) throw new SyntaxError('Unexpected trailing input')
  return result
}
```

### `2 + 3 * 4` nasıl ilerler?

```text
expr: term() → 2, '+' gördü, term() çağırdı
        term: factor() → 3, '*' gördü, factor() → 4, 12 döndürdü
expr: 2 + 12 = 14
```

### Denenecek durumlar

`''`, `'2*(3'`, `'1/0'`, `'--3'` (3), `'2 3'` (fazladan girdi), `'7 - 2 - 1'` (4). ==Son satırdaki `pos` kontrolü olmazsa `'2 3'` sessizce 2 döner.==

### Mülakatta söylenecekler

- Gerçek compiler burada hesap yapmaz, AST node’u döndürür. Hesap ayrı bir geçiştir.
- Diğer yollar: **shunting-yard** operatör yığını kullanır, **Pratt parser** her operatöre bir bağlama gücü verir ve yeni operatör eklemek kolaydır.
- Çok derin iç içe parantez call stack’i taşırabilir.

## Aklında kalsın

- Öncelik düzeyi başına bir fonksiyon.
- Döngü soldan birleşme verir.
- Sonunda girdi bitti mi diye bak.

## Tuzaklar

- `expr := term '-' expr` yazmak. `7 - 2 - 1` 6 çıkar.
- Soldan sağa hesaplayıp önceliği unutmak.

## Devamı sorulabilir

- Üs alma (`^`) sağdan birleşir. Hangi fonksiyonda ne değişir?
- Değişken desteği (`x + 2`) nasıl eklenir?
