---
id: fe-integ-rest-contract
baslik: Hangi HTTP status kodunda arayüz ne yapmalı, hangi isteği tekrar denersin?
soru_en: Look at a REST API from the frontend side: how should the UI react to each status code, and which requests are safe to retry?
konu: frontend
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["http","rest","status-codes","idempotency"]
kaynaklar: ["sbe:fe-integ-rest-contract"]
ilgili: ["be-api-rest","be-api-status-codes","be-api-idempotency","fe-integ-auth"]
sahip: w3
---
## Soru

Sipariş formu gönderildi. Sırasıyla 422, 401, 403, 409, 429 ve 503 dönerse ekranda ne olur? İstek zaman aşımına uğrarsa aynı POST’u tekrar göndermek güvenli mi?

## İpuçları

1. Kodları ikiye ayır: kullanıcının düzeltebileceği ve beklenince geçecek olanlar.
2. Aynı isteği iki kez göndermek sonucu değiştirmiyorsa buna ne denir? Hangi metotlar böyle?
3. Zaman aşımında siparişin oluşup oluşmadığını biliyor musun? Sunucu ikinci isteği nasıl tanır?

## Kısa cevap

4xx’te kullanıcıya ne yapacağını söylerim, 429 ve 503’te bekleyip denerim. ==Tekrar denemek yalnızca idempotent istekte güvenlidir.== Sipariş gibi bir POST’u tekrar denemek için `Idempotency-Key` gönderir, sunucunun aynı anahtarı bir kez işlemesini isterim.

## Cevap

### Status kodu ve ekran

| Kod | Anlamı | Arayüz |
|---|---|---|
| 200, 201, 204 | Başarılı | Listeyi güncelle. 204’te gövde okuma |
| 400, 422 | Girdi hatalı | Mesajı alanın yanına yaz, odağı ilk hataya taşı |
| 401 | Oturum yok | Bir kez yenile, olmazsa girişe gönder, formu kaybetme |
| 403 | Yetki yok | “Yetkin yok” de. Girişe **gönderme**, döngü olur |
| 404 | Yok | Boş durum sayfası, listeye dön |
| 409 | Çakışma | “Kayıt sen açtıktan sonra değişti”, yenisini göster |
| 429 | Çok istek | `Retry-After` kadar bekle |
| 500 | Sunucu hatası | Mesaj ve “tekrar dene” |
| 502, 503, 504 | Geçici | Artan beklemeyle birkaç deneme |

### Metotlar

| | Güvenli | Idempotent |
|---|---|---|
| GET | Evet | Evet |
| PUT, DELETE | Hayır | Evet |
| PATCH | Hayır | Garanti değil |
| POST | Hayır | Hayır |

Güvenli, veri değiştirmeyen demektir. Idempotent, bir kez ya da beş kez göndermenin sunucuda aynı sonucu bırakmasıdır. DELETE ikinci kez 404 dönebilir, sonuç yine aynıdır: kayıt yoktur.

### Zaman aşımından sonra POST

==Zaman aşımı “olmadı” demek değildir, “bilmiyorum” demektir.==

```ts
function CheckoutButton({ cart }: { cart: Cart }) {
  const keyRef = useRef<string | null>(null)

  const order = useMutation({
    mutationFn: () => {
      keyRef.current ??= crypto.randomUUID() // denemeler aynı anahtarı kullanır
      return http<Order>('/orders', {
        method: 'POST',
        json: cart,
        headers: { 'Idempotency-Key': keyRef.current },
      })
    },
    retry: (count, e) => count < 2 && (!(e instanceof ApiError) || e.status >= 502),
    onSuccess: () => { keyRef.current = null },
  })

  return <button disabled={order.isPending} onClick={() => order.mutate()}>Siparişi ver</button>
}
```

Sepet değişirse yeni anahtar üret, çünkü artık başka bir istektir. Butonu kilitlemek çift tıklamayı azaltır, korumayı sunucudaki anahtar sağlar.

### Sözleşmede iste

- Tek hata biçimi: Problem Details (RFC 9457) ve alan hataları.
- Mesaj değil sabit hata kodu: `EMAIL_TAKEN`.
- Liste cevabında tutarlı sayfalama.
- Kayıtta `version` ya da `ETag`. 409 ve 412 ancak bununla mümkün.

## Aklında kalsın

- 401 kim olduğun, 403 yetkin.
- 4xx düzelt, 5xx bekle.
- Retry = idempotent istek ya da anahtar.
- Zaman aşımı sonucu belirsizdir.

## Tuzaklar

- Her hataya “Bir şeyler ters gitti” yazmak.
- 200 içinde `{ "success": false }` döndüren API’yi fark etmeden başarılı saymak.

## Devamı sorulabilir

- Sunucu bu anahtarı nerede, ne kadar saklar?
- Optimistic update yaptın, 409 geldi. Ekran ne olur?
