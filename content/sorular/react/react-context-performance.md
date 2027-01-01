---
id: react-context-performance
baslik: Sepete ürün eklenince neden bütün uygulama yeniden render oluyor?
soru_en: You put user, theme, cart and setCart into one AppContext. Adding an item re-renders the whole app. Why, and how would you structure it?
konu: react
zorluk: orta
onem: iyi
tur: kavram
dakika: 5
etiketler: ["react","context","performans","zustand"]
kaynaklar: ["ios:react-context-performance","sbe:fe-react-context"]
ilgili: ["fe-react-prop-drilling","fe-vue-state-management","react-memo-callback-ref","vue-provide-inject"]
sahip: w1
---
## Soru

`{ user, theme, cart, setCart }` tek bir `AppContext` içinde. Sepete ürün ekleyince tema butonu dahil her tüketici yeniden render oluyor. Neden? Nasıl yapılandırırsın?

```jsx
function AppProvider({ children }) {
  const [user] = useState(null)
  const [theme] = useState('light')
  const [cart, setCart] = useState([])
  return (
    <AppContext value={{ user, theme, cart, setCart }}>{children}</AppContext>
  )
}
```

## İpuçları

1. React context değerinin “değiştiğini” nasıl anlar? Hangi karşılaştırmayı yapar?
2. `value={{ ... }}` her render’da yeni bir nesnedir.
3. Nesneyi sabitlesen bile `cart` değişince `theme` okuyan ne olur? Bir parçaya abone olunabilir mi?
4. Sırayla dene: `useMemo`, context’i bölmek, selector’lı store.

## Kısa cevap

Context değeri `Object.is` ile karşılaştırılır ve değişince onu okuyan **her** bileşen render olur. ==Context’in bir parçasına abone olamazsın.== Bu yüzden context’i değişme sıklığına göre bölerim, sık değişen ortak state için Zustand gibi selector’lı bir store kullanırım.

## Cevap

### Context nedir, ne değildir?

Context, veriyi ara bileşenlerden geçirmeden alt ağaca taşır. Bir state yöneticisi değildir. State hâlâ provider’ın `useState` ya da `useReducer` çağrısında yaşar.

İyi kullanım: tema, dil, oturumdaki kullanıcı, feature flag, API client örneği. Ortak noktaları seyrek değişmeleri.

### 1. adım: değeri sabitle

```jsx
const value = useMemo(() => ({ cart, setCart }), [cart])
return <CartContext value={value}>{children}</CartContext>
```

Provider başka bir nedenle render olduğunda tüketiciler etkilenmez. React 19’da `<CartContext>` doğrudan provider’dır, `.Provider` yazman gerekmez.

### 2. adım: böl

`UserContext`, `ThemeContext`, `CartContext`. ==Birlikte değişmeyen veriyi aynı context’e koyma.== Yazan ve okuyanı da ayırabilirsin:

```jsx
<CartActions value={setCart}>
  <CartState value={cart}>{children}</CartState>
</CartActions>
```

`setCart` referansı hiç değişmez. Yalnızca “Sepete ekle” butonu olan bileşen `CartActions` okur ve sepet değişince render olmaz.

### 3. adım: selector’lı store

```jsx
const count = useCartStore((s) => s.items.length)
```

Bileşen yalnızca seçtiği sonuç değişince render olur. Zustand ve Redux bunu `useSyncExternalStore` üzerine kurar.

### Güvenli tüketim kalıbı

```tsx
const AuthContext = createContext<AuthState | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı')
  return ctx
}
```

Provider unutulunca sessiz bir `null` yerine anlaşılır bir hata alırsın.

### State’i türüne göre ayır

- Sunucu verisi: TanStack Query
- Filtre ve sayfa numarası: URL
- Form: form kütüphanesi ya da yerel state
- Açık/kapalı menü: bileşenin kendi state’i
- Kalan az miktarda ortak istemci verisi: context ya da store

## Aklında kalsın

- Değer değişirse bütün tüketiciler render olur.
- Satır içi nesne, gizli render nedenidir.
- Context’i değişme sıklığına göre böl.
- Context taşır, yönetmez.

## Tuzaklar

- `React.memo` ile context render’ını durdurmaya çalışmak. Memo yalnızca prop’lara bakar.
- Her tuşta değişen metni ya da fare konumunu geniş bir context’e koymak.

## Devamı sorulabilir

- Vue’da `provide`/`inject` bu sorunu neden daha az yaşar? İpucu: ref’i okuyan bileşen izlenir.
