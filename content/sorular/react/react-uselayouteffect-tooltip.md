---
id: react-uselayouteffect-tooltip
baslik: Tooltip önce yanlış yerde görünüp neden zıplıyor?
soru_en: A tooltip flashes in the wrong position before jumping into place. Why, and when is useLayoutEffect the right fix?
konu: react
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 5
etiketler: ["react","uselayouteffect","useeffect","dom"]
kaynaklar: ["repo:fullstack-interview-prep/04-react-app/src/pages/HooksTour.jsx"]
ilgili: ["fe-react-useeffect","fe-react-lifecycle","vue-lifecycle-nexttick"]
sahip: w1
---
## Soru

Tooltip yüksekliğini ölçüp butonun üstüne yerleşiyor. Ama açılırken bir an aşağıda görünüp yukarı zıplıyor. Neden, nasıl düzeltirsin?

```jsx
function Tooltip({ targetTop, children }) {
  const ref = useRef(null)
  const [height, setHeight] = useState(0)

  useEffect(() => {
    setHeight(ref.current.getBoundingClientRect().height)
  }, [])

  return (
    <div ref={ref} style={{ position: 'fixed', top: targetTop - height }}>
      {children}
    </div>
  )
}
```

## İpuçları

1. İlk render’da `height` sıfır. Tooltip nereye çizilir?
2. `useEffect` ekran boyanmadan önce mi, genellikle sonra mı çalışır?
3. DOM güncellendikten sonra ama boyamadan önce çalışan bir effect var.

## Kısa cevap

`useEffect` çoğunlukla boyamadan sonra çalışır, bu yüzden kullanıcı önce `height = 0` olan yanlış konumu görür. ==`useLayoutEffect` DOM güncellendikten sonra, boyamadan önce çalışır ve ölçümle düzeltmeyi aynı karede bitirir.== Boyamayı beklettiği için yalnızca ölçümde kullanırım.

## Cevap

### Zaman çizgisi

```text
useEffect:        render(0) -> DOM -> BOYA -> ölç -> render(40) -> DOM -> BOYA
useLayoutEffect:  render(0) -> DOM -> ölç -> render(40) -> DOM -> BOYA
```

Birincide iki boyama var, zıplama buradan gelir.

### Düzeltme

```jsx
useLayoutEffect(() => {
  setHeight(ref.current.getBoundingClientRect().height)
}, [])
```

Effect içindeki state güncellemesi boyamadan önce senkron işlenir. Kullanıcı yalnızca son konumu görür.

### Ne zaman hangisi?

| İş | Hook |
|---|---|
| İstek, abonelik, analytics, timer | `useEffect` |
| DOM ölçüp konum ya da boyut düzeltmek | `useLayoutEffect` |
| Kaydırma konumunu boyamadan ayarlamak | `useLayoutEffect` |

==Varsayılanın `useEffect` olsun.== `useLayoutEffect` içindeki uzun iş ekranı dondurur.

### SSR’da

Hiçbir effect sunucuda çalışmaz. HTML’de ölçülmemiş konum bulunur ve hydration’dan önce görünür. Tooltip gibi yalnızca etkileşimle açılan parçalarda bu sorun olmaz.

### Başka çözüm

Konum CSS ile hesaplanabiliyorsa ölçmeye gerek yok: `bottom: 100%` ya da CSS anchor positioning. Kenara çarpma gibi durumlar için Floating UI gibi bir kütüphane ölçüm işini üstlenir.

## Aklında kalsın

- `useLayoutEffect`: DOM hazır, ekran henüz boyanmadı.
- Ölç ve düzelt işi için kullanılır.
- Boyamayı bekletir, kısa tut.

## Tuzaklar

- Titreme gitsin diye bütün effect’leri `useLayoutEffect` yapmak.
- `setTimeout(…, 0)` ile çözmeye çalışmak. Boyamadan önce çalışacağı garanti değildir.

## Devamı sorulabilir

- İçerik sonradan büyürse ölçümü nasıl güncellersin? İpucu: `ResizeObserver`.
