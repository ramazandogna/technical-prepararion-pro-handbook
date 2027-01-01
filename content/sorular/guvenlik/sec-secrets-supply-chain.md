---
id: sec-secrets-supply-chain
baslik: Zararlı bir npm sürümüne karşı riski ve hasarı nasıl azaltırsın?
soru_en: A transitive npm package publishes a malicious version that steals environment variables at install time. How do you reduce the risk, and how do you limit the damage?
konu: guvenlik
zorluk: orta
onem: iyi
tur: tasarim
dakika: 7
etiketler: ["npm","supply-chain","secrets","ci-cd","github-actions"]
kaynaklar: ["ios:sec-secrets-supply-chain"]
ilgili: ["sec-owasp-top10","ops-config-secrets","ops-cicd-pipeline-design"]
sahip: w3
---
## Soru

Dolaylı olarak kullandığın popüler bir npm paketi zararlı bir sürüm yayınladı. Paket kurulurken `postinstall` script’iyle ortam değişkenlerini çalıyor. Bunun olma ihtimalini nasıl düşürür, olursa hasarı nasıl sınırlarsın?

## İpuçları

1. CI’da dolaylı bir bağımlılığın hangi sürümünün kurulacağını ne belirler?
2. `npm ci` çalışırken ortamda hangi secret’lar duruyor? Hepsi gerekli mi?
3. Cevabı üçe böl: önleme, hasarı küçültme, fark etme ve tepki.
4. Lockfile, sürüm bekletme, script izni; kurulumda secret yok, kısa ömürlü kimlik; önce secret’ları değiştir.

## Kısa cevap

Lockfile ve `npm ci` ile sürümü sabitler, yeni sürümleri birkaç gün bekletir, install script’lerini yalnızca izin verdiğim pakette çalıştırırım. ==Kurulum adımının ortamında hiçbir production secret’ı bulunmaz.== Olay olursa önce erişilebilen bütün secret’ları değiştiririm.

## Cevap

### 1. Önleme

- **Lockfile + `npm ci`:** Kurulan sürüm commit’lenmiş dosyadan gelir. Yeni sürüm yalnızca incelenen bir PR ile (Renovate, Dependabot) girer.
- **Bekletme süresi:** Zararlı sürümler çoğu zaman kısa sürede fark edilip kaldırılır. npm 11.10 ile gelen `min-release-age` gün cinsinden çalışır, varsayılan olarak kapalıdır:

```ini
# .npmrc
min-release-age=7
```

- **Install script’leri:** npm 12 bağımlılıkların script’lerini varsayılan olarak çalıştırmaz. İhtiyacı olana tek tek izin verirsin:

```bash
npm approve-scripts --allow-scripts-pending   # bekleyenleri listele
npm approve-scripts sharp                     # izni package.json'a sürümüyle yaz
```

  Daha eski npm’de `npm ci --ignore-scripts` aynı korumayı kaba biçimde sağlar. Script’i kapatmak paketin kodu çalışınca yapacaklarını engellemez.
- **Az bağımlılık:** Kullanılmayanı sil. Provenance bilgisi olan, yani hangi repo ve pipeline’dan çıktığı doğrulanabilen paketi tercih et.
- **GitHub Actions da bağımlılıktır:** Üçüncü taraf action’ı commit SHA’sına sabitle.

### 2. Hasarı küçült

```yaml
permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: npm ci && npm test && npm run build   # burada secret yok
  deploy:
    needs: build
    environment: production
    permissions:
      id-token: write                              # OIDC ile kısa ömürlü kimlik
      contents: read
    runs-on: ubuntu-latest
    steps:
      - run: echo "build çıktısını indir, kısa ömürlü kimlikle deploy et"
```

- Uzun ömürlü bulut anahtarı yerine OIDC ile o job’a özel, dakikalar süren kimlik.
- Fork’tan gelen PR’a secret verme.
- Secret’lar secret manager’da; servis ve ortam başına ayrı, düzenli değişen.
- Container’da en az yetki ve sınırlı ağ çıkışı. Çalınan verinin dışarı çıkması gerekir.
- Geliştirici makinesinde düz dosyada uzun ömürlü anahtar tutma.

### 3. Fark et ve tepki ver

1. Lockfile ya da SBOM (yazılım malzeme listesi) ile hangi build’lerin etkilendiğini bul.
2. ==O ortamda erişilebilen bütün secret’ları değiştir; “çalınmamıştır” varsayımı yapma.==
3. Temiz bağımlılıkla yeniden build al, yayınla.
4. Audit log’larda kötüye kullanım ara.

Secret scanning (GitHub push protection, gitleaks) koda sızan anahtarı ayrıca yakalar.

## Aklında kalsın

- Lockfile sürümü, bekletme süresi zamanı kontrol eder.
- Kurulum ve deploy ayrı job, secret yalnızca deploy’da.
- Kısa ömürlü kimlik çalınsa da çabuk ölür.
- Olayda ilk iş: secret’ları değiştirmek.

## Tuzaklar

- `npm audit` zararlı paketi yakalar sanmak. Bilinen açıkları listeler, yeni yayınlanmış zararlı sürümü bilmeyebilir.
- Frontend bundle’ına giren değişkene secret demek. Tarayıcıya giden her şey herkese açıktır.

## Devamı sorulabilir

- Typosquatting nedir, nasıl korunursun?
- Acil bir güvenlik yaması bekletme süresine takılırsa ne yaparsın?
