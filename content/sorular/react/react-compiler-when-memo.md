---
id: react-compiler-when-memo
baslik: React Compiler açılınca bütün useMemo’ları silmeli misin?
soru_en: Your team enables the React Compiler and someone wants to delete every useMemo, useCallback and memo in the same PR. What does it do, what can break, and where would you keep manual memoization?
konu: react
zorluk: zor
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["react","react-compiler","memo","performans"]
kaynaklar: ["ios:react-compiler-when-memo"]
ilgili: ["react-memo-callback-ref","react-rules-of-hooks","react-performance-transitions"]
sahip: w1
---
## Soru

Ekip büyük bir projede React Compiler’ı açıyor. Biri aynı PR’da bütün `useMemo`, `useCallback` ve `React.memo` kullanımlarını silmek istiyor. Derleyici ne yapıyor, ne bozulabilir, elle memo’yu nerede tutarsın?

## İpuçları

1. Derleyici build sırasında çalışır. Çıktıyı güvenle saklamak için bileşenin hakkında neyi varsaymak zorunda?
2. Prop’u yerinde değiştiren bir bileşen bugün “tesadüfen” çalışıyor olabilir. Memo’lanınca ne olur?
3. Bir değerin aynı referans kalması nerede hız değil **doğruluk** meselesidir? Effect dependency’lerini düşün.
4. Açma ve silme işlerini ayır, ikisinin arasına ölçüm koy.

## Kısa cevap

React Compiler, React kurallarına uyan bileşenleri build sırasında otomatik memo’layan bir araçtır. ==Aynı PR’da silmem: önce lint kurallarını düzeltir, derleyiciyi kademeli açar ve ölçerim.== Elle memo’yu, referansın anlam taşıdığı effect dependency’lerinde ve kimlik karşılaştıran kütüphanelerde tutarım.

## Cevap

### Ne yapar?

Veri akışını inceler ve değerleri, fonksiyonları, JSX parçalarını girdilerine göre saklar. Bunu elle yazılandan daha ince yapabilir. Erken `return` sonrasındaki değerleri de saklar, hook ile bunu yapamazsın.

1.0 sürümü Ekim 2025’te çıktı. React 17, 18 ve 19 ile çalışır. 17 ve 18 için `target` ayarı ve `react-compiler-runtime` paketi gerekir.

### Neye güvenir?

React kurallarına:

- Render saf, prop ve state değiştirilmiyor.
- `ref.current` render sırasında okunmuyor.
- Hook’lar koşulsuz çağrılıyor.

==Kural ihlalini saptadığı bileşeni derlemeden atlar.== Her ihlali saptayamaz, bu yüzden riskli kod şudur:

```jsx
function Tags({ tags }) {
  tags.sort() // prop’u yerinde değiştiriyor
  return <p>{tags.join(', ')}</p>
}
```

Doğrusu `const sorted = [...tags].sort()`.

### Nasıl açarsın?

```bash
npm i -D babel-plugin-react-compiler eslint-plugin-react-hooks@latest
```

1. Lint kurallarını aç, ihlalleri düzelt.
2. Derleyiciyi tek klasörde ya da `compilationMode: 'annotation'` ile yalnızca `'use memo'` yazan bileşenlerde aç.
3. React DevTools’ta “Memo ✨” rozetine ve Profiler’a bak.
4. Sorunlu bileşeni geçici olarak `'use no memo'` ile dışarıda bırak.
5. Kapsamı genişlet.

Next.js’te `reactCompiler: true` ayarı vardır.

### Elle memo nerede kalır?

- **Effect dependency:** soket her render’da yeniden bağlanmasın diye referansın sabit kalması gerekiyorsa bunu açıkça yaz.
- **Kimlik karşılaştıran kütüphaneler:** bazı grafik ve tablo kütüphaneleri.
- **Atlanan bileşenler**, düzeltilene kadar.
- **Bileşenler arasında paylaşılan pahalı hesap:** derleyicinin saklaması bileşene özeldir. Burada store ya da modül düzeyinde cache gerekir.

### PR hakkında

React belgesi mevcut kod için ya memo’ları bırakmayı ya da dikkatli testle kaldırmayı öneriyor, çünkü silmek derleme çıktısını değiştirebilir. Yeni kodda derleyiciye güven. Eskiyi küçük PR’larla temizle.

## Aklında kalsın

- Derleyici build aracıdır, anlamı değil çalışma miktarını değiştirir.
- React kurallarına uymak ön şarttır.
- Açma ve silme ayrı PR’lardır.
- Sanallaştırmanın ve yavaş algoritmanın yerini tutmaz.

## Tuzaklar

- “Derleyici var, performans işi bitti” demek.
- Ölçüm almadan bütün projede açmak.

## Devamı sorulabilir

- Bir bileşenin derlendiğini nasıl doğrularsın?
- Derleyici `useDeferredValue` ihtiyacını kaldırır mı?
