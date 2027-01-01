---
id: js-nullish-falsy-defaults
baslik: Kullanıcı 0 girdiğinde form neden varsayılan değere dönüyor?
soru_en: A user enters 0 but the form falls back to the default. What is wrong, and when do you use || versus ??
konu: javascript
zorluk: kolay
onem: iyi
tur: hata-bul
dakika: 4
etiketler: ["nullish","falsy","operators"]
kaynaklar: ["repo:fullstack-interview-prep/02-javascript-core/README.md"]
ilgili: ["js-coercion-equality-references","fe-js-es6-modules","cs-warm-deep-get"]
sahip: w2
---
## Soru

Kullanıcı indirimi 0 yapıyor, notu boşaltıyor ve bildirimi kapatıyor. Ekranda yine eski varsayılanlar çıkıyor. Hatayı bul, düzelt ve falsy değerleri say.

```js
function toSettings(input) {
  return {
    discount: input.discount || 10,
    note: input.note || 'Not yok',
    notify: input.notify || true,
  }
}
toSettings({ discount: 0, note: '', notify: false })
```

## İpuçları

1. `||` sol tarafın hangi özelliğine bakar: var olmasına mı, truthy olmasına mı?
2. 0, boş string ve `false` bu formda geçerli girdiler mi?
3. Yalnızca `null` ve `undefined` için yedek veren bir operatör var.

## Kısa cevap

`||` sol taraf falsy olan her durumda yedeğe geçer, geçerli 0, `''` ve `false` değerlerini ezer. ==`??` yalnızca `null` ve `undefined` için yedek verir.== Burada `??` kullanılmalı.

## Cevap

### Düzeltme

```js
function toSettings(input) {
  return {
    discount: input.discount ?? 10,
    note: input.note ?? 'Not yok',
    notify: input.notify ?? true,
  }
}
```

`input.notify || true` ifadesi her durumda `true` döner. Bu kalıbı boolean alanda görürsen neredeyse kesin hatadır.

### Falsy değerler

Sekiz tane: `false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`. ==Bunların dışındaki her değer truthy’dir.== Boş dizi, boş nesne, `'0'` ve `'false'` de truthy’dir.

### Hangisi ne zaman?

| İfade | Yedeğe geçtiği durum |
| --- | --- |
| `a \|\| b` | `a` falsy |
| `a ?? b` | `a` `null` ya da `undefined` |
| `a && b` | tersine: `a` truthy ise `b` |

Boş string’i de eksik sayman gereken yerde `||` doğrudur, örneğin görünen ad: `user.nickname || user.email`.

### Atama biçimleri

```js
const options = { retries: 0 }
options.retries ??= 3 // 0 kalır
options.timeout ??= 5000 // alan yoktu, 5000 olur
```

### React’te aynı tuzak

`{items.length && <List />}` yazarsan boş listede ekrana `0` basılır, çünkü ifade 0 döndürür ve React sayıyı yazar. `{items.length > 0 && <List />}` yaz.

`??` ile `||` aynı ifadede parantezsiz karıştırılamaz, `a || b ?? c` sözdizimi hatasıdır.

## Aklında kalsın

- Geçerli 0, `''` ya da `false` varsa `??`.
- Sekiz falsy değer, gerisi truthy.
- `x || true` her zaman `true`.

## Tuzaklar

- `if (value)` ile “değer geldi mi” kontrolü yapmak. 0 girilmiş olabilir.
- `NaN ?? 10` sonucunun 10 olacağını sanmak. `NaN` nullish değildir.

## Devamı sorulabilir

- Query string’den gelen `"0"` ve `"false"` nasıl ele alınır?
- Formda “boş bırakıldı” ile “0 girildi” farkını nasıl taşırsın?
