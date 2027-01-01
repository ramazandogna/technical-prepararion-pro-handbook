---
id: test-ci-pipeline
baslik: CI 25 dakika sürüyor, ekip kırmızıyı önemsemiyor: nasıl düzeltirsin?
soru_en: Our CI takes 25 minutes and developers have started ignoring red builds. How would you restructure testing in the pipeline?
konu: test
zorluk: zor
onem: iyi
tur: tasarim
dakika: 8
etiketler: ["ci-cd","github-actions","playwright","vitest"]
kaynaklar: ["ios:test-ci-pipeline"]
ilgili: ["ops-cicd-pipeline-design","test-flaky-playwright","test-e2e-strategy"]
sahip: w3
---
## Soru

CI 25 dakika sürüyor ve geliştiriciler kırmızı build’e bakmıyor. Pipeline’daki testleri nasıl yeniden düzenlersin?

## İpuçları

1. Yazım hatası kaçıncı dakikada yakalanmalı?
2. Hangi işler birbirini beklemek zorunda değil? Ne cache’lenebilir, ne bölünebilir?
3. İnsanlar kırmızıyı neden önemsemez? Süreyi kısaltmak bunu tek başına çözer mi?

## Kısa cevap

İki ayrı sorun var: yavaş geri bildirim ve kaybolan güven. ==Hızlı kontrolleri öne alır, kalanını paralel ve shard’lı çalıştırır, kararsız testleri sahibi ve son tarihi olan bir karantinaya alırım.== Hedefim PR’da on dakikanın altında cevap ve “kırmızı = gerçek hata” güveni.

## Cevap

### 1. Önce ölç

Hangi adım kaç dakika? Son 30 günde kaç kırmızı, kod değişmeden yeniden çalıştırınca yeşile döndü? Bu iki sayı nereden başlayacağını söyler.

### 2. Sırala, paralelle, cache’le

```yaml
name: ci
on: [pull_request]
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true            # eski commit'in işini durdur

jobs:
  static:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npm run type-check && npm run lint

  unit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npx vitest run

  e2e:
    needs: [static, unit]
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix: { shard: [1, 2, 3] }
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 24, cache: npm }
      - run: npm ci && npx playwright install --with-deps chromium
      - run: npm run build
      - run: npx playwright test --shard=${{ matrix.shard }}/3
      - uses: actions/upload-artifact@v7
        if: ${{ !cancelled() }}
        with: { name: playwright-${{ matrix.shard }}, path: playwright-report }
```

`static` ve `unit` birlikte başlar, pahalı E2E ikisi geçince çalışır. Action sürümlerini kopyalamadan önce güncel sürüme bak.

### 3. Doğru test, doğru zaman

- **Her PR:** tip, lint, unit, integration, kritik E2E.
- **Merge ya da gece:** bütün E2E, öbür tarayıcılar, mutation testing.
- **Monorepo:** yalnızca etkilenen paketler.

### 4. Güveni geri kazan

1. Kararsız testi işaretle ve engelleyici suite’ten çıkar.
2. Sahibi ve son tarihi olsun. Süre dolunca ya düzelir ya silinir.
3. Rapor ve trace’i artifact olarak yükle. Sebebi görmek için lokale çekmek gerekmesin.
4. Ana dalda zorunlu kontrol aç, kırmızıyla merge edilemesin.

==Kırmızı build yalnızca gerçek hata gösterdiğinde insanlar yeniden bakmaya başlar.==

### 5. İzle

p50 ve p95 pipeline süresi, kararsız test oranı. Bütçe koy, aşılınca iş aç.

## Aklında kalsın

- Hızlı olan önce, pahalı olan sonra.
- Cache, paralel job, shard.
- Karantina = sahip + son tarih.
- Hız ve güven ayrı sorunlardır.

## Tuzaklar

- Her teste retry ekleyip kararsızlığı gizlemek.
- Yavaş testi yerine bir şey koymadan silmek.
- Karantinayı unutulan testlerin mezarlığına çevirmek.

## Devamı sorulabilir

- Hangi testlerin her commit’te çalışacağına nasıl karar verirsin?
- Shard’lar dengesizse ne yaparsın?
