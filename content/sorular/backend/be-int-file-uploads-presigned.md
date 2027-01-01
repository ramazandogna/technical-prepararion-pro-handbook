---
id: be-int-file-uploads-presigned
baslik: Büyük dosya yüklemeyi (2 GB’a kadar) ölçeklenen ve güvenli biçimde nasıl tasarlarsın?
soru_en: Users upload files up to 2 GB through your API server today. Design a version that scales, stays secure and survives flaky mobile connections.
konu: backend
zorluk: zor
onem: iyi
tur: tasarim
dakika: 30
etiketler: ["dosya-yukleme","s3","presigned-url","guvenlik","sistem-tasarimi"]
kaynaklar: ["ios:be-int-file-uploads-presigned"]
ilgili: ["be-streams-backpressure","be-api-background-jobs","be-int-multi-tenant-rls"]
sahip: w5
---
## Soru

Kullanıcılar ekip içinde paylaşmak için 2 GB’a kadar resim ve PDF yüklüyor. Bugün NestJS API’si dosyayı alıp diske yazıyor.

Ölçeklenen, güvenli ve zayıf mobil bağlantıya dayanan bir sürüm tasarla.

## İpuçları

1. 50 kişi aynı anda 2 GB yüklerse API sunucusunda bellek, bağlantı ve timeout’lara ne olur?
2. Tarayıcı depolama anahtarını bilmeden dosyayı doğrudan depoya nasıl gönderir?
3. Yükleme bitti. Dosyanın gerçekten PDF olduğunu kim kontrol edecek?
4. Kayıt `pending` ile başlar, kontrol bitince `ready` olur. Yarıda kalanları kim temizler?

## Kısa cevap

==API yüklemeye izin verir ve kaydını tutar, baytlar ise kısa ömürlü imzalı URL ile doğrudan nesne deposuna gider.== Büyük dosyalar parçalı yüklenir, kopunca yalnızca eksik parça yeniden gönderilir. Bir worker dosyayı denetledikten sonra açılır ve yetki kontrolünden geçen kısa ömürlü linkle indirilir.

## Cevap

### Bugünkü sorun

2 GB’lık akış API bağlantısını dakikalarca tutar. Dosya tek sunucunun diskindedir: ikinci sunucu onu görmez, container yenilenince kaybolur.

### Akış

```text
İstemci --1. POST /uploads-->  API  -- kayıt: pending -->  PostgreSQL
İstemci <--- imzalı URL -----  API
İstemci ==2. baytlar========>  S3  -- olay -->  kuyruk  -->  denetim worker'ı
                                                              -> ready / rejected
İstemci --3. GET /files/:id--> API (yetki) --> kısa ömürlü indirme linki
```

### 1. İzin

API; oturum, kota, tür ve boyutu kontrol eder, kaydı açar ve anahtarı **kendisi** üretir: `tenants/<tenantId>/<uuid>`. Kullanıcının dosya adı yalnızca kolonda saklanır, yolda kullanılmaz.

```ts
const { url, fields } = await createPresignedPost(s3, {
  Bucket: 'uploads-private',
  Key: key,
  Conditions: [['content-length-range', 1, 25 * 1024 * 1024]],
  Fields: { 'Content-Type': contentType },
  Expires: 600,
})
```

Presigned POST boyut aralığını zorunlu kılar. Basit bir presigned PUT’a böyle bir aralık koyamazsın.

### 2. Büyük dosya ve kopan bağlantı

S3 multipart upload:

1. API `CreateMultipartUpload` çağırır.
2. İstemci dosyayı parçalara böler, her parça için imzalı URL alır ve birkaçını paralel yükler.
3. Bağlantı kopunca yalnızca eksik parça yeniden gider. Sayfa yenilendiyse `ListParts` bitenleri söyler.
4. API `CompleteMultipartUpload` ile birleştirir.

Parçalar 5 MiB ile 5 GiB arası, son parça daha küçük olabilir, en çok 10.000 parça. 2 GB için 16 MiB’lık parça yaklaşık 130 parça eder. Hazır istemci olarak Uppy ya da tus protokolü kullanılabilir.

### 3. Denetle

Depo olayı ya da `POST /uploads/:id/complete` worker’ı başlatır. İkisi de gelebilir, iş idempotent olmalı.

- Gerçek boyutu `HeadObject` ile al.
- Türü ilk baytlardan (magic bytes) anla. ==Uzantı ve `Content-Type` istemcinin iddiasıdır.==
- Zararlı yazılım taraması yap.
- Küçük resim ya da önizleme üret.
- `ready` ya da `rejected` yaz, reddedileni sil.

### 4. Güvenle sun

- Bucket kapalı kalır. API yetkiyi kontrol eder, birkaç dakikalık indirme linki verir.
- Riskli türlere `Content-Disposition: attachment` ekle.
- Kullanıcı dosyasını ayrı bir alan adından sun. Yüklenen HTML ya da SVG uygulamanın alanında script çalıştıramaz.

### 5. Temizlik

- Bir günden eski `pending` kayıtlarını ve nesnelerini sil.
- Tamamlanmamış multipart yüklemeleri yaşam döngüsü kuralıyla iptal et. Normal listede görünmezler ama ücretlidirler.
- CORS’ta yalnızca kendi sitene izin ver, `ETag` header’ını aç.
- Kotayı tenant bazında, denetlenmiş gerçek boyutla say.

## Aklında kalsın

- API kontrol eder, baytları taşımaz.
- Durum makinesi: `pending`, `ready`, `rejected`.
- Büyük dosyada parça parça ve devam edilebilir.
- İstemcinin söylediği türe güvenme.
- Yarım kalanları otomatik temizle.

## Tuzaklar

- Presigned PUT’un boyut sınırı koyduğunu sanmak.
- Özel dosya için herkese açık bucket ya da uzun ömürlü link.

## Devamı sorulabilir

- Verinin belirli bir ülkede kalması gerekiyorsa tasarım nasıl değişir?
- Aynı dosya iki kez yüklenirse yerden nasıl kazanırsın, hangi riski doğurur?
