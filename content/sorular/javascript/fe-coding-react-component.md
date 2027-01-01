---
id: fe-coding-react-component
baslik: Debounce’lu ve erişilebilir bir autocomplete bileşenini nasıl yazarsın?
soru_en: Live coding: build a debounced, cancellable and accessible autocomplete component in React.
konu: javascript
zorluk: zor
onem: iyi
tur: kod
dakika: 30
etiketler: ["react","autocomplete","accessibility","abortcontroller","debounce"]
kaynaklar: ["sbe:fe-coding-react-component"]
ilgili: ["cs-warm-debounce","js-debounce-throttle-race","react-custom-hook-search"]
sahip: w2
---
## Soru

React ile bir arama önerisi bileşeni yaz:

- Yazma 300 ms debounce edilsin, en az iki karakter gereksin.
- Yeni sorgu eski isteği iptal etsin.
- Yükleniyor, hata ve sonuç yok durumları görünsün.
- Ok tuşları, Enter ve Escape çalışsın, ekran okuyucu doğru bilgi alsın.

## İpuçları

1. Kod yazmadan önce durumları say: boşta, yükleniyor, hata, sonuç var, sonuç yok. Hangi state’ler gerekir?
2. Debounce edilmiş değeri ayrı bir hook’a çıkar. Effect yalnızca bu değere bağlı olsun.
3. Effect’in temizlik fonksiyonu eski isteği iptal etmenin doğal yeridir.
4. Odak hep input’ta kalır. Seçili satırı ekran okuyucuya `aria-activedescendant` bildirir.

## Kısa cevap

Debounce edilmiş sorguya bağlı bir effect yazarım, temizliğinde isteği `AbortController` ile iptal ederim. İstek durumunu tek bir union state’te tutarım. ==Klavye için odağı input’ta bırakıp seçili satırı `aria-activedescendant` ile bildiririm.==

## Cevap

### 1. Debounce edilmiş değer

```tsx
function useDebouncedValue<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return debounced
}
```

### 2. Bileşen

```tsx
type Item = { id: string; name: string }
type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; items: Item[] }

export function Autocomplete({ onSelect }: { onSelect: (item: Item) => void }) {
  const [query, setQuery] = useState('')
  const [state, setState] = useState<State>({ status: 'idle' })
  const [active, setActive] = useState(-1)
  const [open, setOpen] = useState(false)
  const q = useDebouncedValue(query.trim(), 300)
  const listId = useId()

  useEffect(() => {
    if (q.length < 2) {
      setState({ status: 'idle' })
      return
    }
    const controller = new AbortController()
    setState({ status: 'loading' })
    setActive(-1)

    fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((items: Item[]) => setState({ status: 'success', items }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error' })
      })

    return () => controller.abort()
  }, [q])

  const items = state.status === 'success' ? state.items : []
  const showList = open && items.length > 0

  function choose(item: Item) {
    onSelect(item)
    setQuery('')
    setOpen(false)
    setActive(-1)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') setOpen(false)
    if (!showList) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (i + 1) % items.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i <= 0 ? items.length - 1 : i - 1))
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      choose(items[active])
    }
  }

  return (
    <div>
      <input
        role="combobox"
        aria-label="Ürün ara"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      />

      <p role="status">
        {state.status === 'loading' && 'Yükleniyor'}
        {state.status === 'error' && 'Arama başarısız, tekrar dene'}
        {state.status === 'success' && items.length === 0 && 'Sonuç yok'}
      </p>

      <ul id={listId} role="listbox" aria-label="Öneriler" hidden={!showList}>
        {items.map((item, i) => (
          <li
            key={item.id}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseDown={(e) => {
              e.preventDefault() // input odağını kaybetmesin
              choose(item)
            }}
          >
            {item.name}
          </li>
        ))}
      </ul>
    </div>
  )
}
```

### Kararların nedeni

- **İptal:** sorgu değişince ya da bileşen kapanınca temizlik çalışır. ==Geç gelen eski yanıt yeni sonucun üstüne yazamaz.==
- **Union state:** `loading` ve `error` aynı anda dolu olamaz.
- **`onMouseDown`:** `click` olayı `blur`’dan sonra gelir. Liste kapanmış olurdu.
- **`role="status"`:** ekran okuyucu durum değişimini odağı taşımadan okur. Element sayfada hep durur, yalnızca metni değişir.

### Üretimde

Cache, tekrar deneme ve iptal için TanStack Query kullanılabilir: `queryKey: ['search', q]` ve query fonksiyonuna gelen `signal`. Karmaşık combobox davranışı için erişilebilirliği sınanmış hazır bir kütüphane seçmek de meşru bir cevaptır.

## Aklında kalsın

- Önce durumları say, sonra kod yaz.
- Debounce ayrı hook, iptal effect temizliğinde.
- Odak input’ta, seçim `aria-activedescendant` ile.
- Yükleniyor, hata ve boş sonuç görünür olsun.

## Tuzaklar

- Debounce’lu fonksiyonu her render’da yeniden oluşturmak.
- Yalnızca fareyle çalışan bir liste yapmak.
- Sorgu kısaldığında eski sonuçları ekranda bırakmak.

## Devamı sorulabilir

- Eşleşen harfleri güvenli biçimde nasıl vurgularsın?
- Bu bileşeni hangi testlerle doğrularsın?
