---
id: fe-arch-build-tools
baslik: Vite ile webpack farkı nedir, tree shaking neden bazen çalışmaz?
soru_en: What does a frontend build actually do, how do Vite and webpack differ, and why does tree shaking sometimes fail?
konu: frontend
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 6
etiketler: ["vite","webpack","rolldown","tree-shaking","bundling"]
kaynaklar: ["sbe:fe-arch-build-tools"]
ilgili: ["be-rt-vite-dev-vs-build","fe-arch-code-splitting","js-modules-esm-cjs"]
sahip: w3
---
## Soru

Kodun tarayıcıya gidene kadar hangi adımlardan geçer? Vite’ın dev sunucusu webpack’ten neden hızlı açılır? Bir kütüphaneden tek fonksiyon aldın ama tamamı pakete girdi, sebebi ne olabilir?

## İpuçları

1. TypeScript’i çevirmek, dosyaları birleştirmek ve kullanılmayanı atmak ayrı işlerdir.
2. Geliştirirken 2000 modülün hepsi baştan birleştirilmeli mi? Tarayıcı `import`’u kendisi de anlıyor.
3. Kullanılmayan kodu atmak için import’ların çalıştırmadan okunabilmesi gerekir. `require` buna uyar mı?

## Kısa cevap

Build dört iş yapar: transpile, bundle, tree shake, minify. ==webpack geliştirirken de önce paketi kurar, Vite dosyaları tarayıcı istedikçe native ESM olarak sunar.== Tree shaking ESM ve yan etkisiz modül ister; CommonJS paket ya da `sideEffects` eksikliği onu durdurur.

## Cevap

### Adımlar

```text
kaynak (TS, JSX)
  transpile    tip silinir, yeni söz dizimi hedef tarayıcıya çevrilir
  bundle       modüller chunk'lara toplanır
  tree shake   kullanılmayan export atılır
  minify       ad kısaltma, boşluk silme
  çıktı        hash'li dosyalar, source map
```

Transpile tipi **denetlemez**, siler. Bu yüzden CI’da ayrıca `tsc --noEmit` çalışır.

### Vite ve webpack

| | webpack | Vite 8 |
|---|---|---|
| Dev açılışı | Önce bundle | Kaynak native ESM, istek geldikçe çevrilir |
| Bağımlılıklar | Bundle içinde | Rolldown ile önceden paketlenir |
| Production | webpack | Rolldown |
| Ayar | Loader + plugin, çok esnek | Az ayar, Rollup uyumlu plugin’ler |
| Uygun | Eski, özel ayarlı proje | Yeni proje |

Vite 7 ve öncesinde dev tarafını esbuild, production’ı Rollup paketliyordu. ==Vite 8 ikisini Rust ile yazılmış tek araçta, Rolldown’da birleştirdi.== Dev ile production yine birebir aynı değildir: biri paketsiz, öbürü paketli sunar. Yayından önce `vite build && vite preview` ile dene.

Next.js Turbopack kullanır. Rspack, webpack ayarlarıyla büyük ölçüde uyumlu, Rust ile yazılmış bir seçenektir.

### Tree shaking neden durur?

```js
// math.js
export const add = (a, b) => a + b
export const heavy = () => { /* 50 KB */ }

// main.js
import { add } from './math.js' // heavy pakete girmez
```

Olağan engeller:

1. **CommonJS:** `require` çalışma anında hesaplanabilir, araç neyin kullanıldığından emin olamaz.
2. **Yan etki:** Modül yüklenince `window.x = 1` yapıyorsa araç onu atamaz. Paket `"sideEffects": false` diyerek güvence verir. CSS import’ları varsa listeye `["*.css"]` yaz, yoksa stiller kaybolur.
3. **Bütün nesneyi almak:** `import _ from 'lodash'`.

Bundle analyzer ile neyin girdiğini gör.

## Aklında kalsın

- Transpile, bundle, tree shake, minify.
- Vite dev: paketsiz kaynak, paketli bağımlılık.
- Tree shaking = ESM + yan etkisiz.
- Build tip denetlemez.

## Tuzaklar

- “Vite production’da bundle yapmaz” demek. Yapar.
- Yavaş build’i ölçmeden araç değiştirmek. Sebep tek bir plugin olabilir.

## Devamı sorulabilir

- HMR, state’i koruyarak modülü nasıl değiştirir?
- webpack projesini Vite’a taşırken en çok ne kırılır?
