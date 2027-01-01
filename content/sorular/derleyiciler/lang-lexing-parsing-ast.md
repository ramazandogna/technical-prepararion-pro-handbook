---
id: lang-lexing-parsing-ast
baslik: Bir compiler hangi aşamalardan geçer? AST’yi kimler, nasıl kullanır?
soru_en: Walk me through the phases of a compiler. What is an AST, and how do ESLint, Babel, Prettier and the Vue compiler use one?
konu: derleyiciler
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["ast","parser","lexer","eslint","babel","vue"]
kaynaklar: ["ios:lang-lexing-parsing-ast"]
ilgili: ["lang-write-tokenizer-evaluator","lang-eslint-custom-rule","lang-v8-pipeline"]
sahip: w4
---
## Soru

`let total = a + 42;` satırının kaynak metinden çıktıya kadar geçtiği aşamaları anlat. AST nedir? ESLint, Babel, Prettier ve Vue SFC compiler onu ne için kullanır?

## İpuçları

1. Karakterler önce kelimelere, sonra ağaca dönüşür.
2. Ağaç kurulduktan sonra üç şey yapılabilir: incele, değiştir, yeniden yaz.
3. Her aracı bu üç fiilden biriyle eşle.

## Kısa cevap

Compiler metni token’lara ayırır, token’lardan ağaç kurar, anlamı denetler, dönüştürür ve çıktı üretir. ==AST, kodun boşluk ve parantez gibi ayrıntılardan arınmış ağaç halidir.== ESLint onu inceler, Babel dönüştürür, Prettier yeniden yazar.

## Cevap

### Aşamalar

1. **Lexing:** karakterleri token’lara ayırır: `let`, `total`, `=`, `a`, `+`, `42`, `;`.
2. **Parsing:** token’lardan dilin gramerine göre ağaç kurar. İşlem önceliği burada çözülür.
3. **Semantic analysis:** her isim hangi tanıma bağlı, tipler uyuyor mu? `tsc` işinin çoğunu burada yapar.
4. **Dönüşüm ve optimizasyon:** sabitleri hesaplar, ulaşılmayan kodu atar.
5. **Code generation:** makine kodu, bytecode ya da yine kaynak kod üretir. Source map, çıktıdaki satırı asıl dosyaya bağlar.

`a + 42` ifadesinin AST’si:

```json
{
  "type": "BinaryExpression",
  "operator": "+",
  "left": { "type": "Identifier", "name": "a" },
  "right": { "type": "Literal", "value": 42 }
}
```

Parantezler ağaçta görünmez, çünkü önceliği ağacın biçimi zaten anlatır.

### Her gün kullandığın araçlar

| Araç | AST ile ne yapar |
|---|---|
| ESLint | Gezer, kurala uymayan node’u raporlar |
| Babel, SWC, esbuild | JSX’i fonksiyon çağrısına çevirir, tipleri siler |
| Prettier | Kendi stilinde yeniden yazar, eski biçimi önemsemez |
| `tsc` | Tipleri denetler, sonra siler |
| Vite, Rollup, Rolldown | `import` ağacını çıkarır, kullanılmayan export’ları atar |

### Vue SFC compiler

`.vue` dosyasını bloklara ayırır, template için ayrı bir AST kurar ve `v-if`, `v-for`, `v-model` gibi yönergeleri dönüştürüp bir render fonksiyonu üretir. Bu sırada iki iyileştirme yapar:

- **Static hoisting:** hiç değişmeyen parçaları fonksiyon dışına alır, her render’da yeniden oluşturmaz.
- **Patch flag:** dinamik node’un neyinin değişebileceğini işaretler, örneğin yalnız `class`.

==Derleme anında öğrenilen bilgi, çalışma anındaki karşılaştırmayı azaltır.== React aynı hedefe React Compiler’ın otomatik memoization’ı ile gider.

Ağaçları kendin görmek için astexplorer.net adresine kod yapıştırıp bir parser seç.

## Aklında kalsın

- Metin, token, ağaç, denetim, çıktı.
- Linter inceler, transpiler dönüştürür, formatter yeniden yazar.
- Vue compiler patch flag ile runtime işini azaltır.

## Tuzaklar

- Token ile AST node’unu karıştırmak. Token düz bir listedir, node iç içedir.
- Kodda regex ile arama yapıp AST gereken işi çözmeye çalışmak. Yorum satırı ve string içi eşleşmeler seni yanıltır.

## Devamı sorulabilir

- Tree shaking bir export’u silmenin güvenli olduğuna nasıl karar verir? (`sideEffects`)
- Source map neden production’da herkese açık olmamalı?
