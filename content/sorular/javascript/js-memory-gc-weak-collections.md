---
id: js-memory-gc-weak-collections
baslik: Uzun süre açık kalan bir uygulamada bellek neden büyür, nasıl bulursun?
soru_en: A long-running SPA slowly grows in memory. How does GC work, what causes leaks, and where do weak collections fit in?
konu: javascript
zorluk: zor
onem: iyi
tur: kavram
dakika: 8
etiketler: ["memory-leak","garbage-collection","weakmap","devtools"]
kaynaklar: ["ios:js-memory-gc-weak-collections","sbe:fe-js-gc-leaks"]
ilgili: ["fe-js-closure","js-mc-lru-cache","fe-js-collections"]
sahip: w2
---
## Soru

Saatlerce açık kalan bir SPA’nın belleği yavaş yavaş büyüyor. Garbage collection nasıl çalışır, sızıntı nasıl oluşur, nasıl bulursun? `WeakMap` ve `WeakSet` nerede işe yarar?

## İpuçları

1. GC neye ihtiyacın olduğunu bilemez. Bir nesnenin silinip silinmeyeceğine hangi özelliğe bakarak karar verir?
2. Bileşen kapandıktan sonra ona hâlâ referans tutabilecek şeyleri say: listener, zamanlayıcı, cache, closure, DOM.
3. `WeakMap`, anahtarındaki nesneyi yaşatmaz. Bu yüzden neden gezilemez ve `size` alanı yoktur?
4. Bulmak için: heap snapshot al, şüpheli işlemi birkaç kez tekrarla, yeni snapshot al ve karşılaştır.

## Kısa cevap

GC, köklerden ulaşılamayan nesneleri siler. ==Sızıntı, artık gerekmeyen ama hâlâ ulaşılabilen bellektir.== Genelde kaldırılmamış listener, durdurulmamış zamanlayıcı ya da sınırsız cache yüzünden olur, heap snapshot karşılaştırarak bulunur.

## Cevap

### GC nasıl karar verir?

Kökler global nesne, çalışan stack ve ulaşılabilen closure’lardır. V8 bunlardan başlayıp ulaştığı nesneleri işaretler, kalanları siler. Nesnelerin çoğu kısa yaşadığı için bellek kuşaklara ayrılır: genç kuşak sık ve ucuz temizlenir, hayatta kalanlar eski kuşağa taşınır.

### Sık görülen sızıntılar

| Kaynak | Önlem |
| --- | --- |
| `window`, socket ya da store üzerinde kalan listener | temizlik fonksiyonunda kaldır |
| `setInterval` | `clearInterval` |
| Sürekli büyüyen `Map` cache’i | LRU ya da süre sınırı |
| DOM’dan silinmiş ama değişkende duran element | referansı bırak |
| Büyük veriyi yakalayan uzun ömürlü closure | yalnızca gereken alanı yakala |
| Node’da modül seviyesinde büyüyen dizi | sınır koy ya da dışarı taşı |

React’te temizlik yeri `useEffect` dönüş fonksiyonu, Vue’da `onUnmounted`. Birden çok listener için tek sinyal yeterlidir:

```js
const controller = new AbortController()
const { signal } = controller

window.addEventListener('resize', onResize, { signal })
document.addEventListener('keydown', onKey, { signal })

controller.abort() // iki listener da kalkar
```

### Güçlü ve zayıf koleksiyonlar

| | Anahtar | Gezilir mi? | Anahtarı yaşatır mı? |
| --- | --- | --- | --- |
| `Map` | her değer | evet | evet |
| `Set` | her değer | evet | evet |
| `WeakMap` | nesne, kayıtsız symbol | hayır | **hayır** |
| `WeakSet` | nesne, kayıtsız symbol | hayır | **hayır** |

```js
const meta = new WeakMap()

function track(el) {
  meta.set(el, { seenAt: Date.now() })
}
// el başka hiçbir yerde tutulmuyorsa kaydı da silinebilir
```

İçerik GC’nin ne zaman çalıştığına bağlı olduğu için gezilemezler ve `size` alanları yoktur. ==`WeakMap` boyutu sınırlı bir cache değildir, sahibi olmadığın nesneye bilgi iliştirme aracıdır.== `WeakRef` ve `FinalizationRegistry` da vardır ama zamanlamaları belirsizdir, iş mantığını bunlara bağlama.

### Nasıl bulursun?

1. Chrome DevTools Memory sekmesinde snapshot al.
2. Şüpheli işlemi birkaç kez yap, örneğin aynı ekranı 10 kez açıp kapat.
3. GC’yi elle tetikle ve ikinci snapshot’ı al.
4. Comparison görünümünde sayısı artan nesnelere bak. “Detached” diye aratıp kopuk DOM elementlerini bul.
5. Retainers bölümü nesneyi kimin tuttuğunu gösterir.

Node’da aynı araçlara `node --inspect` ile bağlanırsın.

## Aklında kalsın

- Karar ölçütü kullanım değil, ulaşılabilirlik.
- Listener, zamanlayıcı, cache, kopuk DOM, closure.
- Zayıf koleksiyonlar gezilemez.
- Snapshot, tekrar, snapshot, karşılaştır.

## Tuzaklar

- “GC var, JavaScript’te sızıntı olmaz” demek.
- Tek snapshot’a bakıp karar vermek. Büyüme ancak karşılaştırınca görünür.

## Devamı sorulabilir

- `Map` ile sınırlı bir LRU cache nasıl yazarsın?
- Üretimde bir Node process’inin belleğini nasıl izlersin?
