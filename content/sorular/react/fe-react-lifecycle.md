---
id: fe-react-lifecycle
baslik: Bir React bileşeni hangi evrelerden geçer?
soru_en: Describe the React component lifecycle and map the class lifecycle methods to hooks.
konu: react
zorluk: kolay
onem: iyi
tur: kavram
dakika: 4
etiketler: ["react","lifecycle","useeffect"]
kaynaklar: ["sbe:fe-react-lifecycle"]
ilgili: ["fe-react-useeffect","react-uselayouteffect-tooltip","vue-lifecycle-nexttick"]
sahip: w1
---
## Soru

Bir bileşenin mount’tan unmount’a kadar yaşamını anlat. Class lifecycle metotlarının hook karşılıkları ne? Render ve commit fazı arasındaki fark neden önemli?

## İpuçları

1. Üç evre var: ekrana gelme, güncellenme, ayrılma.
2. Her güncelleme iki fazdır: önce hesapla, sonra uygula. Yan etki hangisinde güvenlidir?
3. `componentWillUnmount` işi hook’ta ayrı bir fonksiyon değildir. Effect’in neresinde durur?

## Kısa cevap

Bileşen mount, update ve unmount evrelerinden geçer. Her güncellemede React önce **render** fazında hesaplar, sonra **commit** fazında DOM’a uygular ve effect’leri çalıştırır. ==Render saf kalmalı, yan etki effect’e ya da event handler’a yazılmalıdır.==

## Cevap

### Evreler

```text
mount    render -> DOM’a ekle -> effect kurulur
update   render -> DOM’u güncelle -> eski cleanup -> yeni effect
unmount  cleanup -> DOM’dan kaldır
```

Update’i kendi state’i, parent’ın render’ı ya da okunan context başlatır.

### İki faz

- **Render fazı:** bileşen fonksiyonu çalışır. React bu fazı kesebilir, bırakabilir, baştan başlatabilir.
- **Commit fazı:** DOM güncellenir. Kesilmez.

Render içinde `fetch` atarsan, React aynı render’ı iki kez çalıştırdığında iki istek gider. StrictMode geliştirmede bunu bilerek yapar.

### Eşleme

| Class | Hook | Not |
|---|---|---|
| `constructor`, `this.state` | `useState` | Pahalı başlangıç için `useState(() => ...)` |
| `componentDidMount` | `useEffect(fn, [])` | En yakın zamanlama aslında `useLayoutEffect` |
| `componentDidUpdate` | `useEffect(fn, [a])` | Mount’ta da çalışır |
| `componentWillUnmount` | Effect’in cleanup’ı | Dependency değişince de çalışır |
| `shouldComponentUpdate` | `React.memo` | Yalnızca prop’lara bakar |
| `componentDidCatch` | Yok | Class ya da `react-error-boundary` |

### Eşlemenin sınırı

Class’ta “bileşen ne zaman ne yapıyor?” diye düşünürsün. ==Hook’ta soru “hangi değerle neyi eşitliyorum?” olur.==

```jsx
useEffect(() => {
  const sub = subscribe(roomId)
  return () => sub.unsubscribe()
}, [roomId])
```

Class’ta bu iş üç metoda dağılır. `componentDidUpdate` içinde `roomId` kontrolünü unutmak da sık bir hatadır. Hook’ta kurulum ve temizlik yan yanadır.

## Aklında kalsın

- Mount, update, unmount.
- Render hesaplar, commit uygular.
- Cleanup yalnızca unmount’ta değil, her yeniden çalışmadan önce de çalışır.

## Tuzaklar

- Effect’i lifecycle metodunun birebir kopyası sanıp dependency’leri “ne zaman çalışsın” diye seçmek.
- Render sırasında abonelik açmak ya da `localStorage`’a yazmak.

## Devamı sorulabilir

- Parent ve child effect’lerinin sırası nedir? Child’ınki önce çalışır.
