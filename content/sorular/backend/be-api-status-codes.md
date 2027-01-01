---
id: be-api-status-codes
baslik: En çok kullanılan HTTP durum kodları hangileri? 401 ile 403, 502 ile 504 farkı ne?
soru_en: Which HTTP status codes do you use most, and how do 401 vs 403 and 502 vs 503 vs 504 differ?
konu: backend
zorluk: kolay
onem: sart
tur: kavram
dakika: 4
etiketler: ["http","status-code","rest","nginx"]
kaynaklar: ["sbe:be-api-status-codes"]
ilgili: ["be-api-rest","be-http-methods-idempotency","be-api-retry-timeout"]
sahip: w5
---
## Soru

Bir API’de en çok hangi durum kodlarını, hangi durumda dönersin? Özellikle şu çiftleri ayır: 401 ve 403, 400 ve 422, 502, 503 ve 504.

## İpuçları

1. İlk rakam kimin sorumlu olduğunu söyler: 4 istemci, 5 sunucu.
2. 401’de istemci yeniden giriş yaparak düzeltebilir. 403’te düzeltebilir mi?
3. 502, 503 ve 504’ü çoğu zaman uygulaman değil, önündeki proxy üretir.
4. Proxy geçersiz yanıt mı aldı, servis hazır değil mi, yoksa yanıt hiç mi gelmedi?

## Kısa cevap

2xx başarı, 3xx yönlendirme ya da önbellek, 4xx istemci hatası, 5xx sunucu hatasıdır. 401 kimliğin olmadığını, 403 kimliğin belli ama yetkinin olmadığını söyler. 502 arkadaki servisten geçersiz yanıt, 503 servis şu an hazır değil, 504 arkadaki servis zamanında cevap vermedi demektir.

## Cevap

### Tablo

| Kod | Ne zaman |
|---|---|
| 200 OK | Okuma ya da güncelleme başarılı |
| 201 Created | Kaynak oluştu, adresi `Location` header’ında |
| 202 Accepted | İş alındı, arka planda yapılacak |
| 204 No Content | Başarılı, gövde yok |
| 301, 308 | Kalıcı taşındı. 308 metodu korur |
| 302, 307 | Geçici yönlendirme. 307 metodu korur |
| 304 Not Modified | İstemcideki kopya güncel |
| 400 Bad Request | İstek bozuk: geçersiz JSON, eksik parametre |
| 401 Unauthorized | Kimlik yok ya da geçersiz |
| 403 Forbidden | Kimlik belli, izin yok |
| 404 Not Found | Kaynak yok |
| 409 Conflict | Mevcut durumla çakışma: aynı e-posta, eski sürüm |
| 412 Precondition Failed | `If-Match` tutmadı |
| 422 Unprocessable Content | Biçim doğru, anlamı geçersiz: bitiş tarihi başlangıçtan önce |
| 429 Too Many Requests | Hız sınırı aşıldı, `Retry-After` ekle |
| 500 Internal Server Error | Beklenmeyen hata |

### Karışan çiftler

**401 ve 403.** 401’de istemci token yenileyip tekrar dener. 403’te tekrar denemek sonucu değiştirmez. Kaynağın varlığını bile gizlemek istiyorsan 403 yerine 404 dönebilirsin.

**400 ve 422.** Ekipler farklı kullanır. Birini seç ve bütün API’de aynı kal. Doğrulama hatasında hangi alanın neden hatalı olduğunu gövdede ver.

### Proxy’nin ürettiği hatalar

```text
istemci -> Nginx -> uygulama

502  uygulama kapalı ya da yanıtı bozuk: port dinlenmiyor, süreç çöktü
503  hizmet hazır değil: bakımda, sağlıklı sunucu kalmadı, aşırı yük
504  uygulama zaman aşımından önce cevap vermedi
```

==502’de önce uygulama ayakta mı diye bak, 504’te önce neyin yavaş olduğuna bak.== 504’te proxy süresini uzatmak çoğu zaman yavaş sorguyu gizler.

### Koda göre tekrar deneme

İstemci 408, 429, 502, 503 ve 504’te bekleyip yeniden deneyebilir, istek idempotent ise. 400, 401, 403, 404 ve 422’yi aynı şekilde yeniden göndermek işe yaramaz. ==Yanlış kod dönmek, istemcinin yanlış davranmasına yol açar.==

## Aklında kalsın

- 401 “kimsin”, 403 “izin yok”.
- 409 çakışma, 422 anlamsız veri, 429 çok istek.
- 502 bozuk yanıt, 503 hazır değil, 504 geç kaldı.
- Hata gövdesi her yerde aynı biçimde olsun.

## Tuzaklar

- Hatayı 200 ile dönmek. İzleme araçları ve istemciler başarı sayar.
- Doğrulama hatasında 500 dönmek.

## Devamı sorulabilir

- `GET` sonucu boş liste ise 200 mü 404 mü dönersin?
- Nginx 502 veriyor, uygulama logu boş. Nereden başlarsın?
