---
id: fe-semantic-html-a11y
baslik: Semantik HTML neden önemli, ARIA’yı ne zaman kullanırsın?
soru_en: Why does semantic HTML matter, how do you make a custom component accessible, and when should you avoid ARIA?
konu: frontend
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["accessibility","html","aria","wcag"]
kaynaklar: ["ios:fe-semantic-html-a11y","sbe:fe-browser-html-semantics","sbe:fe-arch-a11y"]
ilgili: ["fe-accessible-dialog-review","fe-accessible-combobox","test-testing-library"]
sahip: w3
---
## Soru

Ekipten biri tıklanabilir kartı şöyle yazmış. Neyi kaybettiğini anlat, düzelt. Ardından ARIA’nın ne zaman gerektiğini, WCAG’in ne istediğini ve erişilebilirliği nasıl test ettiğini açıkla.

```html
<div class="card" onclick="openOrder(42)">
  <div class="title">Sipariş 42</div>
  <div class="btn">Detayı aç</div>
</div>
```

## İpuçları

1. Ekran okuyucu piksel okumaz. Hangi yapıyı okur, o yapı nereden gelir?
2. `<button>` sana neleri bedava verir? Listele, sonra `<div onclick>` ile karşılaştır.
3. `div`’e `role="button"` eklersen ne kazanırsın, ne hâlâ eksiktir?
4. Önce native element, yetmezse ARIA deseni: ad, rol, durum, klavye, focus.

## Kısa cevap

Semantik elementler rol, ad, klavye ve focus davranışını bedava verir; tarayıcı bunlardan ekran okuyucunun okuduğu erişilebilirlik ağacını kurar. ==ARIA’nın ilk kuralı: işi gören native element varsa ARIA kullanma.== ARIA yalnızca duyurulanı değiştirir, davranış eklemez.

## Cevap

### Kartta ne eksik?

`div` Tab ile odaklanmaz, Enter ile çalışmaz, ekran okuyucuya tıklanabilir olduğunu söylemez, yeni sekmede açılmaz. İş bir sayfaya gitmekse doğru element linktir:

```html
<article class="card">
  <h3>Sipariş 42</h3>
  <a href="/orders/42">Sipariş 42 detayını aç</a>
</article>
```

- **Bir yere gidiyorsa** `<a href>`: orta tık, adres kopyalama, yeni sekme çalışır.
- **Bir iş yapıyorsa** `<button type="button">`: Enter ve Space ile çalışır.

### Varsayılan olarak kullanacakların

- **Yapı:** `header`, `nav`, `main`, `footer`, `aside`. Ekran okuyucu kullanıcısı bu bölgeler arasında atlar.
- `article` tek başına anlamlı içerik, `section` başlığı olan konu grubu, `div` anlamsız kap.
- **Başlık:** `h1`’den başlayan, seviye atlamayan sıra.
- **Form:** Her input için `label`, gruplar için `fieldset` ve `legend`. Placeholder label değildir: yazınca kaybolur.
- **Görsel:** Anlamlı `alt`; süs görselinde `alt=""`.
- **Veri:** Tablo için gerçek `table`.

Aynı yapı kodu okunur kılar, arama motoruna da sayfanın konusunu anlatır.

### ARIA ne zaman?

Native karşılığı olmayan bileşende: combobox, sekme, ağaç menü. Yanlış ARIA, hiç ARIA olmamasından kötüdür.

```html
<!-- rol var, davranış yok: tabindex, Enter, Space ve focus stili elle yazılmalı -->
<div role="button" tabindex="0">Kaydet</div>

<!-- doğru kullanım: native button'un durumunu duyurmak -->
<button type="button" aria-expanded="false" aria-controls="menu-1">Menü</button>
<ul id="menu-1" hidden>...</ul>

<div role="status"></div> <!-- içine "Kaydedildi" yazınca duyurulur -->
```

Özel bileşende WAI-ARIA Authoring Practices (APG) desenini izle:

1. **Ad, rol, durum:** `role="tab"`, `aria-selected`, erişilebilir bir ad.
2. **Klavye:** Beklenen tuşlar (sekmelerde oklar, dialog’da Escape).
3. **Focus:** Görünür `:focus-visible` stili, açılınca içeri giren, kapanınca geri dönen focus.
4. **Duyuru:** Sonradan gelen bilgi için `aria-live`.

Radix UI ve React Aria gibi kütüphaneler bu davranışları hazır verir.

### WCAG ne ister?

WCAG 2.2 dört ilkeye dayanır: algılanabilir, işletilebilir, anlaşılabilir, sağlam. Olağan hedef AA seviyesidir:

- Normal metinde en az 4,5:1, büyük metinde 3:1 kontrast.
- Bilgiyi yalnızca renkle verme.
- Her şey klavyeyle yapılabilsin.
- Dokunma hedefi en az 24x24 CSS pikseli olsun ya da çevresinde yeterli boşluk kalsın.
- %200 yakınlaştırmada içerik kaybolmasın.

AA şartı olmasa da `prefers-reduced-motion` tercihine uy.

### Nasıl test edersin?

1. Fareyi bırak, sayfayı Tab ile dolaş.
2. VoiceOver ya da NVDA ile dinle.
3. axe ya da Lighthouse çalıştır, CI’a ekle.

==Otomatik araç sorunların yalnızca bir kısmını bulur.== `alt` var mı diye bakar, doğru mu diye bakamaz.

## Aklında kalsın

- Gidiyorsa link, yapıyorsa button.
- ARIA duyuruyu değiştirir, davranışı değil.
- Özel bileşen = ad, rol, durum + klavye + focus.
- Test: klavye, ekran okuyucu, sonra otomatik araç.

## Tuzaklar

- `role="button"` ekleyip klavyeyi unutmak.
- `outline: none` yazıp yerine bir focus stili koymamak.
- Lighthouse 100 verdi diye erişilebilir saymak.

## Devamı sorulabilir

- Toast bildirimini nasıl erişilebilir yaparsın?
- SPA’da sayfa değişince ekran okuyucu bunu nasıl anlar?
