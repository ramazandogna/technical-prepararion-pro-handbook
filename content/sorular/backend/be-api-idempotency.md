---
id: be-api-idempotency
baslik: Tekrar gönderilen ödeme isteğinin müşteriden iki kez para çekmesini nasıl önlersin?
soru_en: A mobile client retries POST /payments after a timeout and the customer is charged twice. How do you design the API to prevent that?
konu: backend
zorluk: zor
onem: sart
tur: tasarim
dakika: 8
etiketler: ["idempotency","api-tasarimi","odeme","postgresql","spring"]
kaynaklar: ["sbe:be-api-idempotency"]
ilgili: ["be-http-methods-idempotency","be-api-message-semantics","be-int-bullmq-duplicate-email","db-upsert-race-condition"]
sahip: w5
---
## Soru

Mobil istemci `POST /payments` gönderiyor, zayıf ağda yanıtı alamıyor ve isteği tekrarlıyor. Müşteriden iki kez para çekiliyor. API’yi bunu önleyecek şekilde nasıl tasarlarsın?

## İpuçları

1. İlk istek başarılıydı, yalnızca yanıt kayboldu. Sunucu ikinci isteğin “aynı istek” olduğunu nereden bilecek?
2. İstemci her ödeme niyeti için bir anahtar üretip bütün denemelerde aynı anahtarı gönderebilir.
3. Aynı anahtarla iki istek aynı anda gelirse “önce bak, sonra yaz” kodu yetmez. Hangi kısıt yarışı bitirir?
4. Kayıt üç durumu ayırmalı: yeni, işleniyor, tamamlandı.

## Kısa cevap

İstemci her ödeme niyeti için bir `Idempotency-Key` üretir ve tekrarlarda aynısını yollar. Sunucu anahtarı unique constraint ile tek adımda kaydeder; işlem bitmişse para çekmeden saklanan yanıtı döner. Aynı anahtarı ödeme sağlayıcısına da iletirim, çünkü asıl para çekme orada olur.

## Cevap

### 1. Anahtar tablosu

```sql
CREATE TABLE idempotency_keys (
  user_id       bigint      NOT NULL,
  key           uuid        NOT NULL,
  request_hash  text        NOT NULL,
  status        text        NOT NULL,  -- processing, completed
  response      jsonb,
  created_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);
```

Anahtar kullanıcı kapsamında tutulur. Böylece biri başkasının anahtarını göndererek onun yanıtını göremez.

### 2. Karar tablosu

| Anahtarın durumu | Yanıt |
|---|---|
| Yok | Kaydet, ödemeyi yap, sonucu sakla |
| `completed`, gövde aynı | Saklanan yanıtı dön |
| `processing` | 409 dön, istemci biraz sonra denesin |
| Var ama gövde farklı | 422 dön, bu bir istemci hatasıdır |

### 3. Kaydı atomik aç

“`find` ile bak, yoksa `save` et” kodunda iki istek aynı anda “yok” görebilir. ==Önce ekle, eklenemediyse mevcut kaydı oku.==

```java
public PaymentResponse pay(long userId, UUID key, PayRequest req) {
  String hash = hasher.hash(req);

  // INSERT ... ON CONFLICT DO NOTHING; kendi kısa transaction'ında commit edilir
  boolean first = keys.tryReserve(userId, key, hash);

  if (!first) {
    IdempotencyRecord saved = keys.get(userId, key);
    if (!saved.requestHash().equals(hash)) throw new KeyReusedException();      // 422
    if (!saved.completed()) throw new RequestInProgressException();             // 409
    return saved.response();
  }

  PaymentResponse result = provider.charge(req, key.toString()); // sağlayıcıya da ilet
  keys.complete(userId, key, result);
  return result;
}
```

Rezervasyon, sağlayıcı çağrılmadan **önce** commit edilmeli. Yoksa diğer istek kaydı göremez ve dış çağrı boyunca transaction açık kalır.

### 4. Arada çökersen ne olur?

Para çekildi ama `complete` çalışmadan süreç öldü. Kayıt `processing` durumunda kalır. Arka planda bir iş eski `processing` kayıtlarını bulur ve sağlayıcıya aynı anahtarla sorar. Sağlayıcı anahtarı tanıdığı için ikinci kez para çekmez, ilk sonucu döner.

İşlem yalnızca kendi veritabanında olsaydı iş verisini ve `completed` durumunu aynı transaction’da yazmak yeterliydi. Dış sistem işin içindeyse bu mümkün değildir.

### 5. Ne kadar saklarsın?

Anahtara ömür ver, örneğin 24 saat. Süre, istemcinin en uzun tekrar deneme aralığından uzun olmalı. Redis’te `SET key value NX EX 86400` ile de yapılır, ama ödeme gibi işlerde kalıcı veritabanı kaydı daha güvenlidir.

Mesaj tüketicilerinde aynı fikir “işlenmiş mesaj id’leri” tablosuyla uygulanır. ==En az bir kez teslimat ve idempotent işlem, pratikte tek sefer etkisi verir.==

## Aklında kalsın

- Anahtarı istemci üretir, tekrarlarda değiştirmez.
- Yarışı unique constraint bitirir, `if` bitirmez.
- Yeni, işleniyor ve tamamlandı durumlarını ayır.
- Anahtarı dış sağlayıcıya da gönder.

## Tuzaklar

- Anahtarı okuma ve yazmayı iki ayrı adımda yapmak.
- Her tekrar denemede yeni anahtar üretmek.
- Ödeme çağrısını açık bir veritabanı transaction’ı içinde beklemek.

## Devamı sorulabilir

- Anahtarları ne kadar saklarsın, neye göre seçersin?
- Kuyruktan iki kez gelen mesajla bu sorunun benzerliği ne?
