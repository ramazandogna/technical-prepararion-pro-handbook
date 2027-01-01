---
id: sec-brute-force
baslik: Binlerce IP’den gelen giriş denemelerini kimseyi kilitlemeden nasıl durdurursun?
soru_en: Your login endpoint gets thousands of attempts per minute from many IPs with leaked credentials. How do you defend it without locking out real users?
konu: guvenlik
zorluk: orta
onem: iyi
tur: tasarim
dakika: 6
etiketler: ["rate-limiting","mfa","redis","authentication"]
kaynaklar: ["ios:sec-brute-force"]
ilgili: ["sec-password-hashing","sd-rate-limiting","sec-owasp-top10"]
sahip: w3
---
## Soru

Giriş endpoint’ine dakikada binlerce deneme geliyor. IP’ler farklı, e-posta ve parola çiftleri başka sitelerden sızmış. Gerçek kullanıcıyı kilitlemeden nasıl savunursun?

## İpuçları

1. Her IP yalnızca birkaç deneme yapıyor. IP dışında hangi anahtarlara göre sayabilirsin?
2. “5 hatada hesabı kilitle” kuralını saldırgan senin kullanıcına karşı nasıl kullanır?
3. Cevabın metni ya da süresi bir e-postanın kayıtlı olup olmadığını belli ediyor mu?
4. Çok anahtarlı sayaç, kademeli zorluk, MFA, sızmış parola kontrolü, aynı cevap.

## Kısa cevap

Bu credential stuffing: çiftler gerçek, IP başına deneme az, tek başına IP sınırı yetmez. ==IP, hesap ve genel trafik için ayrı sayaç tutar, kilitlemek yerine zorluğu kademeli artırırım.== Kalıcı çözüm MFA ya da passkey’dir, çünkü doğru parola artık yetmez.

## Cevap

### Katmanlar

1. **Çok anahtarlı hız sınırı:** IP, hesap, IP bloğu ya da ağ (ASN) ve endpoint toplamı. Aşılınca `429` ve `Retry-After`.
2. **Kademeli zorluk:** Birkaç hatadan sonra gecikme, sonra CAPTCHA ya da proof-of-work.
3. **MFA, tercihen passkey:** Parola doğru olsa da yetmez.
4. **Sızmış parola kontrolü:** Kayıtta ve girişte. Sızmışsa sıfırlama iste.
5. **Kullanıcı keşfini önle:** Aynı mesaj, aynı status, benzer süre.
6. **İzleme:** Başarısız giriş sıçraması için alarm, yeni cihazda kullanıcıya bildirim. Büyük saldırıda WAF ya da edge bot koruması.

==Kalıcı hesap kilidi saldırgana silah verir: kurbanın e-postasıyla beş yanlış deneme yapıp onu dışarıda bırakır.==

### Sayaç örneği

```ts
async function hit(key: string, limit: number, windowSec: number) {
  const n = await redis.incr(key)
  if (n === 1) await redis.expire(key, windowSec)
  return n <= limit
}

app.post('/login', async (req, res) => {
  const { email, password } = LoginSchema.parse(req.body)
  const account = sha256(email.trim().toLowerCase())

  const ipOk = await hit(`login:ip:${req.ip}`, 30, 60)
  const accountOk = await hit(`login:acc:${account}`, 10, 900)
  if (!ipOk) return res.status(429).set('Retry-After', '60').end()
  if (!accountOk && !(await verifyCaptcha(req.body.captcha))) {
    return res.status(429).json({ code: 'CAPTCHA_REQUIRED' })
  }

  const user = await login(email, password) // kullanıcı yoksa da sahte hash doğrular
  if (!user) return res.status(401).json({ message: 'E-posta ya da parola hatalı' })
  await redis.del(`login:acc:${account}`)
  // MFA açıksa burada ikinci adıma geç
  await startSession(req, user.id)
  res.status(204).end()
})
```

`INCR` ile `EXPIRE` arasında süreç ölürse anahtar süresiz kalır. Gerçek projede ikisini Lua script’iyle birlikte çalıştır ya da hazır bir rate limit kütüphanesi kullan. Proxy arkasında `req.ip`’nin doğru gelmesi için güvenilen proxy ayarını yap.

### Öbür kapılar

Parola sıfırlama, kayıt, davet kabulü ve MFA kodu da sınır ister. Altı haneli kod bir milyon olasılıktır, sınırsız denemede tahmin edilir.

Her deneme yavaş bir parola hash’i çalıştırır. Hız sınırını hash’ten önce uygula, yoksa saldırı sunucunun CPU’sunu da tüketir.

## Aklında kalsın

- Credential stuffing’de parola tahmin değil, gerçektir.
- IP sınırı gerekli ama yetersiz.
- Kilit yerine kademeli zorluk.
- MFA kodu ve parola sıfırlama da korunmalı.

## Tuzaklar

- “Bu e-posta kayıtlı değil” demek.
- Hesap yoksa hemen, varsa 300 ms sonra cevap vermek. Süre farkı bilgiyi sızdırır.

## Devamı sorulabilir

- MFA kodu doğrulamasını nasıl sınırlarsın?
- Ofisteki 500 kişi aynı IP’den çıkıyorsa ne olur?
