---
id: ops-config-secrets
baslik: Uygulama ayarları ve secret’lar her ortamda nereden gelmeli, nasıl sızar?
soru_en: How should an application get its configuration and secrets in development, CI and production? Where do .env files fit, and how do secrets usually leak?
konu: devops
zorluk: kolay
onem: sart
tur: kavram
dakika: 6
etiketler: ["configuration","secrets","twelve-factor","security","kubernetes"]
kaynaklar: ["ios:ops-config-secrets","sbe:be-ops-env-config"]
ilgili: ["sec-secrets-supply-chain","ops-dockerfile-multistage","be-ops-cicd-security","be-spring-config"]
sahip: w6
---
## Soru

Bir uygulama geliştirme, CI ve üretimde ayarlarını ve secret’larını nereden almalı? `.env` dosyasının yeri neresi? Secret’lar en çok hangi yollardan sızar?

## İpuçları

1. Ortamdan ortama değişen değer kodun içinde durmalı mı?
2. Aynı image hem staging’de hem üretimde çalışacaksa ayarlar nereden gelir?
3. Git geçmişini, Docker image’ını, log’ları ve tarayıcıya giden bundle’ı düşün.
4. Eksik bir ayarı uygulama ne zaman fark etmeli: açılışta mı, ilk istekte mi?

## Kısa cevap

Ortama göre değişen ayar kodun dışında durur, çalışma anında verilir ve açılışta doğrulanır. Geliştirmede git’e girmeyen `.env`, CI’da secret store, üretimde secret manager kullanılır. ==Git’e girmiş secret silinmekle kurtarılmaz, hemen değiştirilir.==

## Cevap

### İlke: tek paket, farklı ayar

Twelve-factor yaklaşımı ayarı ortamda tutmayı önerir. Aynı image staging’de ve üretimde çalışır, yalnız dışarıdan aldığı değerler değişir.

| Ortam | Kaynak |
|---|---|
| Geliştirme | `.env` (git-ignored) ve git’teki örnek dosya `.env.example` |
| CI | CI secret store, ortam bazında. Buluta OIDC ile kısa ömürlü kimlik |
| Üretim | AWS Secrets Manager, GCP Secret Manager, Vault ya da Kubernetes Secret |

Gizli olmayan ayar deployment dosyasında, ConfigMap’te ya da Spring profillerinde durabilir. Birçok servis ortak ayar paylaşıyorsa Spring Cloud Config veya Consul bir seçenektir.

Kubernetes Secret varsayılan olarak yalnız base64 ile kodlanır, şifrelenmez. etcd için encryption at rest aç ya da External Secrets Operator ile dış bir kasadan çek.

### Açılışta doğrula

Ayarı her yerde `process.env` ile okuma. Bir kez doğrula, tipli bir nesne dışa aktar:

```ts
import { z } from 'zod'

const Env = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().int().default(3000),
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
})

export const config = Env.parse(process.env) // eksikse süreç açılmaz
```

Eksik ayar dağıtım anında görünür, gece üçte ilk ödeme isteğinde değil. Spring’de aynı işi `@ConfigurationProperties` ve `@Validated` yapar.

### Sızıntı yolları

- **Git geçmişi.** Dosyayı yeni commit’te silmek geçmişten silmez. ==Önce anahtarı döndür (rotate), sonra geçmişi temizle.== GitHub push protection ya da gitleaks ile önceden yakala.
- **Docker image.** `ENV`, `ARG` ya da kopyalanmış `.env`.
- **Frontend bundle.** `VITE_` ve `NEXT_PUBLIC_` önekli her değer herkese açıktır. Gizli anahtarla çağrıyı backend yapar.
- **Log ve hata takibi.** Bütün config’i, bağlantı adresini ya da `Authorization` header’ını basmak.
- **Ortak anahtar.** Herkesin kullandığı ve hiç değişmeyen tek anahtar.

### İyi alışkanlıklar

- Her servise ayrı veritabanı kullanıcısı ve en az yetki.
- Her ortama farklı secret. Staging sızıntısı üretimi açmasın.
- Planlı rotasyon ve erişim kaydı (audit log).
- Üretim verisini anonimleştirmeden test ortamına kopyalama.

### Ortam değişkeninin sınırı

Basit ve her yerde çalışır. Ama alt süreçlere miras kalır, `/proc/<pid>/environ` üzerinden aynı kullanıcı okuyabilir, hata raporuna dökülebilir. Daha hassas değerlerde dosya olarak bağlamak ya da çalışma anında kasadan okumak bu yüzeyi daraltır.

### Kesintisiz parola değişimi

İki kimlik aynı anda geçerli olmalı:

```text
1. yeni DB kullanıcısı app_b oluştur, aynı yetkileri ver
2. secret'ı app_b ile güncelle, servisi rolling yenile
3. app_a ile açık bağlantı kalmadığını gör
4. app_a'yı kapat
```

## Aklında kalsın

- Ayar kodun dışında, aynı image her ortamda.
- `.env` yalnız yerelde, örneği git’te.
- Açılışta şema ile doğrula.
- Sızan secret silinmez, döndürülür.
- Frontend’e giden her değer herkese açıktır.

## Tuzaklar

- Secret’ı yeni commit’te silip sorunu çözülmüş saymak.
- Kubernetes Secret’ı şifreli sanmak. Base64 şifreleme değildir.

## Devamı sorulabilir

- Veritabanı parolasını kesinti olmadan nasıl değiştirirsin?
- Yerel geliştirmede ekip secret’ları nasıl paylaşır?
