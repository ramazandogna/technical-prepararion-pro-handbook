---
id: ts-any-unknown-never
baslik: JSON.parse sonucunu any mi, unknown mu, never mı diye tiplersin?
soru_en: How do you type JSON.parse on data you do not control? Compare any, unknown and never, and explain when as and ! are dangerous.
konu: typescript
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 6
etiketler: ["any","unknown","never","type-assertion"]
kaynaklar: ["ios:ts-any-unknown-never","sbe:fe-ts-unknown-any-never"]
ilgili: ["ts-narrowing-type-guards","ts-runtime-vs-compile-time","ts-discriminated-unions-exhaustive"]
sahip: w2
---
## Soru

Kontrolünde olmayan bir API’nin yanıtını `JSON.parse` ile okuyorsun. Hangisi doğru, neden?

- A: `any`, çünkü bilinmeyen veri için dürüst tip budur.
- B: `unknown`, kullanmadan önce daraltırım.
- C: `never`, çünkü tipi derleme anında bilinmiyor.
- D: `as ApiResponse`, çünkü veriyi çalışma anında doğrular.

## İpuçları

1. Hangi tip seçilirse derleyici seni korumaya devam eder?
2. `any` her işleme izin verir, `unknown` hiçbirine. Kontrol etmediğin veri için hangisi güvenli?
3. `never` tipinde kaç değer vardır?
4. `as` ifadesi derlenmiş JavaScript’te nasıl görünür?

## Kısa cevap

Doğru cevap B. ==`unknown` her değeri kabul eder ama şeklini kanıtlamadan kullandırmaz.== `any` denetimi kapatır, `never` hiçbir değeri olmayan tiptir, `as` ise çalışma anında hiçbir şey kontrol etmez.

## Cevap

### Üç tip

| | Ne atanabilir? | Ne yapabilirsin? | Ne için? |
| --- | --- | --- | --- |
| `any` | her şey | her şey, denetimsiz | geçiş dönemi kaçışı |
| `unknown` | her şey | önce daralt | dış veri, `catch` değişkeni |
| `never` | hiçbir şey | oluşmaz | ulaşılmaz dal, hep hata fırlatan fonksiyon |

==`any` bulaşıcıdır:== `x.user.name` ifadesi de `any` olur ve hata çalışma anına kadar gizlenir. `JSON.parse` ve `res.json()` `any` döndürür, yani tehlike kendiliğinden başlar.

### unknown nasıl kullanılır?

```ts
function readId(text: string): string {
  const data: unknown = JSON.parse(text)
  if (typeof data === 'object' && data !== null && 'id' in data && typeof data.id === 'string') {
    return data.id // burada string
  }
  throw new Error('Beklenmeyen yanıt')
}
```

Birkaç alandan fazlasında elle kontrol yazmak yerine şema kullan: `const user = UserSchema.parse(data)`. Zod ya da Valibot hem doğrular hem tipi verir.

### as ve ! ne zaman tehlikeli?

`as`, derleyiciye “bana güven” demektir. Yanlışsa hata, yazdığın yerden uzakta patlar.

```ts
type User = { id: string; name: string }
const user = JSON.parse('{"id": 1}') as User // derlenir
// user.name.toUpperCase()  çalışma anında TypeError
```

`!` ise "bu `null` değil" iddiasıdır. API verisinde gerçek eksikleri gizler. `document.getElementById('root')!` gibi, sayfayı senin kontrol ettiğin yerde kabul edilebilir.

`as unknown as T` çift dönüşümü kod incelemesinde kırmızı bayraktır. Derleyici iki tipin ilgisiz olduğunu söylemiş, sen susturmuşsundur. Bir hatayı bilerek bastıracaksan `// @ts-expect-error` ve nedenini yaz. Hata ortadan kalkınca bu satır kendisi hata verir.

### never nerede çıkar?

- `switch` bütün durumları ele alınca `default` dalında değişkenin tipi `never` olur. Eksik durumu yakalamak için kullanılır.
- Union filtrelerken: `Exclude<'a' | 'b', 'a'>` içinde `'a'` önce `never` olur, sonra union’dan düşer.

Strict açıkken `catch (err)` değişkeni de `unknown`’dır. `err instanceof Error` ile daralt.

## Aklında kalsın

- Dış veri: `unknown`, sonra doğrula.
- `any` denetimi kapatır ve yayılır.
- `never` boş tiptir.
- `as` ve `!` kontrol değil, iddiadır.

## Tuzaklar

- `as` ifadesini doğrulama sanmak.
- `res.json()` sonucunu doğrudan tipli bir fonksiyondan döndürmek. `any` her dönüş tipine sessizce uyar.

## Devamı sorulabilir

- `unknown[]` ile `any[]` parametre olarak nasıl davranır?
- Büyük bir kod tabanında `any` sayısını nasıl azaltırsın?
