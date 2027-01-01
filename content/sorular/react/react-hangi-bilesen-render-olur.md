---
id: react-hangi-bilesen-render-olur
baslik: Butona basınca hangi bileşenler yeniden render olur?
soru_en: Which components re-render when each button is clicked, and why?
konu: react
zorluk: orta
onem: sart
tur: cikti
dakika: 5
etiketler: ["react","render","memo","children"]
kaynaklar: ["repo:fullstack-interview-prep/04-react-app/README.md"]
ilgili: ["react-memo-callback-ref","react-context-performance","react-state-snapshot-batching"]
sahip: w1
---
## Soru

İlk render bitti. Sırasıyla iki butona basılıyor. Her tıklamada konsola ne yazılır? (StrictMode ve React Compiler kapalı.)

```jsx
function Plain() { console.log('Plain'); return null }
const Fixed = memo(function Fixed({ label }) { console.log('Fixed'); return label })
const Styled = memo(function Styled({ style }) { console.log('Styled'); return null })
function Inner() { console.log('Inner'); return null }

function Panel({ children }) {
  const [open, setOpen] = useState(false)
  console.log('Panel')
  return <div><button onClick={() => setOpen(!open)}>B</button>{children}</div>
}

function App() {
  const [n, setN] = useState(0)
  console.log('App')
  return (
    <>
      <button onClick={() => setN(n + 1)}>A</button>
      <Plain />
      <Fixed label="x" />
      <Styled style={{ color: 'red' }} />
      <Panel><Inner /></Panel>
    </>
  )
}
```

## İpuçları

1. Bir bileşeni üç şey render ettirir: kendi state’i, parent’ının render’ı, okuduğu context.
2. `memo` prop’ları sığ karşılaştırır. `{ color: 'red' }` iki render’da aynı nesne midir?
3. `<Inner />` elementini kim oluşturuyor: `Panel` mi, `App` mi?
4. `Panel` kendi state’iyle render olunca `children` prop’u değişti mi?

## Kısa cevap

**A:** `App`, `Plain`, `Styled`, `Panel`, `Inner`. **B:** yalnızca `Panel`. ==Parent render olunca child da render olur, `memo` ya da aynı element referansı bunu durdurur.==

## Cevap

### Buton A

`App` state’i değişti, `App` yeniden çalışır ve altındaki elementleri yeniden oluşturur.

| Bileşen | Render? | Neden? |
|---|---|---|
| `Plain` | Evet | Parent render oldu, memo yok |
| `Fixed` | Hayır | `label` hep `'x'` |
| `Styled` | Evet | `style` her render’da yeni nesne |
| `Panel` | Evet | Parent render oldu |
| `Inner` | Evet | Elementi `App` yeniden oluşturdu |

`Plain` hiç prop almıyor ama yine render oluyor. ==Render’ı tetikleyen prop değişimi değil, parent’ın render’ıdır.==

### Buton B

Yalnızca `Panel` state’i değişti. `Panel` çalışır ama `children` prop’u, `App`’in son render’ında oluşturduğu **aynı** elementtir. React aynı element referansını görünce o alt ağacı atlar. `Inner` yazılmaz.

### Bundan çıkan iki teknik

1. **Sık değişen state’i ayrı bileşene koy**, ağır içeriği `children` olarak geçir. Memo yazmadan kazanırsın.
2. **Memo’lu child’a sabit referans ver.** Sabit stil nesnesini bileşenin dışına taşı:

```jsx
const red = { color: 'red' }
<Styled style={red} />
```

### Render kötü müdür?

Hayır. Render fonksiyonu çalıştırmaktır, DOM değişmeyebilir. Yalnızca ölçülen bir yavaşlık varsa azaltmaya çalış.

React Compiler açık olsaydı A’da `Plain`, `Styled`, `Panel` ve `Inner` de atlanırdı, çünkü elementleri otomatik saklanırdı.

## Aklında kalsın

- Üç neden: state, parent, context.
- `memo`, satır içi nesneyle çalışmaz.
- `children` olarak gelen element, onu oluşturan bileşen render olmadıkça aynıdır.

## Tuzaklar

- “Prop’u değişmedi, render olmaz” demek.
- Render sayısını DOM güncellemesi sayısı sanmak.

## Devamı sorulabilir

- `Inner` bir context okusaydı B tıklamasında ne olurdu?
