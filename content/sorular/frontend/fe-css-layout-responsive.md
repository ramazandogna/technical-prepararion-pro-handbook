---
id: fe-css-layout-responsive
baslik: Flexbox mı Grid mi? Responsive bileşeni nasıl kurarsın?
soru_en: Flexbox or Grid, how do you decide? How do you build responsive components today, and keep the cascade under control in a component library?
konu: frontend
zorluk: kolay
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["css","flexbox","grid","container-queries","cascade"]
kaynaklar: ["ios:fe-css-layout-responsive","sbe:fe-browser-css-layout"]
ilgili: ["fe-arch-design-system","html-responsive-images","fe-layout-thrashing"]
sahip: w3
---
## Soru

Flexbox ile Grid arasında nasıl seçersin? Aynı kart hem dar kenar çubuğunda hem geniş ana sütunda düzgün görünsün, nasıl yaparsın? Bileşen kütüphanesinde kullanıcı stilleri `!important` yazmadan nasıl ezer?

## İpuçları

1. Öğeleri tek eksende mi diziyorsun, satırla sütunu birlikte mi hizalıyorsun?
2. Kart kenar çubuğundayken viewport genişliği ona ne kadar yer olduğunu söyler mi?
3. Özgüllük yarışını bitiren, önceliği baştan ilan eden bir CSS özelliği var.

## Kısa cevap

Tek eksen Flexbox, iki eksen Grid; çoğu sayfada birlikte kullanılır. ==Sayfa düzeni media query’ye, bileşen kendi kabına yani container query’ye bakar.== Kütüphanede önceliği `@layer` ile ilan eder, özgüllüğü düşük tutarım.

## Cevap

### Temel: box model

Kutu içeriden dışarı content, padding, border ve margin’dir. Varsayılanda `width` yalnızca content’i ölçer, padding ekleyince kutu büyür. Bu yüzden:

```css
*, *::before, *::after { box-sizing: border-box; }
```

### Flexbox ve Grid

```css
/* Tek eksen: boyutu içerik belirler */
.toolbar { display: flex; align-items: center; gap: .5rem; }

/* İki eksen: boyutu ızgara belirler */
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr)); gap: 1rem; }
```

`.cards` media query olmadan sütun sayısını kendisi ayarlar. `auto-fit` boş sütunları kapatıp kartları genişletir, `auto-fill` boş bırakır.

### Kabına bakan bileşen

```css
.card-wrap { container-type: inline-size; }

.card { display: grid; gap: 1rem; }

@container (min-width: 30rem) {
  .card { grid-template-columns: 8rem 1fr; } /* kap genişse yan yana */
}
```

`@container` kabın kendisini değil içindekileri biçimlendirir. Bu yüzden bir sarmalayıcı gerekir.

Öbür araçlar:

- **Mobile-first media query:** Kenar çubuğu, menü gibi sayfa düzeyi değişiklik.
- **`clamp(1rem, 0.9rem + 0.5vw, 1.25rem)`:** Kırılma noktası olmadan akan yazı. İçinde `rem` bulunsun ki kullanıcı yazı boyutu büyütünce tepki versin.
- **`dvh`:** Mobilde adres çubuğu açılıp kapanınca değişen gerçek yükseklik.

### Cascade nasıl karar verir?

```text
1 önem ve kaynak (!important, kullanıcı, tarayıcı)
2 @layer sırası
3 özgüllük: id > class, attribute, pseudo-class > element
4 sonra yazılan kazanır
```

`style=""` attribute’u normal kurallarda 2. adımdan önce gelir, bütün layer’ları ve seçicileri geçer.

==Layer özgüllükten önce gelir: sonraki layer’daki tek class, önceki layer’daki id’yi yener.==

```css
@layer reset, tokens, components, utilities;

@layer components {
  :where(.btn) { padding: .5rem 1rem; background: var(--color-primary); }
}

/* Kütüphaneyi kullanan uygulama: layer dışı stil layer'dakini ezer */
.btn { background: rebeccapurple; }
```

- `:where()` özgüllüğü sıfırlar.
- Renk ve boşluklar custom property olursa tema bir alt ağaçta değiştirilebilir.

### Stil yazma yöntemi

| Yöntem | Kazanç | Bedel |
|---|---|---|
| Tailwind / UnoCSS | İsim ve çakışma derdi yok | Kalabalık markup |
| CSS Modules, Vue `scoped` | Sızıntı yok, düz CSS | Ortak değerler için token gerekir |
| Runtime CSS-in-JS | Prop’a göre stil | Tarayıcıda iş; Server Component ile uyumsuz |
| Shadow DOM | Tam yalıtım | Tema yalnızca custom property ve `::part` ile |

## Aklında kalsın

- Flex tek eksen, Grid iki eksen.
- Sayfa media query, bileşen container query.
- Layer, özgüllükten önce gelir.
- Token = custom property.

## Tuzaklar

- Tekrar kullanılan bileşende viewport media query yazmak.
- Flex öğesinde uzun metin taşınca sebebi aramak. Varsayılan `min-width: auto`’dur, `min-width: 0` ver.

## Devamı sorulabilir

- Koyu temayı nasıl kurarsın, ilk açılışta neden parlama olur?
- `position: sticky` neden çalışmıyor olabilir?
