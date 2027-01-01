---
id: fe-js-es6-modules
baslik: Destructuring, rest ve optional chaining bu kodda ne üretir?
soru_en: What does this code log? Explain destructuring defaults, rest, optional chaining and nullish coalescing.
konu: javascript
zorluk: kolay
onem: iyi
tur: cikti
dakika: 5
etiketler: ["destructuring","spread","optional-chaining","es6"]
kaynaklar: ["sbe:fe-js-es6-modules"]
ilgili: ["js-modules-esm-cjs","js-nullish-falsy-defaults","fe-js-copy-immutability"]
sahip: w2
---
## Soru

Her satır ne yazar? Kullanılan modern sözdizimini tek tek açıkla.

```js
const user = { id: 7, role: null, profile: { name: 'Ada' }, tags: ['x', 'y', 'z'] }

const { id, role = 'guest', plan = 'free', profile: { name } = {}, ...rest } = user
const [first, ...others] = user.tags

console.log(id, role, plan, name)
console.log(Object.keys(rest), first, others.length)
console.log(user.address?.city ?? 'yok', user.getAge?.())
```

## İpuçları

1. Destructuring’de varsayılan değer hangi durumda devreye girer: `null`, `undefined` ya da ikisi de?
2. `profile: { name } = {}` ifadesi `profile` adında bir değişken oluşturur mu?
3. `...rest` adı geçmeyen alanları toplar. Burada geriye ne kaldı?
4. `?.` sol taraf `null` ya da `undefined` ise durur ve `undefined` verir. `??` da aynı iki değere bakar.

## Kısa cevap

Sırayla `7 null free Ada`, sonra `['tags'] x 2`, sonra `yok undefined` yazılır. ==Destructuring varsayılanı yalnızca `undefined` için çalışır, `null` olduğu gibi kalır.== `?.` zinciri güvenle keser, `??` yalnızca `null` ve `undefined` için yedek verir.

## Cevap

### Satır satır

- `role = 'guest'`: alan var ve değeri `null`. Varsayılan devreye girmez.
- `plan = 'free'`: alan yok, yani `undefined`. Varsayılan kullanılır.
- `profile: { name } = {}`: yalnızca `name` değişkeni oluşur. `= {}` kısmı `profile` hiç yoksa hata almayı önler. `profile` değeri `null` gelirse yine hata verir.
- `...rest`: geriye yalnızca `tags` kalır.
- `user.getAge?.()`: metot yoksa çağırmaz, `undefined` verir.

### Nerede işe yarar?

```js
// Fonksiyon parametresinde isimli seçenekler
function connect({ host = 'localhost', port = 5432, ssl = false } = {}) {
  return `${ssl ? 'https' : 'http'}://${host}:${port}`
}
connect({ port: 8080 }) // 'http://localhost:8080'

// Bir alanı çıkararak kopya
const { passwordHash, ...publicUser } = { id: 1, name: 'Ada', passwordHash: 'x' }

// Değişken takası
let a = 1, b = 2
;[a, b] = [b, a]
```

Rest ve spread aynı `...` işaretini kullanır. Sol tarafta ya da parametrede toplar, sağ tarafta ya da çağrıda yayar.

### Optional chaining’i ölçülü kullan

==`?.` eksik veriyi normal kabul ettiğini söyler.== Mutlaka olması gereken bir alanda kullanırsan hata sessizce `undefined` olarak ilerler ve başka yerde patlar.

### Export tercihi

```js
export const api = {} // named export
export default function App() {} // default export
const { Chart } = await import('./chart.js') // dinamik import
```

Named export’ta isim her yerde aynı kalır. Yeniden adlandırma ve otomatik import daha güvenilir çalışır. Default export bazı araçların beklediği yerlerde gerekir, örneğin Next.js sayfaları ve `React.lazy`.

## Aklında kalsın

- Varsayılan değer yalnızca `undefined` için.
- `?.` keser, `??` yedek verir.
- Rest toplar, spread yayar.
- Spread ve rest tek seviye kopyalar.

## Tuzaklar

- API’den `null` gelen alanda destructuring varsayılanına güvenmek.
- `a?.b.c` yazıp `b` eksik olunca da güvende olduğunu sanmak. Zincir yalnızca `a` yoksa kesilir.

## Devamı sorulabilir

- `const { a: b } = obj` ne yapar?
- `delete` ile rest kullanarak alan çıkarmanın farkı nedir?
