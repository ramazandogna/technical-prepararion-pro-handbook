---
id: sec-owasp-top10
baslik: Bir web API’sini OWASP Top 10 gözüyle nasıl güvenli hale getirirsin?
soru_en: What is the OWASP Top 10, and which risks matter most for a typical SaaS API? Give one example and one defence for each risk you mention.
konu: guvenlik
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["owasp","access-control","api-security"]
kaynaklar: ["ios:sec-owasp-top10","sbe:be-sec-owasp"]
ilgili: ["sec-broken-access-control","sec-injection","sec-ssrf","sec-secrets-supply-chain"]
sahip: w3
---
## Soru

OWASP Top 10 nedir, ne değildir? Tipik bir SaaS için en önemli riskleri seç ve her birine bir örnekle bir savunma ver.

## İpuçları

1. Bu bir hata listesi mi, risk kategorileri mi? “Hepsini işaretledim, güvendeyiz” denebilir mi?
2. İlk sıradaki kategori injection değil. Framework’ün senin yerine çözemediği hangisi?
3. Her kategoriyi yazdığın bir özelliğe bağla: giriş, yönetim paneli, dosya yükleme, URL çeken özellik, bağımlılıklar.

## Kısa cevap

OWASP Top 10, gerçek uygulama verisine dayanan bir farkındalık listesidir, eksiksiz bir kontrol listesi değildir. ==Yetki kontrolüyle başlarım, çünkü ilk sıradadır ve hiçbir framework hangi kaydın kime ait olduğunu bilemez.== Sonra yapılandırma, bağımlılıklar, injection ve giriş güvenliğine geçerim.

## Cevap

### Güncel liste: 2025

| Kod | Kategori | Örnek | Savunma |
|---|---|---|---|
| A01 | Broken Access Control | `/invoices/124` başkasının faturası | Her istekte sunucuda sahiplik kontrolü |
| A02 | Security Misconfiguration | Açık debug modu, herkese açık bucket | Güvenli varsayılan, ayar denetimi |
| A03 | Software Supply Chain Failures | Zararlı paket sürümü | Lockfile, sürüm bekletme, tarama |
| A04 | Cryptographic Failures | Düz metin parola, TLS’siz trafik | argon2id, TLS, HSTS |
| A05 | Injection | String birleştirilmiş SQL, XSS | Parametre, çıktı encode |
| A06 | Insecure Design | Sınırsız parola sıfırlama | Tehdit modeli, kötüye kullanım senaryosu |
| A07 | Authentication Failures | Brute force’a açık giriş | Hız sınırı, MFA, oturum yenileme |
| A08 | Software or Data Integrity Failures | İmzasız güncelleme, güvensiz deserialization | İmza, korumalı pipeline |
| A09 | Security Logging and Alerting Failures | Sızıntının aylar sonra fark edilmesi | Audit log ve alarm |
| A10 | Mishandling of Exceptional Conditions | Hata olunca yetki kontrolünün atlanması | Hata durumunda kapalı kal |

2021 listesine göre değişenler: SSRF ayrı madde olmaktan çıkıp A01 içine girdi, tedarik zinciri kapsamı genişleyip A03 oldu, hata durumlarının yönetimi yeni geldi.

### Bir backend API’sinde somut karşılığı

- **Yetki:** Her endpoint ve her nesne için. Varsayılan “reddet”.
- **Girdi:** Şemayla doğrula. İstemcinin `role=ADMIN` göndermesini DTO ile engelle.
- **Dosya yükleme:** Tip ve boyutu sunucuda denetle.
- **Dış URL:** Hedefleri izin listesine al, iç ağı kapat.
- **Veritabanı:** En az yetkili kullanıcı.
- **Hata cevabı:** Stack trace dışarı çıkmasın, ayrıntı log’da kalsın. Log’a parola ve token yazma.
- **Bağımlılık:** Dependabot, Renovate ya da OWASP Dependency-Check.
- **Secret’lar:** Kodda değil secret manager’da.

“Hata durumunda kapalı kal” maddesinin kodu:

```ts
async function canRefund(user: User, orderId: string): Promise<boolean> {
  try {
    return await policy.check(user.id, 'order:refund', orderId)
  } catch (err) {
    logger.error({ err, userId: user.id }, 'policy check failed')
    return false // servis çökünce izin verme
  }
}
```

### Mülakatta nasıl anlatırsın?

On maddeyi ezbere sayma. ==Üç ya da dört risk seç, her birini yazdığın bir özelliğe bağla.== Kendi ürününde tehdit modellemeye bu listeyle başladığını, ama onunla bitirmediğini söyle.

## Aklında kalsın

- Farkındalık listesi, sertifika değil.
- A01: Broken Access Control, SSRF de artık bunun içinde.
- Tedarik zinciri 2025’te üçüncü sırada.
- Örnek ve savunma vermeden madde sayma.

## Tuzaklar

- 2021 sıralamasını güncel diye anlatmak.
- Frontend guard’ını erişim kontrolü saymak.

## Devamı sorulabilir

- Var olan bir projede önce neyi denetlersin?
- API’ler için ayrı bir OWASP listesi var mı, farkı ne?
