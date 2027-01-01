---
id: arch-floating-point-output
baslik: Neden 0.1 + 0.2, 0.3 etmiyor? Bu beş satır ne yazdırır?
soru_en: What does each line print, and which number representation explains it?
konu: bilgisayar-mimarisi
zorluk: orta
onem: iyi
tur: cikti
dakika: 5
etiketler: ["floating-point","ieee-754","bigint","javascript"]
kaynaklar: ["ios:arch-floating-point-output"]
ilgili: ["arch-binary-hex-conversion","be-lang-basics-recap","js-coercion-equality-references"]
sahip: w4
---
## Soru

Her satırın çıktısını ve nedenini söyle:

```js
console.log(0.1 + 0.2 === 0.3)
console.log(2 ** 53 === 2 ** 53 + 1)
console.log((2 ** 31) | 0)
console.log(9007199254740993n + 1n)
console.log(Number.MAX_SAFE_INTEGER)
```

## İpuçları

1. JavaScript’te `number` 64 bit kayan noktalıdır. 1/10 ikilik tabanda sonlu mu?
2. Kesir için 52 bit var. Hangi tam sayıdan sonra aralık bırakmaya başlar?
3. `|` operatörü sayıyı kaç bite sığdırır?
4. Sonundaki `n` neyi değiştirir?

## Kısa cevap

`false`, `true`, `-2147483648`, `9007199254740994n`, `9007199254740991`. ==JavaScript sayıları IEEE 754 double’dır: 0,1 tam saklanamaz ve 2⁵³’ten sonra her tam sayı temsil edilemez.== Parayı en küçük birimde tam sayı, büyük id’yi string olarak taşırım.

## Cevap

### Satır satır

1. **`false`.** 0,1 ikilik tabanda sonsuz uzar, tıpkı onlukta 1/3 gibi. Toplam `0.30000000000000004` olur.
2. **`true`.** Double’ın tam sayı hassasiyeti 53 bittir. `2 ** 53 + 1` temsil edilemez, `2 ** 53`’e yuvarlanır.
3. **`-2147483648`.** Bitwise operatör sayıyı 32 bit işaretli tam sayıya çevirir. 2³¹ sığmaz, en küçük negatif değere döner.
4. **`9007199254740994n`.** `BigInt` istediği kadar basamak tutar, sonuç kesindir.
5. **`9007199254740991`**, yani 2⁵³ − 1. Buraya kadar her tam sayı birbirinden ayırt edilir.

Bir double: 1 işaret, 11 üs, 52 kesir biti. Bu JavaScript’in hatası değildir, Java ve Python’daki `double` da aynı sonucu verir.

### Kesirli sayı karşılaştırma

```js
function nearlyEqual(a, b, eps = 1e-9) {
  return Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b))
}
nearlyEqual(0.1 + 0.2, 0.3) // true
```

### Para

Tutarı en küçük birimde tam sayı tut: 19,99 TL yerine 1999 kuruş. Yenin alt birimi olmadığı için zaten tam sayıdır. Veritabanında `numeric` ya da tam sayı kullan.

### Büyük id

==`BIGINT` bir id 2⁵³’ü aşarsa `JSON.parse` onu sessizce bozar.==

```js
JSON.parse('{"id": 9007199254740993}').id // 9007199254740992
```

API’de bu id’leri string gönder. PostgreSQL’in Node sürücüsü `bigint` değerleri bu yüzden string döndürür. `BigInt` ile `number` tek işlemde karışmaz, `1n + 1` `TypeError` verir.

## Aklında kalsın

- 0,1 ikilikte tam yazılamaz.
- Güvenli tam sayı sınırı 2⁵³ − 1.
- Bitwise işlem 32 bittir.
- Para tam sayı, büyük id string.

## Tuzaklar

- “JavaScript’in hatası” demek.
- Büyük sayıları sabit `Number.EPSILON` ile karşılaştırmak. O fark yalnız 1 civarında anlamlıdır.

## Devamı sorulabilir

- `NaN === NaN` neden `false`?
- %8 vergiyi tam sayı yen üzerinde nasıl yuvarlarsın?
