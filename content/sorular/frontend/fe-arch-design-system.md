---
id: fe-arch-design-system
baslik: Bir design system’i nasıl kurar ve yaşatırsın?
soru_en: How do you build and maintain a design system or component library, and when should you not build one?
konu: frontend
zorluk: orta
onem: iyi
tur: tasarim
dakika: 6
etiketler: ["design-system","tokens","storybook","accessibility"]
kaynaklar: ["sbe:fe-arch-design-system"]
ilgili: ["fe-css-layout-responsive","fe-semantic-html-a11y","fe-accessible-combobox","test-e2e-strategy"]
sahip: w3
---
## Soru

Üç ürün ekibi aynı butonu üç farklı biçimde yazmış. Ortak bir bileşen kütüphanesi kurman isteniyor. Nereden başlar, sürümleri nasıl yönetir, ne zaman “yazmayalım” dersin?

## İpuçları

1. Bileşenden önce hangi kararlar ortaklaşmalı: renk, boşluk, yazı?
2. Açılır menünün klavye davranışını baştan yazmak zorunda mısın?
3. Butonun prop’unu değiştirdin. Üç ekip ne zaman, nasıl haberdar olur?

## Kısa cevap

Token’larla başlar, erişilebilir bir headless temel üstüne birkaç bileşen kurar, Storybook ile belgeler, semver ile yayınlarım. ==Design system bir ürün gibidir: kullanıcısı, sürümü ve bakım maliyeti vardır.== Farkımız yalnızca renkse hazır kütüphaneyi temalandırmak daha ucuzdur.

## Cevap

### 1. Token

İki kat kur: ham değer ve anlam.

```css
:root {
  --blue-600: #2563eb;            /* ham */
  --color-action: var(--blue-600); /* anlam */
  --space-2: .5rem;
}
[data-theme='dark'] { --color-action: #93c5fd; }
```

==Bileşen yalnızca anlam token’ını kullanır, tema değişince bileşen değişmez.==

### 2. Bileşen

Dialog, menü ve combobox’ın klavye ve ARIA davranışı zordur. Radix, React Aria, Base UI ya da Vue’da Reka UI gibi stilsiz bir temel bunu verir, sen görünümü eklersin.

```tsx
import { cva, type VariantProps } from 'class-variance-authority'

const button = cva('btn', {
  variants: {
    tone: { primary: 'btn-primary', danger: 'btn-danger' },
    size: { sm: 'btn-sm', md: 'btn-md' },
  },
  defaultVariants: { tone: 'primary', size: 'md' },
})

type ButtonProps = React.ComponentProps<'button'> & VariantProps<typeof button>

export function Button({ tone, size, className, type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={button({ tone, size, className })} {...rest} />
}
```

`tone="red"` derlenmez. `...rest` sayesinde `aria-*`, `disabled` ve `ref` (React 19) geçer.

### 3. Kalite kapısı

- **Storybook:** Her durum bir story: boş, uzun metin, hata, koyu tema.
- **Otomatik erişilebilirlik kontrolü** ve elle klavye denemesi.
- **Görsel regresyon:** Ekran görüntüsü farkı.

### 4. Yayın

- Semver: prop silmek ya da anlamını değiştirmek major’dır. Changelog’u otomatik üret (Changesets).
- Önce `deprecated` işaretle, bir major boyunca ikisi de çalışsın, mümkünse codemod ver.
- `sideEffects` ve ESM ile tree shaking’i koru.

### 5. Yönetişim

Kim bileşen ekleyebilir? Bir kural: en az iki ekip isteyince girer. Özel durumu ürün ekibi kendi tarafında, token’larla çözer. Benimsenmeyi ölç: kaç ekran ortak bileşeni kullanıyor?

### Ne zaman yazmam?

Tek ürün, küçük ekip, sıradan arayüz. Hazır kütüphaneyi temalandır ya da shadcn/ui gibi kodu repona kopyalayan yaklaşımı seç. İkincisinde kod senindir, güncellemesi de.

## Aklında kalsın

- Token, primitive, belge, sürüm.
- Ham token ve anlam token’ı ayrı.
- Zor davranışı headless kütüphaneden al.
- Yazmak kolay, yaşatmak pahalı.

## Tuzaklar

- Kullanıcısı olmadan 40 bileşen yazmak.
- Her istek için yeni prop ekleyip butonu 30 prop’lu hâle getirmek.

## Devamı sorulabilir

- Figma ile kodu nasıl eşit tutarsın?
- React ve Vue ekipleri aynı sistemi nasıl paylaşır?
