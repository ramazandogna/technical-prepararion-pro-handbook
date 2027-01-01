---
id: fe-react-jsx
baslik: JSX neye derlenir ve hangi kuralları vardır?
soru_en: What is JSX, what does it compile to, and what are its rules?
konu: react
zorluk: kolay
onem: iyi
tur: kavram
dakika: 4
etiketler: ["react","jsx"]
kaynaklar: ["sbe:fe-react-jsx"]
ilgili: ["fe-react-vdom-reconciliation","fe-react-components"]
sahip: w1
---
## Soru

JSX nedir, tarayıcı onu nasıl çalıştırır? Aşağıdaki kodda `count` sıfırken ekranda ne görünür?

```jsx
function Inbox({ count }) {
  return <div>{count && <Badge value={count} />}</div>
}
```

## İpuçları

1. Tarayıcı JSX bilmez. Build aracı onu neye çevirir?
2. `&&` operatörü sol taraf falsy ise sağı değil, **solu** döndürür.
3. React `false`, `null` ve `undefined` basmaz. Peki `0`?

## Kısa cevap

JSX, element tarif etmek için bir sözdizimidir ve build sırasında fonksiyon çağrısına çevrilir. ==Soruda ekranda `0` görünür, çünkü `0 && ...` ifadesi `0` döndürür ve React sayıyı basar.== Doğrusu `count > 0 && <Badge />`.

## Cevap

### Derleme

```jsx
const el = <h1 className="title">Merhaba, {user.name}</h1>
```

```js
import { jsxs as _jsxs } from 'react/jsx-runtime'
const el = _jsxs('h1', { className: 'title', children: ['Merhaba, ', user.name] })
```

Sonuç DOM değil, `{ type, props }` biçiminde bir nesnedir. React 17’den beri derleyici bu import’u kendisi ekler. Yalnızca JSX için `import React` yazman gerekmez.

### Kurallar

- Tek kök döndür. Fazladan `div` istemiyorsan Fragment kullan: `<>...</>`. Listede key gerekiyorsa `<Fragment key={id}>`.
- `class` yerine `className`, `for` yerine `htmlFor`.
- Olay adları camelCase: `onClick`.
- Kendi bileşenin büyük harfle başlar. `<card />` bir HTML etiketi sayılır.
- `{}` içine **ifade** yazılır. `if` ve `for` yazılmaz, ternary ve `map` yazılır.
- `style` bir nesne alır: `style={{ marginTop: 8 }}`.

### Koşullu gösterim

```jsx
{count > 0 && <Badge value={count} />}
{user ? <Profile user={user} /> : <Login />}
```

`0` ve `NaN` basılır. `false`, `null`, `undefined` ve `true` basılmaz.

### Güvenlik

==JSX içine koyduğun metin otomatik olarak escape edilir, içindeki HTML çalışmaz.== Bu, XSS’e karşı ilk korumadır. İki açık kapı kalır:

- `dangerouslySetInnerHTML` bu korumayı kaldırır. İçeriği DOMPurify gibi bir araçla temizle.
- Kullanıcıdan gelen URL’yi `href` içine koymadan önce protokolünü denetle.

## Aklında kalsın

- JSX fonksiyon çağrısıdır, sonucu nesnedir.
- `{}` içine ifade girer.
- `0 &&` ekrana `0` basar.
- Metin escape edilir, `dangerouslySetInnerHTML` edilmez.

## Tuzaklar

- “JSX için `import React` zorunlu” demek. React 17’den beri değil.
- `{items.length && <List />}` yazmak.

## Devamı sorulabilir

- Bileşen adı neden büyük harfle başlamak zorunda?
