---
id: lang-eslint-custom-rule
baslik: console çağrısında TODO bulan bir ESLint kuralı yaz
soru_en: Write an ESLint rule that reports console.*() calls whose first argument contains "TODO". How does ESLint find those nodes?
konu: derleyiciler
zorluk: orta
onem: ek
tur: kod
dakika: 15
etiketler: ["eslint","ast","tooling","javascript"]
kaynaklar: ["ios:lang-eslint-custom-rule"]
ilgili: ["lang-lexing-parsing-ast","lang-write-tokenizer-evaluator"]
sahip: w4
---
## Soru

Ekip `console.log('TODO: ...')` satırlarını yayına kaçırıyor. İlk argümanı `TODO` içeren bir metin olan `console.*(...)` çağrılarını raporlayan kuralı yaz ve projeye bağla. ESLint bu node’ları nasıl buluyor?

## İpuçları

1. `console.log("x")` ifadesini astexplorer.net’te aç. Kök node’un türü ne?
2. Kural, anahtarları node türü olan bir nesne döndürür.
3. Metin iki biçimde gelebilir: düz string ve template literal.

## Kısa cevap

ESLint dosyayı AST’ye çevirir ve gezer. ==Kural bir visitor döndürür: ESLint her `CallExpression` node’unda fonksiyonunu çağırır, sen node’un şekline bakıp `context.report` edersin.== Regex’ten farkı, yorum satırlarına ve başka metinlere takılmamasıdır.

## Cevap

### AST

```text
CallExpression
├─ callee: MemberExpression
│   ├─ object:   Identifier(console)
│   └─ property: Identifier(log)
└─ arguments[0]: Literal("TODO: x")
```

### Kural

```js
// eslint-rules/no-todo-console.js
export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow console calls containing TODO' },
    messages: { todo: 'Remove console.{{method}} with TODO before merging.' },
    schema: [],
  },
  create(context) {
    return {
      CallExpression(node) {
        const { callee } = node
        if (callee.type !== 'MemberExpression') return
        if (callee.object.type !== 'Identifier' || callee.object.name !== 'console') return
        if (callee.property.type !== 'Identifier') return

        const first = node.arguments[0]
        let text = ''
        if (first?.type === 'Literal' && typeof first.value === 'string') text = first.value
        if (first?.type === 'TemplateLiteral') {
          text = first.quasis.map((q) => q.value.cooked).join('')
        }
        if (text.includes('TODO')) {
          context.report({ node, messageId: 'todo', data: { method: callee.property.name } })
        }
      },
    }
  },
}
```

### Bağlama (flat config)

```js
// eslint.config.js
import noTodoConsole from './eslint-rules/no-todo-console.js'

export default [
  {
    plugins: { local: { rules: { 'no-todo-console': noTodoConsole } } },
    rules: { 'local/no-todo-console': 'error' },
  },
]
```

### Test

```js
import { RuleTester } from 'eslint'
import rule from './no-todo-console.js'

new RuleTester().run('no-todo-console', rule, {
  valid: ["console.log('done')", "// console.log('TODO')", "logger.info('TODO')"],
  invalid: [
    { code: "console.warn('TODO: fix')", errors: [{ messageId: 'todo' }] },
    { code: 'console.log(`TODO ${x}`)', errors: [{ messageId: 'todo' }] },
  ],
})
```

### Sınırları

==Kural yalnız söz dizimine bakar.== `const c = console; c.log('TODO')` kaçar. Bunu yakalamak için scope analizi (`context.sourceCode.getScope(node)`), tip bilgisi için typescript-eslint gerekir.

Node’u selector ile de seçebilirsin: `'CallExpression[callee.object.name="console"]'`. Hatta basit yasaklar için hazır `no-restricted-syntax` kuralı yeter.

Otomatik düzeltme (`fix`) eklerken dikkat et: silinen ifadenin argümanında fonksiyon çağrısı varsa davranış değişir.

## Aklında kalsın

- Parse, gez, raporla.
- Visitor’ın anahtarı node türüdür.
- Geçerli ve geçersiz örnekle `RuleTester` yaz.

## Tuzaklar

- Kaynak metinde regex ile aramak.

## Devamı sorulabilir

- Kuralı önce `warn`, sonra `error` yapmak ekibe nasıl yardım eder?
- Vue template içini kontrol eden kural nasıl yazılır?
