---
id: beh-dd-rei-kit
baslik: Hazır kütüphane varken neden kendi UI kütüphaneni yazdın?
soru_en: I see you maintain a UI library on npm. Why build your own? How do you design component APIs, handle accessibility, and version changes without breaking users?
konu: davranis
zorluk: orta
onem: iyi
tur: proje
dakika: 10
etiketler: ["proje-anlatimi","tasarim-sistemi","vue","typescript","erisilebilirlik","semver","npm"]
kaynaklar: ["ios:beh-dd-rei-kit"]
ilgili: ["beh-dd-accessibility-platform","ip-explaining-tradeoffs","beh-tell-me-about-yourself"]
sahip: w7
---
## Soru

*“npm’de bir UI kütüphanen var. Hazırını kullanmak yerine neden kendin yaptın? Bileşen API’lerini nasıl tasarlıyorsun, erişilebilirliği nasıl sağlıyorsun, kullananları bozmadan nasıl sürüm çıkarıyorsun?”*

## İpuçları

1. “Neden X’i kullanmadın?” sorusu gerçek bir cevap ister. “Öğrenmek istedim” yetmez.
2. Kütüphane neye karar verir, neyi uygulamaya bırakır?
3. “WCAG uyumlu” dersen nasıl kontrol ettiğini de söyle.
4. Her yerde kullanılan bir prop’u nasıl değiştirirsin?

## Kısa cevap

Gerçek nedenimi ve bakım maliyetini birlikte söyler, API ilkelerimi örneklerle anlatırım. Erişilebilirliği nasıl test ettiğimi ve kırıcı değişikliği nasıl duyurduğumu eklerim. ==Kütüphaneyi kullanıcısı olan bir ürün gibi anlatırım.==

## Cevap

### 1. Neden?

Gerçek bir ihtiyaç söyle ve bedelini kabul et: kütüphane bakımı bitmeyen bir iştir, çoğu ekip hazırını seçmelidir. Bu cümle seni savunmada değil, değerlendiren konumda gösterir.

### 2. API ilkeleri

- **Metni prop olarak al.** Kütüphane çeviri aracı çağırmazsa uygulamaya i18n seçimi dayatmaz.
- **Tipi taşı.** Değerin tipi girdiden çıktıya korunmalı:

```vue
<script setup lang="ts" generic="T extends string | number">
defineProps<{ options: { value: T; label: string }[]; label: string }>()
const model = defineModel<T>()
</script>
```

`options` içinde `'jpy' | 'usd'` varsa `v-model` de aynı tipi ister, yanlış değer derlemede yakalanır.

- **İyi varsayılan, çıkış kapısı slot.** Çoğu kullanım tek satır, özel durum slot ile.

### 3. Erişilebilirlik

“WCAG uyumlu” demek yerine ne yaptığını söyle: klavye kullanımı, dialog’da odak yönetimi, ARIA rolleri, paletlerde kontrast kontrolü. ==Bulup düzelttiğin tek bir gerçek hata, uyumluluk iddiasından ikna edicidir.==

### 4. Sürümleme

Semantic versioning: `major.minor.patch`. Kırıcı değişiklik yalnız major’da. Bir prop’u değiştirmenin güvenli yolu:

1. Yeni prop’u ekle, eskisi çalışmaya devam etsin (minor).
2. Eskisini `@deprecated` işaretle, geliştirmede uyarı ver.
3. Changelog’a geçiş örneği yaz.
4. Sonraki major’da kaldır.

### 5. Ne öğrendin?

API kararını geri almak zordur, çünkü başkaları ona dayanır. Belge ve örnek de kod kadar değerlidir.

## Aklında kalsın

- Dürüst neden ve bakım maliyeti.
- Somut örnekli API ilkeleri.
- Erişilebilirliğin nasıl kontrol edildiği.
- Önce duyur, sonra kaldır.

## Tuzaklar

- Yalnızca “öğrenmek için” demek.
- Nasıl kontrol ettiğini açıklamadan tam WCAG uyumu iddia etmek.
- Kırıcı değişikliğin bedelini görmemek.

## Devamı sorulabilir

- Her yerde kullanılan bir prop’ta kırıcı değişikliği nasıl yaparsın?
- Klavye erişimini nasıl test edersin?

## Kaynaklar

- [REI-KIT (npm)](https://www.npmjs.com/package/rei-kit)
- [Semantic Versioning](https://semver.org/)
- [Vue: Generics in script setup](https://vuejs.org/api/sfc-script-setup.html#generics)
