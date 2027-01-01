---
id: sec-password-hashing
baslik: Parolaları nasıl saklarsın, SHA-256 neden yetmez?
soru_en: How should passwords be stored? Why not SHA-256, what does a salt do, and what else belongs in a modern password policy?
konu: guvenlik
zorluk: kolay
onem: sart
tur: kavram
dakika: 5
etiketler: ["passwords","hashing","argon2","bcrypt"]
kaynaklar: ["ios:sec-password-hashing"]
ilgili: ["sec-brute-force","be-sec-filter-chain"]
sahip: w3
---
## Soru

Bir kayıt ve giriş sistemi yazıyorsun. Parolayı veritabanında nasıl saklarsın? SHA-256 neden uygun değil, salt ne işe yarar? İyi bir parola politikasında başka ne olur?

## İpuçları

1. Veritabanı sızdı diyelim. Hızlı bir hash saldırganın işini kolaylaştırır mı, zorlaştırır mı?
2. Aynı parolayı seçen iki kullanıcının hash’i aynı görünmemeli. Bunu ne sağlar, gizli olması gerekir mi?
3. Hash maliyetini yıllar içinde artırmak istiyorsun. Kullanıcının parolasını düz metin olarak hangi anda görürsün?
4. argon2id, içinde salt ve parametreler; girişte `verify` ve gerekirse yeniden hash’leme.

## Kısa cevap

Parolayı argon2id gibi ==yavaş, salt’lı ve bellek isteyen bir parola hash fonksiyonuyla== saklarım. SHA-256 hızlı olsun diye tasarlandı, sızan hash’lere karşı saniyede milyarlarca tahmin denenebilir. Üstüne uzun parola, sızmış parola kontrolü, MFA ve giriş hız sınırı eklerim.

## Cevap

### Neden hızlı hash olmaz?

Dosya bütünlüğünde hız iyidir. Parolada saldırgana yarar: sızan tabloyu kendi donanımına alır, sözlükteki her parolayı hash’leyip karşılaştırır. Parola hash’i her denemeyi CPU ve bellek açısından pahalı yapar.

Şifreleme de doğru araç değildir. ==Şifre geri çözülür, hash çözülmez.== Anahtar sızarsa bütün parolalar açılır.

### Salt ne yapar?

Her parola için üretilen rastgele değerdir, hash’in yanında durur, gizli değildir. Aynı parolalar farklı hash üretir, önceden hesaplanmış tablolar (rainbow table) işe yaramaz. Kütüphane bunu kendisi üretir.

### Kod

```ts
import argon2 from 'argon2'

const OPTIONS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 }

export const hashPassword = (password: string) => argon2.hash(password, OPTIONS)

export async function login(email: string, password: string) {
  const user = await users.findByEmail(email)
  const hash = user?.passwordHash ?? DUMMY_HASH // kullanıcı yoksa da aynı süre harcansın
  const ok = await argon2.verify(hash, password)
  if (!user || !ok) return null
  if (argon2.needsRehash(hash, OPTIONS)) {
    await users.updateHash(user.id, await hashPassword(password)) // maliyeti yükselt
  }
  return user
}
```

Salt ve parametreler hash metninin içindedir: `$argon2id$v=19$m=19456,t=2,p=1$...`. Bu yüzden ayrı sütun gerekmez.

Yukarıdaki değerler OWASP’ın argon2id için verdiği alt sınırdır (19 MiB, 2 tur). Sunucunda ölç, giriş bir saniyenin altında kalacak biçimde artır.

- **scrypt:** argon2id yoksa.
- **bcrypt:** Eski sistemlerde kabul edilir, maliyet en az 10. Girdiyi 72 bayttan sonra keser, Türkçe karakter birden çok bayttır.
- **PBKDF2:** FIPS uyumu gerektiğinde.
- **Pepper (isteğe bağlı):** Veritabanı dışında, secret manager’da duran ek gizli değer. Yalnızca veritabanı sızarsa koruma ekler.

### Politika (NIST SP 800-63B-4)

- Parola tek faktörse en az 15 karakter, MFA ile birlikte en az 8. Üst sınır en az 64 olsun.
- Sızmış ve çok kullanılan parolaları reddet.
- “Bir büyük harf, bir rakam” kuralı koyma, düzenli değişim zorlama. Sızıntı kanıtı varsa değiştir.
- MFA ya da passkey sun.
- Sıfırlama bağlantısı rastgele, kısa ömürlü, tek kullanımlık olsun ve hash’i saklansın. E-posta kayıtlı olmasa da aynı cevabı ver.

Parola hash’i CPU ve bellek harcar. Giriş endpoint’ine hız sınırı koymazsan saldırgan bununla sunucuyu yorabilir.

## Aklında kalsın

- argon2id ilk tercih, parametreler hash’in içinde.
- Salt gizli değildir, her parolada farklıdır.
- Girişte yeniden hash’le, maliyeti zamanla yükselt.
- Uzunluk ve sızmış parola kontrolü, karmaşıklık kuralından iyidir.

## Tuzaklar

- “BCrypt ile şifreliyoruz” demek. Şifreleme değil, hash.
- Bütün kullanıcılara tek ve sabit salt vermek.
- Hash’leri `===` ile karşılaştırmak. Kütüphanenin `verify` fonksiyonunu kullan.

## Devamı sorulabilir

- MD5 hash’li bir tabloyu kimseye parola sıfırlatmadan argon2’ye nasıl taşırsın?
- Passkey parolanın hangi zayıflıklarını kaldırır?
