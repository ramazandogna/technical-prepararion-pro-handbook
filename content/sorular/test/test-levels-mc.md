---
id: test-levels-mc
baslik: “E-posta zaten kayıtlı” mesajını hangi seviyede test edersin?
soru_en: A user who signs up with an existing email must see "Email already in use". Which tests give the best confidence for their cost?
konu: test
zorluk: kolay
onem: sart
tur: karsilastirma
dakika: 4
etiketler: ["integration-tests","e2e","vue","nestjs","postgresql"]
kaynaklar: ["ios:test-levels-mc"]
ilgili: ["test-pyramid-vs-trophy","test-msw-network-mocking","test-nestjs-testcontainers"]
sahip: w3
---
## Soru

Kayıtlı bir e-postayla kayıt olan kullanıcı “Bu e-posta zaten kullanılıyor” mesajını görmeli. Kontrol, PostgreSQL’e bakan bir NestJS endpoint’inde; form bir Vue bileşeni. Maliyetine göre en iyi güveni hangileri verir?

- **A.** Formu render edip HTTP katmanını 409 dönecek biçimde taklit eden, görünen mesajı denetleyen bileşen testi.
- **B.** Endpoint’i aynı e-postayla iki kez çağırıp ikincisinde 409 bekleyen, test veritabanı kullanan API testi.
- **C.** Vue bileşeninin içindeki `errorMessage` ref’ine bakan unit test.
- **D.** Formun her hata durumunu tarayıcı, backend ve veritabanıyla denetleyen E2E testleri.

## İpuçları

1. Davranışı ikiye böl: backend reddeder, arayüz bu reddi mesaja çevirir.
2. Backend tarafında sahte bir repository hangi hatayı asla gösteremez?
3. Arayüz tarafında hangi test kullanıcının **gördüğüne** bakıyor?

## Kısa cevap

A ve B. ==Davranışı API sözleşmesinden ikiye böler, her yarısını gerçekçi olan en ucuz seviyede test ederim.== B veritabanının gerçekten reddettiğini, A 409’un görünen bir mesaja dönüştüğünü kanıtlar.

## Cevap

### Sözleşme nerede?

```text
Form --POST /signup--> API --INSERT--> PostgreSQL
     <-- 409 EMAIL_TAKEN --  <-- unique ihlali
   A testi buradan sol     B testi buradan sağ
```

### B: kural gerçek mi?

```ts
it('aynı e-posta ikinci kez 409 döner', async () => {
  const body = { email: 'ayse@example.com', password: 'uzun bir parola cümlesi' }
  await request(app.getHttpServer()).post('/signup').send(body).expect(201)

  const res = await request(app.getHttpServer()).post('/signup').send(body).expect(409)
  expect(res.body.code).toBe('EMAIL_TAKEN')
})
```

Mock repository unique constraint’in var olduğunu kanıtlayamaz. Migration’da constraint unutulduysa bunu yalnızca gerçek veritabanı gösterir.

### A: kullanıcı görüyor mu?

```ts
it('409 gelince mesajı gösterir', async () => {
  server.use(http.post('*/signup', () => HttpResponse.json({ code: 'EMAIL_TAKEN' }, { status: 409 })))
  const user = userEvent.setup()
  render(SignupForm)

  await user.type(screen.getByLabelText('E-posta'), 'ayse@example.com')
  await user.type(screen.getByLabelText('Parola'), 'uzun bir parola cümlesi')
  await user.click(screen.getByRole('button', { name: 'Kayıt ol' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Bu e-posta zaten kullanılıyor')
})
```

### Neden C ve D değil?

- **C:** Ref dolu olabilir ama template onu göstermiyor olabilir. Adı değişince de test boşuna kırılır.
- **D:** Kayıt akışı için **tek** bir E2E makul. Her hata durumunu E2E’ye taşımak yavaş ve kırılgan bir suite üretir.

### Açık kalan nokta

A’daki 409 gövdesi gerçek API’den koparsa iki test de geçer, ürün bozulur. ==Mock’un biçimini OpenAPI’den üretilen tiplere bağla.==

## Aklında kalsın

- Davranışı sözleşmeden böl.
- Constraint’i gerçek veritabanı kanıtlar.
- Arayüz testi görünen sonuca bakar.
- E2E kritik akışın ana yoluna ayrılır.

## Tuzaklar

- Test edilen şey constraint iken veritabanını mock’lamak.
- Bileşenin iç state’ini denetlemek.

## Devamı sorulabilir

- Frontend’deki mock ile gerçek API’yi nasıl eşit tutarsın?
- Aynı anda gelen iki kayıt isteğini nasıl test edersin?
