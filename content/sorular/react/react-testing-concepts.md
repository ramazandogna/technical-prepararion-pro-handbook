---
id: react-testing-concepts
baslik: Veri çeken ve form gönderen bir bileşeni nasıl test edersin?
soru_en: How do you test a component that fetches data and handles a form submit? What do you mock, and where do E2E tests fit?
konu: react
zorluk: orta
onem: ek
tur: kod
dakika: 7
etiketler: ["react","testing-library","vitest","msw","playwright"]
kaynaklar: ["ios:react-testing-concepts"]
ilgili: ["react-server-action-form","react-custom-hook-search"]
sahip: w1
---
## Soru

`SubscribeForm` e-posta alıp `/api/subscribe` adresine gönderiyor. Bunu nasıl test edersin? Neyi sahte yaparsın, neyi yapmazsın, uçtan uca testler nerede durur?

## İpuçları

1. Bir state değişkeninin adını değiştirsen test kırılmalı mı? Test neyi gözlemeli?
2. Veriyi sahteleyecek en temiz yer hangisi: hook, modül ya da ağ?
3. Butonu ekran okuyucunun bulduğu gibi bul: rol ve ad.
4. Sonuç hemen gelmez. `getBy` yerine bekleyen sorguyu kullan.

## Kısa cevap

==Bileşeni kullanıcı gibi test ederim: rol ve adla bulur, tıklar, ekranda görüneni denetlerim.== Yalnızca sistemin kenarını, yani ağı MSW ile sahteler, hook ve child bileşenleri gerçek bırakırım. Giriş ve ödeme gibi birkaç kritik akışı Playwright ile uçtan uca denerim.

## Cevap

### Araçlar

- **Vitest** ya da Jest: testleri çalıştırır.
- **React Testing Library (RTL):** render ve sorgular.
- **user-event:** gerçekçi yazma ve tıklama.
- **MSW:** `fetch` isteğini ağ düzeyinde yakalar.
- **Playwright:** gerçek tarayıcıda uçtan uca test.

### Başarılı ve hatalı akış

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from './msw-server'

test('formu gönderir ve onay gösterir', async () => {
  server.use(http.post('/api/subscribe', () => HttpResponse.json({ ok: true })))
  const user = userEvent.setup()
  render(<SubscribeForm />)

  await user.type(screen.getByRole('textbox', { name: /e-posta/i }), 'ayse@example.com')
  await user.click(screen.getByRole('button', { name: /abone ol/i }))

  expect(await screen.findByText(/teşekkürler/i)).toBeInTheDocument()
})

test('sunucu hatasını gösterir', async () => {
  server.use(http.post('/api/subscribe', () => new HttpResponse(null, { status: 500 })))
  const user = userEvent.setup()
  render(<SubscribeForm />)

  await user.type(screen.getByRole('textbox', { name: /e-posta/i }), 'ayse@example.com')
  await user.click(screen.getByRole('button', { name: /abone ol/i }))

  expect(await screen.findByRole('alert')).toHaveTextContent(/tekrar dene/i)
})
```

### İlkeler

- **Sorgu sırası:** `getByRole`, sonra `getByLabelText`, en son test id. Butonu rolüyle bulamıyorsan ekran okuyucu da bulamaz.
- **İç ayrıntıyı test etme:** state, hook çağrısı, CSS sınıfı. Refactor testi kırmamalı.
- **`findBy`** bekler, **`getBy`** hemen arar, **`queryBy`** yokluğu denetler.
- **`act` uyarısı** çoğunlukla bir güncellemeyi beklemediğini gösterir.
- Saat ve rastgele değer gibi belirsiz şeyleri sahtele.

Yükleniyor, başarılı, boş, hata ve doğrulama hatası durumlarını kapsa.

### Dağılım

Çok sayıda bileşen testi, saf fonksiyonlar için birim testi, kritik akışlar için az sayıda uçtan uca test. Async Server Component’leri RTL ile değil, uçtan uca testle denemek daha güvenilirdir. Erişilebilirlik için axe ekle.

## Aklında kalsın

- Davranışı test et, uygulama ayrıntısını değil.
- Ağı MSW ile sahtele.
- Rol ve adla bul.
- Hata ve boş durum da test ister.

## Tuzaklar

- Her şeyin snapshot’ını almak. Kimse farkı okumadan onaylar.
- `useSubscribe` hook’unu sahteleyip asıl mantığı test dışında bırakmak.

## Devamı sorulabilir

- Debounce’lu bir aramayı gerçek 300 ms beklemeden nasıl test edersin?
