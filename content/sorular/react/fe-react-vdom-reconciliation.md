---
id: fe-react-vdom-reconciliation
baslik: Virtual DOM nasıl çalışır, gerçekten daha mı hızlıdır?
soru_en: How do the virtual DOM and reconciliation work, and is the virtual DOM really faster?
konu: react
zorluk: orta
onem: sart
tur: kavram
dakika: 5
etiketler: ["react","virtual-dom","reconciliation","fiber"]
kaynaklar: ["sbe:fe-react-vdom-reconciliation"]
ilgili: ["react-reconciliation-keys","fe-react-lifecycle","react-performance-transitions"]
sahip: w1
---
## Soru

State değişince React hangi DOM değişikliğini yapacağını nasıl buluyor? “Virtual DOM, gerçek DOM’dan hızlıdır” cümlesi doğru mu?

## İpuçları

1. Bileşen fonksiyonu DOM mu döndürüyor, yoksa DOM’u tarif eden nesneler mi?
2. İki ağacı tam karşılaştırmak pahalıdır. React bunu hangi iki varsayımla ucuzlatır?
3. Karşılaştırma da bir iştir. Tek satırı elle güncellemek mi, ağacı karşılaştırıp güncellemek mi daha az iş?
4. Doğru cevap hızda değil, yazdığın kodun biçiminde.

## Kısa cevap

Render hafif bir nesne ağacı üretir, React onu öncekiyle karşılaştırır ve yalnızca farkı DOM’a uygular. ==Virtual DOM elle yazılmış en iyi DOM kodundan hızlı değildir.== Değeri, bildirimsel kod yazarken güncellemeyi yeterince ucuz yapmasıdır.

## Cevap

### Element ağacı

JSX bir DOM düğümü değil, düz bir nesne üretir:

```jsx
<button className="save">Kaydet</button>
// kabaca: { type: 'button', props: { className: 'save', children: 'Kaydet' } }
```

Her render yeni bir ağaç demektir. React bunu öncekiyle karşılaştırır. Bu karşılaştırmaya **reconciliation** denir.

### Karşılaştırma kuralları

1. **Tip farklıysa** (`<div>` yerine `<section>`) alt ağaç kaldırılır, state’iyle birlikte yeniden kurulur.
2. **Tip aynıysa** düğüm korunur, yalnızca değişen prop’lar güncellenir.
3. **Listelerde** elemanlar `key` ile eşleştirilir.

```jsx
// isEditing değişince Profile sıfırlanır: dıştaki tip değişti
isEditing ? <section><Profile /></section> : <div><Profile /></div>
```

### Render ile commit farkı

- **Render:** fonksiyonlar çalışır, fark hesaplanır. Ekrana bir şey yazılmaz. Kesilebilir ve tekrar başlatılabilir, bu yüzden saf olmalıdır.
- **Commit:** farklar DOM’a tek seferde, kesilmeden uygulanır.

==Bir bileşenin render olması DOM’un değiştiği anlamına gelmez.==

### Fiber

Fiber, React’in işi küçük birimlere bölen iç yapısıdır. Her bileşen için bir kayıt tutar. React acil bir güncelleme gelince (tuşa basma) acil olmayan render’ı bırakıp ona geçebilir. `useTransition` ve Suspense bu yapıya dayanır.

### “Daha hızlı” mı?

Hayır, karşılaştırma ek iştir. Asıl pahalı kısım DOM nesnesine dokunmak da değildir, gereksiz yere tetiklenen layout ve paint’tir. React değişiklikleri toplayıp az sayıda işlemle uygulayarak bunu azaltır.

Virtual DOM kullanmayan yaklaşımlar da var: Svelte ve Solid güncellenecek yeri derleme ya da sinyal düzeyinde bilir. Vue’nun Vapor Mode’u da aynı yöndedir ve Vue 3.6 ile gelir (Ocak 2027’de hâlâ sürüm adayı).

## Aklında kalsın

- JSX nesne üretir, DOM’u commit günceller.
- Farklı tip sıfırlar, aynı tip günceller, liste key ile eşleşir.
- Virtual DOM bir hız hilesi değil, bir denge tercihidir.
- Render saf olmalı, çünkü kesilip tekrarlanabilir.

## Tuzaklar

- “Gerçek DOM yavaştır” deyip bırakmak. Maliyet layout ve paint’ten gelir.
- Render ile DOM güncellemesini aynı şey sanmak.

## Devamı sorulabilir

- React Compiler bu adımların hangisini azaltır?
- Render sırasında yan etki yazarsan ne olabilir?
