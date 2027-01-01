---
id: ops-gha-debugging
baslik: Bu GitHub Actions workflow’unda test ve deploy neden bozuk?
soru_en: This workflow should test every PR and deploy main, but tests cannot reach Postgres, PRs get deployed, the SSH key is empty and npm ci is slow. Find the bugs.
konu: devops
zorluk: orta
onem: sart
tur: hata-bul
dakika: 8
etiketler: ["github-actions","yaml","ci-cd","postgresql","secrets"]
kaynaklar: ["ios:ops-gha-debugging"]
ilgili: ["ops-cicd-pipeline-design","be-ops-cicd-security","test-ci-pipeline"]
sahip: w6
---
## Soru

Bu workflow her PR’ı test edip yalnız `main`’i dağıtmalı. Bunun yerine dört sorun var:

- Testler PostgreSQL’e bağlanamıyor.
- Dağıtım pull request’lerde de çalışıyor.
- Dağıtım SSH anahtarını okuyamıyor.
- `npm ci` her seferinde 3 dakika sürüyor.

Hataları bul ve düzelt.

```yaml
name: ci
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:18
        env:
          POSTGRES_PASSWORD: test
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
      - run: npm ci
      - run: npm test
        env:
          DATABASE_URL: postgres://postgres:test@postgres:5432/postgres

  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: |
          echo "$SSH_KEY" > key && chmod 600 key
          ssh -i key deploy@app.example.com './deploy.sh'
```

## İpuçları

1. Job bir container’da değil, doğrudan runner makinesinde çalışıyor. Service container’a hangi host adıyla ulaşılır?
2. `deploy` job’ının `test`’i beklediğini ya da yalnız `main`’de çalıştığını söyleyen bir satır var mı?
3. Secret’lar kendiliğinden ortam değişkeni olur mu?
4. PostgreSQL container’ı başladı diye bağlantı kabul ediyor mudur?

## Kısa cevap

Adımlar runner üzerinde koştuğu için veritabanına `localhost` ve açılmış port ile ulaşılır, health check de beklemeyi sağlar. Deploy’a `needs: test` ve `main` koşulu eklenir, secret `env` ile açıkça verilir, `cache: npm` açılır. ==Koşulsuz bir deploy job’ı, incelenmemiş PR kodunu üretime taşır.==

## Cevap

### Hatalar

1. **Yanlış host adı.** Service container’ın adı (`postgres`) yalnız job’ın kendisi de `container:` içinde çalışıyorsa çözülür. Burada port açılıp `localhost:5432` kullanılmalı. Health check olmadığı için testler veritabanı hazır olmadan başlayabilir.
2. **Deploy kapısı yok.** `needs` olmadığı için job’lar paralel koşar. `if` olmadığı için PR’da da çalışır. Testi kalan kod bile dağıtılır.
3. **Secret verilmemiş.** `$SSH_KEY` boş gelir. `env: SSH_KEY: ${{ secrets.DEPLOY_SSH_KEY }}` ile eşlemek gerekir. Anahtarı çalışma klasörüne yazmak da riskli, `known_hosts` da yok.
4. **Cache yok.** `setup-node` içinde `cache: npm` yeterli.
5. **Hijyen.** En az yetki (`permissions`) ve `concurrency` eksik. `push` ve `pull_request` birlikte, PR’ı olan dallarda aynı işi iki kez çalıştırır.

### Düzeltilmiş workflow

```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:18
        env:
          POSTGRES_PASSWORD: test
        ports: ["5432:5432"]
        options: >-
          --health-cmd "pg_isready -U postgres"
          --health-interval 5s --health-timeout 5s --health-retries 10
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npm test
        env:
          DATABASE_URL: postgres://postgres:test@localhost:5432/postgres

  deploy:
    needs: test
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production
    concurrency: production
    steps:
      - name: SSH ile dağıt
        env:
          SSH_KEY: ${{ secrets.DEPLOY_SSH_KEY }}
          KNOWN_HOSTS: ${{ secrets.DEPLOY_KNOWN_HOSTS }}
        run: |
          install -m 700 -d ~/.ssh
          echo "$SSH_KEY" > ~/.ssh/id_ed25519 && chmod 600 ~/.ssh/id_ed25519
          echo "$KNOWN_HOSTS" > ~/.ssh/known_hosts
          ssh deploy@app.example.com './deploy.sh ${{ github.sha }}'
```

### Ağın neden böyle çalıştığı

```text
adımlar runner'da:       runner --localhost:5432--> [postgres container]   port açmak şart
job container: içinde:   [job container] --postgres:5432--> [postgres]     aynı Docker ağı
```

### Bir adım ötesi

- Sunucuda build almak yerine CI’da üretilmiş, SHA etiketli image’ı çek.
- Deploy kullanıcısının anahtarını `authorized_keys` içinde `command="..."` ile tek komuta sınırla.
- `environment: production` ile zorunlu onay ve ortama özel secret tanımla.

## Aklında kalsın

- Runner’da koşan adım service’e `localhost` ve açılmış port ile ulaşır.
- `needs` sırayı, `if` hangi olayda çalışacağını belirler.
- Secret’ı `env` ile sen eşlersin.
- Veritabanı için health check olmadan test başlatma.

## Tuzaklar

- `StrictHostKeyChecking=no` ile hatayı susturmak. Sunucunun kimliğini doğrulamayı kapatırsın, `known_hosts` kullan.
- Secret’ı log’a basmak. GitHub birebir eşleşmeyi maskeler, base64 gibi dönüştürülmüş halini maskelemez.

## Devamı sorulabilir

- SSH anahtarı yerine OIDC ile kısa ömürlü bulut kimliği nasıl kullanılır?
- Bu mantığı birden çok repoda nasıl paylaşırsın? (reusable workflow, composite action)
