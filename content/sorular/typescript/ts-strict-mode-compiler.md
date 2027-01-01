---
id: ts-strict-mode-compiler
baslik: strict neyi açar ve tip hatası varken vite build neden geçer?
soru_en: What does strict enable, which other flags would you add, and how do tsc, Vite and vue-tsc divide the work?
konu: typescript
zorluk: orta
onem: iyi
tur: kavram
dakika: 7
etiketler: ["tsconfig","strict","tsc","esbuild"]
kaynaklar: ["ios:ts-strict-mode-compiler","sbe:fe-ts-tsconfig"]
ilgili: ["fe-ts-why","ts-runtime-vs-compile-time","js-modules-esm-cjs"]
sahip: w2
---
## Soru

Projede tip hatası var ama `vite build` başarılı. Neden? `strict` hangi kontrolleri açar, üstüne ne eklersin? Tip denetimi nerede çalışmalı?

## İpuçları

1. Vite `.ts` dosyasını tarayıcıya vermeden önce tiplere ne yapar?
2. `strict` tek bir kontrol değil, bir gruptur. En değerlisi hangisi?
3. Yalnızca `strict` açıkken `arr[10]` tipi `T` mi, `T | undefined` mı olur?
4. Denetimi editörde ve CI’da ayrı bir komut yapar. Vue dosyaları için hangisi?

## Kısa cevap

Vite tipleri dosya dosya siler, denetlemez. ==Tip denetimini `tsc --noEmit`, Vue projesinde `vue-tsc` yapar ve CI’da ayrı adım olarak çalışmalıdır.== `strict` null kontrolü ve örtük `any` yasağı gibi bir grup kuralı açar, ben üstüne `noUncheckedIndexedAccess` eklerim.

## Cevap

### strict içinde ne var?

| Kural | Yakaladığı |
| --- | --- |
| `strictNullChecks` | `null` ve `undefined` ayrı tiptir, en değerlisi |
| `noImplicitAny` | tipi çıkarılamayan parametre |
| `strictFunctionTypes` | uyumsuz callback parametresi |
| `strictPropertyInitialization` | değer almayan class alanı |
| `useUnknownInCatchVariables` | `catch` değişkeni `unknown` |
| `strictBindCallApply`, `noImplicitThis` | yanlış `call` argümanı, tipsiz `this` |

TypeScript 6.0’dan beri `strict` varsayılan olarak açıktır. Yine de `tsconfig` içinde açıkça yazmak niyeti gösterir.

### Üstüne ne eklenir?

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "noEmit": true
  }
}
```

- `noUncheckedIndexedAccess`: `arr[i]` ve `record[key]` tipi `T | undefined` olur. ==Boş diziden okuma hatasını yakalayan kural budur ve `strict` içinde değildir.==
- `exactOptionalPropertyTypes`: `{ a?: string }` artık açıkça verilen `undefined` değerini kabul etmez.
- `verbatimModuleSyntax`: yalnızca tip olan import için `import type` ister.
- `isolatedModules`: her dosyanın tek başına dönüştürülebildiğini denetler. esbuild ve SWC böyle çalışır.

### İş bölümü

1. **Dönüştürücü** (Vite, esbuild, SWC, Node’un kendi type stripping’i): tipi siler, hızlıdır, denetlemez.
2. **Denetleyici** (`tsc --noEmit`, `vue-tsc --noEmit`): bütün programa bakar.
3. **Editör:** aynı denetimi açık dosyada yapar.

```json
{
  "scripts": {
    "typecheck": "vue-tsc --noEmit",
    "build": "npm run typecheck && vite build"
  }
}
```

### TypeScript 7

7.0 sürümü Temmuz 2026’da çıktı. Derleyici Go ile yeniden yazıldı ve Microsoft tam derlemede 8 ila 12 kat hız bildiriyor. 7.0 programatik API olmadan geldi. `vue-tsc` ve `typescript-eslint` gibi o API’ye dayanan araçlar için 6.0 yan yana kurulur. Geçmeden önce kullandığın araçların desteğine bak.

### Eski projeyi geçirmek

`allowJs` ile başla, dosyaları teker teker `.ts` yap. 6.0 ve sonrasında `strict: false` yazıp kuralları sırayla aç: önce `noImplicitAny`, sonra `strictNullChecks`. Kalan hataları `@ts-expect-error` ile işaretle ve sayısını izle.

## Aklında kalsın

- Bundler siler, `tsc` denetler.
- En değerli kural `strictNullChecks`.
- `noUncheckedIndexedAccess` ayrıca açılır.
- Denetim CI’da ayrı adım.

## Tuzaklar

- `vite build` geçtiği için tiplerin doğru olduğunu sanmak.
- `skipLibCheck` ayarının kendi kodunu da atladığını sanmak. Yalnızca `.d.ts` dosyalarını atlar.

## Devamı sorulabilir

- `tsconfig.app.json` ve `tsconfig.node.json` neden ayrılır?
- `target` ile `lib` farkı nedir?
