---
id: fe-arch-i18n
baslik: Uygulamaya Japonca ve Arapça ekleyeceksin: i18n’i nasıl kurarsın?
soru_en: How do you design an app for multiple languages, including plurals, dates, currencies and right-to-left layouts?
konu: frontend
zorluk: orta
onem: ek
tur: tasarim
dakika: 6
etiketler: ["i18n","intl","localization","rtl"]
kaynaklar: ["sbe:fe-arch-i18n"]
ilgili: ["next-metadata-seo","fe-semantic-html-a11y","fe-arch-code-splitting"]
sahip: w3
---
## Soru

Türkçe yazılmış uygulamaya İngilizce, Japonca ve Arapça eklenecek. Metinleri, sayıları, çoğulları, sağdan sola yazımı, URL’yi ve eksik çevirileri nasıl ele alırsın?

## İpuçları

1. `'Toplam ' + n + ' ürün'` Japoncada aynı sırayla kurulur mu?
2. Tarih ve para biçimini elle yazmana gerek var mı?
3. Arapçada `margin-left` hangi tarafta kalır?

## Kısa cevap

Metinler anahtarlı mesaj dosyalarına, sayı ve tarih `Intl`’e, yön mantıksal CSS özelliklerine gider; dil URL’de görünür. ==Cümleyi asla parça birleştirerek kurmam, her dilin kelime sırası ve çoğul kuralı farklıdır.== Eksik anahtarı CI yakalar.

## Cevap

### Mesajlar

```json
{
  "cart.items": "{count, plural, =0 {Sepetin boş} other {Sepetinde # ürün var}}"
}
```

Bu biçim ICU MessageFormat’tır. Çoğul sayısı dile göre değişir:

```js
const rule = (lng, n) => new Intl.PluralRules(lng).select(n)
rule('en', 1) // 'one'     1 item / 2 items
rule('ja', 1) // 'other'   Japoncada tek biçim
rule('ar', 3) // 'few'     Arapçada altı biçim
```

Türkçede sayıdan sonra isim çoğul olmaz (“3 ürün”). `count === 1 ? ... : ...` yazmak bu yüzden yetmez.

Kütüphane: React’te react-i18next, Next.js’te next-intl, Vue’da vue-i18n.

### Sayı, para, tarih

```js
new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(1234.5) // ₺1.234,50
new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(1234)   // ￥1,234
new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'Asia/Tokyo' }).format(date)
```

- Para birimi dilden **bağımsızdır**. Dili değiştirmek fiyatı TRY’den JPY’ye çevirmez.
- Sunucu ve tarayıcı farklı saat dilimindeyse hydration uyuşmaz. `timeZone`’u açıkça ver.

### Yön

```html
<html lang="ar" dir="rtl">
```

```css
.icon { margin-inline-end: .5rem; }  /* margin-right değil */
.menu { inset-inline-start: 0; text-align: start; }
```

Ok gibi yön gösteren ikonlar çevrilir, logo çevrilmez.

### URL ve SEO

Dil yolda dursun: `/tr/urunler`, `/ja/products`. Link paylaşınca dil korunur, arama motoru her sürümü görür. Sürümleri `hreflang` ile birbirine bağla. İlk ziyarette `Accept-Language` ile öner, kullanıcının seçimini ezme.

### Süreç

- Yalnızca etkin dilin dosyasını yükle.
- ==Eksik anahtar CI’da build’i düşürsün, kullanıcı `cart.items` yazısını görmesin.==
- Çevirmene bağlam ver: “Aç” düğmesi mi, sıfat mı?
- Metin uzayabilir. Sahte dil (pseudo-locale) ile taşmaları erken gör.

### Türkçe I tuzağı

```js
'istanbul'.toUpperCase()           // 'ISTANBUL'
'istanbul'.toLocaleUpperCase('tr') // 'İSTANBUL'
```

Kullanıcıya gösterilen metinde `tr` kullan. Kod, e-posta ve anahtar karşılaştırmada dilden bağımsız olanı kullan.

## Aklında kalsın

- Cümle parçalanmaz, mesajın tamamı çevrilir.
- Biçimi `Intl` yapar.
- `inline-start` ve `inline-end`, sol ve sağ değil.
- Dil URL’de, eksik anahtar CI’da.

## Tuzaklar

- Dili bayrakla göstermek. Bayrak ülkedir.
- Hata mesajını sunucudan çevrilmiş metin olarak almak. Kod al, istemcide çevir.

## Devamı sorulabilir

- Kullanıcının girdiği içerik kaç dilde saklanır?
- Japoncada satır kırma ve font yükleme neden ayrı dikkat ister?
