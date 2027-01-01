---
id: react-19-yenilikleri
baslik: React 19 ile kod yazma biçimin nasıl değişti?
soru_en: What changed in React 19 through 19.3, and how does it affect the code you write?
konu: react
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["react","react-19","actions","useeffectevent","activity"]
kaynaklar: ["repo:fullstack-interview-prep/04-react-app/src/pages/React19Page.jsx"]
ilgili: ["react-server-action-form","react-use-promise-onbellek","react-compiler-when-memo"]
sahip: w1
---
## Soru

React 19 ve sonraki ara sürümlerde neler geldi? En az üçünü, **hangi eski kodun yerini aldığını** göstererek anlat.

## İpuçları

1. Form gönderiminde elle tuttuğun `isSubmitting` ve `error` state’lerini düşün.
2. `forwardRef` ve `react-helmet` artık neden daha az gerekiyor?
3. Ara sürümler de özellik getirdi: 19.2 ve 19.3.
4. React Compiler, React 19’un içinde mi gelir?

## Kısa cevap

En büyük değişiklik **Actions**: async işin beklemesini, hatasını ve iyimser halini React yönetir. ==Yanında `use`, prop olarak `ref` ve bileşenden yazılan `<title>` geldi.== 19.2 `useEffectEvent` ve `<Activity>`, 19.3 ise `<ViewTransition>` ve `browser()` ekledi.

## Cevap

### 19.0: Actions

Önce:

```jsx
const [pending, setPending] = useState(false)
const [error, setError] = useState(null)
async function onSubmit(e) {
  e.preventDefault()
  setPending(true)
  const message = await save(new FormData(e.currentTarget))
  setError(message)
  setPending(false)
}
```

Sonra:

```jsx
const [error, formAction, pending] = useActionState(
  async (_prev, formData) => save(formData),
  null,
)
return <form action={formAction}><input name="title" /><button disabled={pending}>Kaydet</button></form>
```

Yardımcıları: `useOptimistic` (geçici sonuç) ve `useFormStatus` (formun içindeki ortak buton).

### 19.0: diğerleri

- **`use`**: render sırasında promise ya da context okur, koşulda çağrılabilir.
- **`ref` prop oldu**: `function Input({ ref, ...props })`. `forwardRef` gerekmez.
- **Ref callback cleanup’ı**: callback bir temizlik fonksiyonu döndürebilir.
- **Metadata**: `<title>` ve `<meta>` herhangi bir bileşende yazılır, React onları `<head>` içine taşır.
- **Context kısaltması**: `<ThemeContext value={...}>`.
- **Kaldırılanlar**: `ReactDOM.render`, string ref’ler, function component’te `propTypes` ve `defaultProps`. Varsayılan için parametre değeri kullan.

### 19.2

```jsx
function ChatRoom({ roomId, muted }) {
  const onMessage = useEffectEvent((msg) => {
    if (!muted) playSound(msg)
  })
  useEffect(() => {
    const c = connect(roomId, onMessage)
    return () => c.close()
  }, [roomId])
}
```

==`useEffectEvent` en güncel `muted` değerini okur ama değişince bağlantıyı yeniden kurmaz.== Effect dışından çağrılmaz, dependency listesine yazılmaz.

`<Activity mode="hidden">` alt ağacı gizler, state’ini korur, effect’lerini temizler. Sekmeler için uygundur.

### 19.3 (Eylül 2026)

- `<ViewTransition>`: transition güncellemelerini tarayıcının View Transition API’siyle canlandırır.
- `use(browser())`: bir alt ağacı “yalnızca tarayıcıda” diye işaretler, sunucu Suspense fallback’i gönderir.
- Fragment’a `ref` verilebilir.

### React Compiler ayrı

Derleyici React 19’un içinde gelmez, ayrı kurulan bir build aracıdır. 17 ve 18 ile de çalışır.

## Aklında kalsın

- Actions elle tutulan bekleme ve hata state’ini azaltır.
- `ref` artık sıradan bir prop.
- `useEffectEvent` okuduğunu dependency yapmaz.
- React Compiler ayrı bir araçtır.

## Tuzaklar

- `useFormStatus`’u formu render eden bileşenin kendisinde çağırmak. Üstteki formu okur, kendi döndürdüğünü değil.
- `useEffectEvent`’i eksik dependency uyarısını susturmak için kullanmak.

## Devamı sorulabilir

- 18’den 19’a geçerken önce neyi kontrol edersin? İpucu: 18.3 kullanımdan kalkan API’ler için uyarı verir.
