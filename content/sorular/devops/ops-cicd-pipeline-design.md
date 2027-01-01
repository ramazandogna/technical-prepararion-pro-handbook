---
id: ops-cicd-pipeline-design
baslik: Docker image olarak çıkan bir API için CI/CD pipeline’ını nasıl kurarsın?
soru_en: Describe the CI/CD pipeline you would set up for an API that ships as a Docker image. What runs on a pull request, what runs on merge, and how do you keep it fast and safe?
konu: devops
zorluk: orta
onem: sart
tur: tasarim
dakika: 8
etiketler: ["ci-cd","github-actions","docker","pipeline"]
kaynaklar: ["ios:ops-cicd-pipeline-design","sbe:be-ops-cicd"]
ilgili: ["ops-gha-debugging","ops-deployment-strategies","be-ops-cicd-security","fe-cs-ci-cd"]
sahip: w6
---
## Soru

Bir API (Node.js ya da Spring Boot) Docker image olarak dağıtılıyor. Pull request’te ne çalışır, `main`’e merge olunca ne çalışır? Hattı nasıl hızlı ve güvenli tutarsın? Continuous Delivery ile Continuous Deployment farkını da söyle.

## İpuçları

1. CI “bu değişikliği birleştirmek güvenli mi?” sorusuna, CD “üretime nasıl çıkar?” sorusuna cevap verir.
2. Her ortam için ayrı build alırsan, test ettiğin şey ile dağıttığın şey aynı mıdır?
3. Hız için cache ve paralel job’ları, güvenlik için onay ve secret kapsamını düşün.
4. Dağıtımdan sonra hata oranı artarsa pipeline ne yapmalı?

## Kısa cevap

PR’da lint, tip kontrolü, test ve image build paralel çalışır, merge bunlara bağlıdır. `main`’de image bir kez üretilir, commit SHA ile etiketlenir, staging’de denenir ve aynı image üretime terfi eder. ==Test edilen paket ile dağıtılan paket aynı olmalıdır.==

## Cevap

### Akış

```text
PR  ->  lint | typecheck | unit | integration  ->  image build  ->  review  ->  merge
                                                                                 |
main ->  image build + push (sha)  ->  staging  ->  smoke test  ->  onay  ->  production
                                                                              |
                                                         health check kötüyse otomatik rollback
```

### PR’da: hızlı geri bildirim

1. Kodu al, bağımlılıkları cache’ten kur (`npm ci` ya da `./mvnw`).
2. Paralel job’lar: lint ve format, tip kontrolü, unit test, gerçek PostgreSQL ve Redis ile integration test. Spring tarafında Testcontainers, Actions’ta service container bu işi görür.
3. Docker image’ını build et, derlendiğini kanıtla. Bağımlılık ve image taraması ekle (Trivy, `npm audit`, SonarQube).
4. Branch protection ile bu kontrolleri ve en az bir review’u zorunlu yap.

### main’de: bir kez üret, terfi ettir

1. Image’ı üret, **commit SHA** ile etiketle, registry’ye gönder.
2. Staging’e dağıt, migration’ı çalıştır, smoke test yap.
3. Aynı image’ı üretime al. Onaylı ya da otomatik.
4. Rolling, blue-green ya da canary ile aç. Health check geçmezse geri dön.
5. Hangi SHA’nın nerede çalıştığını kaydet, ekibe bildir.

```yaml
name: release
on:
  push:
    branches: [main]
permissions:
  contents: read
  packages: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-java@v6
        with: { distribution: temurin, java-version: 25, cache: maven }
      - run: ./mvnw -B verify
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - run: docker build -t ghcr.io/acme/api:${{ github.sha }} .
      - run: docker push ghcr.io/acme/api:${{ github.sha }}
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: production
    concurrency: production
    steps:
      - run: echo "ghcr.io/acme/api:${{ github.sha }} dağıtılıyor"
```

`environment: production`, GitHub’da zorunlu onaylayan tanımlamana ve ortama özel secret vermene yarar.

### Delivery mi, Deployment mı?

- **Continuous Delivery**: her başarılı build üretime çıkmaya hazırdır, son adımı bir insan onaylar.
- **Continuous Deployment**: onay yoktur, testleri geçen değişiklik kendiliğinden üretime gider. İyi test, iyi metrik ve otomatik rollback ister.

### Hızlı tutmak

- npm, Maven ve Docker layer cache’i kullan.
- Lint gibi ucuz kontrolleri öne al, hata erken çıksın.
- Monorepo’da yalnız etkilenen paketleri çalıştır.
- E2E testleri birkaç kritik akışla sınırla.

### Güvenli tutmak

- Secret’ları CI secret store’unda ve ortam bazında tut. Buluta OIDC ile kısa ömürlü kimlikle bağlan.
- Workflow token’ına en az yetkiyi ver, üçüncü parti action’ları commit SHA’sına sabitle.
- Fork’tan gelen PR’a secret verme.
- `concurrency` ile aynı ortama iki dağıtımın çakışmasını önle.
- Migration’ları önce genişlet, sonra daralt (expand-contract). Dağıtım sırasında eski ve yeni kod birlikte çalışır.

## Aklında kalsın

- CI birleştirmeyi, CD üretime çıkışı güvenceye alır.
- Bir kez build et, SHA ile etiketle, aynı image’ı terfi ettir.
- Otomatik rollback, health check’e ve metriğe bağlıdır.
- Delivery’de onay var, Deployment’ta yok.

## Tuzaklar

- `latest` etiketini dağıtmak: ne çalıştığını bilemez, temiz geri dönemezsin.
- Her ortam için image’ı yeniden üretmek.

## Devamı sorulabilir

- Veritabanı migration’ını bu hatta nerede ve nasıl çalıştırırsın?
- Ara sıra kırılan (flaky) testler dağıtımı durduruyorsa ne yaparsın?
