---
id: react-rules-of-hooks
baslik: Hook kuralları neden var ve bu dört örnekten hangileri kuralı bozar?
soru_en: Which of these break the rules of hooks, and why do the rules exist?
konu: react
zorluk: kolay
onem: sart
tur: kavram
dakika: 4
etiketler: ["react","hooks","eslint"]
kaynaklar: ["ios:react-rules-of-hooks","sbe:fe-react-hooks-rules"]
ilgili: ["react-state-snapshot-batching","fe-react-useeffect","react-use-promise-onbellek"]
sahip: w1
---
## Soru

Hook nedir, kuralları neden var? Aşağıdakilerden hangileri kuralı bozar?

- **a)** `useState` çağrısından **önce** `if (!user) return null` yazmak
- **b)** `props.items` üzerinde dönen bir `for` içinde `useEffect` çağırmak
- **c)** Bileşenin en üst seviyesinde `useCart()` adlı custom hook’u çağırmak
- **d)** Bir `if` bloğu içinde `use(promise)` çağırmak

## İpuçları

1. `useState` çağrısına isim vermiyorsun. React birinci state’i ikinciden nasıl ayırıyor?
2. React hook’ları çağrı sırasıyla eşler. Hangi seçenekler iki render arasında sırayı ya da sayıyı değiştirebilir?
3. Erken `return` ve döngü çağrı sayısını değiştirir. Custom hook’un en üstte çağrılması değiştirmez.
4. React 19’daki `use` bir hook değildir ve sıra kuralına bağlı değildir.

## Kısa cevap

**a** ve **b** kuralı bozar. ==React hook’ları isimle değil, çağrı sırasıyla eşler.== Sıra değişirse state yanlış hook’a bağlanır, bu yüzden hook’lar yalnızca bileşenin ya da custom hook’un en üst seviyesinde çağrılır.

## Cevap

### Hook nedir?

Hook, function component’in state, effect, context ve ref gibi React özelliklerini kullanmasını sağlayan fonksiyondur. Adı `use` ile başlar.

### İki kural

1. Yalnızca **en üst seviyede** çağır. Koşul, döngü, iç fonksiyon ya da erken `return` sonrası olmaz.
2. Yalnızca **component ya da custom hook** içinden çağır.

### Sıra neden önemli?

```text
1. render              2. render (user yok, erken return)
yuva 0  useState       yuva 0  useState
yuva 1  useState       (çağrılmadı)
yuva 2  useEffect      (çağrılmadı)
```

React her bileşen için hook’ları sıralı bir liste olarak saklar. Sayı değişirse “Rendered fewer hooks than expected” gibi bir hata alırsın.

### Doğru yazım

Koşulu hook’un dışına değil, içine ya da sonrasına koy:

```jsx
function Profile({ user }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!user) return
    document.title = user.name
  }, [user])

  if (!user) return null
  return <button onClick={() => setOpen(!open)}>{user.name}</button>
}
```

Liste için döngüde hook çağırmak yerine her satırı ayrı bir bileşen yap. Her bileşen kendi hook listesine sahiptir.

### `use` neden istisna?

`use`, promise ya da context okur. Koşul ve döngü içinde çağrılabilir, ama yine bir component veya hook içinde olmalı ve `try/catch` içine yazılamaz.

### Kuralı kim denetler?

`eslint-plugin-react-hooks`. `rules-of-hooks` çağrı yerini, `exhaustive-deps` eksik dependency’yi yakalar.

## Aklında kalsın

- Hook’lar çağrı sırasıyla eşlenir.
- Koşul hook’un dışında değil içinde durur.
- Döngüde hook gerekiyorsa satırı bileşene çevir.
- `use` koşullu çağrılabilir, çünkü hook değildir.

## Tuzaklar

- Diziyi yerinde değiştirmek: `arr.push(x); setArr(arr)`. Referans aynı kaldığı için React render’ı atlar.
- `useState(hesapla())` yazmak. `hesapla` her render’da çalışır, doğrusu `useState(() => hesapla())`.
- Prop’u state’e kopyalayıp güncel kalmasını beklemek.

## Devamı sorulabilir

- Hook’ları sırayla eşleyen küçük bir `useState` nasıl yazılır?
- Dependency listesine satır içi nesne koyarsan ne olur?
