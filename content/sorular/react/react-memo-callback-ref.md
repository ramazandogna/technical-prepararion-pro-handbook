---
id: react-memo-callback-ref
baslik: Her fonksiyonu useCallback ile sarmak performansı artırır mı?
soru_en: A teammate wraps every function in useCallback and every value in useMemo for performance. Is that right, and when do these hooks actually help?
konu: react
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 6
etiketler: ["react","usememo","usecallback","memo","performans"]
kaynaklar: ["ios:react-memo-callback-ref","sbe:fe-react-memo"]
ilgili: ["react-compiler-when-memo","react-hangi-bilesen-render-olur","fe-react-useref","react-context-performance"]
sahip: w1
---
## Soru

Ekip arkadaşın “performans için” **her** fonksiyonu `useCallback`, **her** değeri `useMemo` ile sarıyor. Doğru mu? Bu hook’lar ne zaman gerçekten işe yarar, `React.memo` ile ilişkileri ne ve React Compiler bu tabloyu nasıl değiştirir?

## İpuçları

1. Bir fonksiyonun referansı sabit kaldı. Bundan kim yararlanıyor?
2. `useCallback` sonucu, `memo` ile sarılmamış bir child’a giderse child yine render olur mu?
3. Memo yazmadan önce state’i aşağı taşıyabilir ya da ağır kısmı `children` olarak geçebilir misin?
4. İki geçerli neden ara: ölçülmüş pahalı hesap ve birinin karşılaştırdığı referans.

## Kısa cevap

Hayır. ==Memoization yalnızca biri referansı karşılaştırıyorsa ya da hesap gerçekten pahalıysa işe yarar.== Önce state’i doğru yere taşırım, sonra ölçerim; React Compiler açıksa bu işin çoğunu derleyici yapar.

## Cevap

### Üç aracın işi

| Araç | Ne saklar? | Ne zaman işe yarar? |
|---|---|---|
| `React.memo(Child)` | Child’ın son çıktısı | Prop’lar sığ karşılaştırmada aynıysa |
| `useCallback(fn, deps)` | Fonksiyon referansı | `memo` child’a ya da bir dependency listesine gidiyorsa |
| `useMemo(fn, deps)` | Hesap sonucu | Hesap pahalıysa ya da nesne referansı sabit kalmalıysa |

`useCallback(fn, deps)`, `useMemo(() => fn, deps)` ile aynı şeydir.

### Birlikte çalıştıkları örnek

```jsx
const Row = memo(function Row({ item, onSelect }) {
  return <li onClick={() => onSelect(item.id)}>{item.name}</li>
})

function List({ items }) {
  const [selected, setSelected] = useState(null)
  const onSelect = useCallback((id) => setSelected(id), [])
  const sorted = useMemo(() => [...items].sort(byDate), [items])

  return (
    <ul data-selected={selected}>
      {sorted.map((it) => <Row key={it.id} item={it} onSelect={onSelect} />)}
    </ul>
  )
}
```

Seçim değişince `List` render olur ama `Row` bileşenlerinin prop’ları aynı kalır ve React onları atlar. ==`Row` üzerinde `memo` olmasaydı `useCallback` hiçbir şey kazandırmazdı.==

### Neden her yere yazmıyoruz?

Her memo bellek tutar, her render’da dependency karşılaştırır ve kodu kalabalıklaştırır. Bir hesabın pahalı olup olmadığını `console.time` ile ölç. React belgesi toplam 1 ms ve üstünü kabaca memo’ya değer sayar.

### Önce yapıyı düzelt

- **State’i aşağı taşı.** Yalnızca input’u ilgilendiren metin, sayfanın tepesinde durmasın.
- **Ağır kısmı `children` olarak geç.** State tutan bileşen render olduğunda dışarıdan gelen `children` aynı element kalır ve yeniden render edilmez.
- **Uzun listeyi sanallaştır.** Yalnızca ekrandaki satırları çiz.

### React Compiler

React Compiler 1.0 Ekim 2025’te çıktı. Build sırasında bileşenleri ve değerleri otomatik memo’lar. Elle yazılan memo, kimliğin anlam taşıdığı yerlerde (örneğin effect dependency) ve derleyicinin atladığı bileşenlerde kalır.

## Aklında kalsın

- Referansı karşılaştıran biri yoksa `useCallback` boşa çalışır.
- `memo`, `useCallback` ve `useMemo` bir takım olarak anlam kazanır.
- Yapısal çözüm çoğu zaman memo’dan daha etkilidir.
- `useMemo` bir performans ipucudur, doğruluk garantisi değildir.

## Tuzaklar

- `memo` child’a satır içi nesne ya da ok fonksiyonu geçmek. Prop her render’da yeni olur, memo çalışmaz.
- “Prop değişti, o yüzden render oldu” demek. Asıl tetikleyici parent’ın render olmasıdır.

## Devamı sorulabilir

- Çok sık render olan bileşeni nasıl bulursun?
- `children` olarak geçirilen kısım neden yeniden render edilmez?
