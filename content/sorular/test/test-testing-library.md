---
id: test-testing-library
baslik: Testing Library neden önce getByRole dedirtir?
soru_en: How do you test UI components? What is the Testing Library philosophy, and how does it change which queries and assertions you use?
konu: test
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["testing-library","react","vue","accessibility"]
kaynaklar: ["ios:test-testing-library","sbe:fe-test-rtl"]
ilgili: ["test-msw-network-mocking","fe-semantic-html-a11y","test-async-timers","react-testing-concepts"]
sahip: w3
---
## Soru

Bir arayüz bileşenini nasıl test edersin? Testing Library’nin yaklaşımını anlat. `getByRole` neden `getByTestId`’den önce gelir? `getBy`, `queryBy` ve `findBy` ne zaman kullanılır? `userEvent` ile `fireEvent` farkı nedir?

## İpuçları

1. Kullanıcı state’i ya da class adını görmez. Neyi görür, neye basar?
2. “Kaydet adlı buton” bulunamıyorsa ekran okuyucu kullanan biri bulabilir mi?
3. Üç sorgu, element yokken farklı davranır. Yokluğu hangisiyle, geç gelen içeriği hangisiyle denetlersin?

## Kısa cevap

Bileşeni kullanıcı gibi test ederim: rol ve adla bulur, gerçekçi olayla etkileşir, ekrandakini denetlerim. ==`getByRole` ile bulamıyorsam bileşen büyük ihtimalle erişilebilir de değildir.== `getBy` şimdi var, `queryBy` yok mu, `findBy` birazdan gelecek demektir.

## Cevap

### Sorgu önceliği

1. `getByRole('button', { name: 'Kaydet' })`
2. `getByLabelText` (form alanları)
3. `getByPlaceholderText`, `getByText`
4. `getByTestId`: son çare

Rol sorgusu erişilebilirlik ağacına bakar. Test hem davranışı hem erişilebilir adı birlikte denetlemiş olur.

### Sorgu türleri

| | Yoksa | Ne zaman? |
|---|---|---|
| `getBy` | Hemen hata | Şimdi olması gereken |
| `queryBy` | `null` | **Olmadığını** göstermek |
| `findBy` | Bekler, sonra hata | Async gelen |

### React örneği

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

it('geçersiz e-postada hata gösterir', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn()
  render(<LoginForm onSubmit={onSubmit} />)

  await user.type(screen.getByRole('textbox', { name: 'E-posta' }), 'abc')
  await user.click(screen.getByRole('button', { name: 'Giriş yap' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Geçerli bir e-posta gir')
  expect(onSubmit).not.toHaveBeenCalled()
  expect(screen.queryByText('Hoş geldin')).not.toBeInTheDocument()
})
```

Parola alanının `textbox` rolü yoktur, onu `getByLabelText('Parola')` ile bul.

### Vue örneği

```ts
import { render, screen } from '@testing-library/vue'

it('yazınca kaydedildi bilgisini gösterir', async () => {
  const user = userEvent.setup()
  render(NoteEditor, { props: { questionId: 'js-closures' } })

  await user.type(screen.getByRole('textbox', { name: 'Not' }), 'Closure değişkeni yakalar')

  expect(await screen.findByText('Kaydedildi')).toBeInTheDocument()
})
```

Yalnızca `render` satırı değişti. Test framework’ü değil davranışı anlatıyor.

### userEvent ve fireEvent

`userEvent` gerçek dizi üretir: focus, keydown, input, keyup. Disabled butona tıklamaz. `fireEvent` tek bir DOM event’i gönderir, kullanıcının yapamayacağını da yapar. Varsayılanın `userEvent` olsun.

### Alışkanlıklar

- Ağı sınırda taklit et (MSW), child bileşeni mock’lama.
- İç state, class adı ya da render sayısını denetleme.
- Otomatik axe kontrolü ekle. ==axe eksik label’ı bulur, yanlış yazılmış label’ı bulamaz.==
- `toBeInTheDocument` gibi matcher’lar `@testing-library/jest-dom`’dan gelir, Vitest’te de çalışır.

## Aklında kalsın

- Rol ve ad, sonra label, sonra metin, en son test id.
- `getBy` var, `queryBy` yok, `findBy` gelecek.
- `userEvent` gerçek kullanıcıya yakındır.
- Görüneni denetle, içini değil.

## Tuzaklar

- Async içerik için `getBy` ve sabit bekleme kullanmak.
- Her elemente `data-testid` eklemek.
- jsdom’un layout hesaplamadığını unutmak. Boyut, kaydırma ve gerçek görünürlük için tarayıcıda çalışan test gerekir.

## Devamı sorulabilir

- Modal’ın focus davranışını nasıl test edersin?
- Otomatik erişilebilirlik kontrolü neleri kaçırır?
