---
id: js-modules-esm-cjs
baslik: ES modules ile CommonJS arasındaki pratik farklar nelerdir?
soru_en: What are the practical differences between ES modules and CommonJS, and why does tree-shaking depend on ESM?
konu: javascript
zorluk: orta
onem: ek
tur: karsilastirma
dakika: 7
etiketler: ["esm","commonjs","nodejs","tree-shaking"]
kaynaklar: ["ios:js-modules-esm-cjs"]
ilgili: ["fe-js-es6-modules","js-this-binding","ts-strict-mode-compiler"]
sahip: w2
---
## Soru

ESM ve CommonJS farkını anlat. Tree-shaking neden ESM ister? Node’da ikisini karıştırınca hangi sorunlar çıkar?

## İpuçları

1. Bundler kodu çalıştırmadan `require(name)` çağrısının ne getireceğini bilebilir mi? `import { x } from 'y'` için?
2. Dışa aktaran modül değişkenini sonradan değiştirirse, içe aktaran taraf yeni değeri görür mü?
3. Node dosyanın türünü nereden anlar: uzantı mı, `package.json` mı?
4. Yeni Node sürümlerinde `require()` ESM de yükleyebilir. Hangi tek durumda yükleyemez?

## Kısa cevap

==ESM’de bağımlılıklar kod çalışmadan önce bellidir, CommonJS’te `require` çalışma anında çağrılan bir fonksiyondur.== Bundler kullanılmayan export’u bu sayede güvenle atar. Node’da tür, `package.json` içindeki `type` alanı ya da `.mjs` ve `.cjs` uzantısıyla belirlenir.

## Cevap

### Farklar

| | ESM | CommonJS |
| --- | --- | --- |
| Sözdizimi | `import`, `export` | `require`, `module.exports` |
| Çözümleme | çalışmadan önce, statik | çalışırken, senkron |
| Alınan şey | canlı bağlantı | `module.exports` değeri |
| En üst seviyede `await` | var | yok |
| En üst seviyede `this` | `undefined` | `module.exports` |
| Tarayıcı | doğrudan çalışır | bundler ister |

### Canlı bağlantı ne demek?

```js
// counter.mjs
export let count = 0
export const inc = () => { count++ }

// main.mjs
import { count, inc } from './counter.mjs'
inc()
console.log(count) // 1
```

CommonJS’te `const { count } = require('./counter')` o anki değeri ayrı bir değişkene kopyalar, sonuç 0 kalırdı. ESM tarafında import edilen isim salt okunurdur, `count = 5` yazamazsın.

### Tree-shaking

Bundler, statik import’lardan hangi export’un kullanıldığını görür ve gerisini atar. `require` ile hangi alanın okunacağı çalışırken belli olabilir, bu yüzden silmek riskli olur.

Modülün yan etkisi de önemlidir. CSS yükleyen ya da global değiştiren bir dosya kullanılmasa bile atılamaz. ==`package.json` içindeki `"sideEffects": false`, kullanılmayan modülün tamamen atlanabileceğini söyler.==

Dinamik `import()` promise döndürür ve code splitting’in temelidir. `React.lazy` ve Vue Router’ın tembel route’ları bunu kullanır.

### Node’da ikisi birlikte

- ESM, CommonJS paketini import edebilir. `module.exports` default export olur, isimli export’lar tahmin edilebildiği kadar gelir.
- `require()` ile ESM yüklemek Node 20.19 ve 22.12’den beri bayraksız çalışır. Modül ya da bağımlılıklarından biri en üst seviyede `await` kullanıyorsa `ERR_REQUIRE_ASYNC_MODULE` hatası gelir.
- Paket iki biçimi birden yayımlarsa dual package hazard oluşabilir: aynı modül iki kez yüklenir, iki ayrı state taşır ve `instanceof` kontrolü bozulur.

```json
{
  "type": "module",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js",
      "require": "./dist/index.cjs"
    }
  }
}
```

Eski Node desteği gerekmiyorsa yalnızca ESM yayımlamak en basit yoldur.

## Aklında kalsın

- ESM statik, CommonJS dinamik.
- ESM canlı bağlantı verir.
- Tree-shaking için statik import ve doğru `sideEffects`.
- `require(esm)` çalışır, en üst seviyede `await` varsa çalışmaz.

## Tuzaklar

- `import` ifadesini `require`’ın başka yazımı sanmak.
- CSS yükleyen pakette `sideEffects: false` yazıp stillerin kaybolmasına şaşırmak.

## Devamı sorulabilir

- Döngüsel import ESM’de ve CommonJS’te nasıl davranır?
- ESM’de `__dirname` yerine ne kullanırsın?
