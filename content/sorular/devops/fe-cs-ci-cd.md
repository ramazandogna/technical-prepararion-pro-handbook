---
id: fe-cs-ci-cd
baslik: Frontend projesine CI/CD hattı kur: önizleme, dağıtım, geri dönüş
soru_en: How would you set up a CI/CD pipeline for a frontend project, from pull request to rollback?
konu: devops
zorluk: orta
onem: iyi
tur: tasarim
dakika: 7
etiketler: ["ci-cd","frontend","github-actions","pnpm","playwright","cdn"]
kaynaklar: ["sbe:fe-cs-ci-cd"]
ilgili: ["ops-cicd-pipeline-design","fe-cs-cache-http","fe-test-e2e","ops-config-secrets"]
sahip: w6
---
## Soru

Bir React ya da Vue projesi için CI/CD hattı kur. PR’da ne çalışır, üretime nasıl çıkar, bozuk sürümden nasıl dönersin? Backend hattından farkı ne?

## İpuçları

1. Review eden kişi değişikliği kendi bilgisayarında çalıştırmak zorunda mı?
2. Açık sekmede eski sürüm var, sen yeni dosyaları yükleyip eskileri sildin. Kullanıcı başka sayfaya geçince ne olur?
3. `VITE_API_URL` build sırasında mı, çalışırken mi okunur? “Bir kez build et” ilkesine etkisi ne?

## Kısa cevap

PR’da tip kontrolü, lint, test, build ve bundle boyutu çalışır, her PR’a önizleme adresi açılır. Dağıtımda önce hash’li dosyalar, en son HTML yüklenir. ==Geri dönüş, HTML’i önceki build’e çevirmektir; eski dosyalar bu yüzden silinmez.==

## Cevap

### PR hattı

```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v6     # sürümü package.json'daki packageManager'dan alır
      - uses: actions/setup-node@v7
        with: { node-version: 26, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm typecheck
      - run: pnpm lint
      - run: pnpm test --coverage
      - run: pnpm build
  e2e:
    needs: check
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v6
      - uses: actions/setup-node@v7
        with: { node-version: 26, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm exec playwright install --with-deps chromium
      - run: pnpm e2e
      - uses: actions/upload-artifact@v7
        if: failure()
        with: { name: playwright-report, path: playwright-report }
```

`pnpm/action-setup`, `setup-node`’dan **önce** gelmelidir. `cache: pnpm` seçeneği pnpm’in kurulu olmasını ister.

### Frontend’e özel kontroller

- **Bundle boyutu**: sınır koy (ör. size-limit), aşan PR uyarı alsın. 80 KB’lık tarih kütüphanesi review’da gözden kaçar, burada kaçmaz.
- **Önizleme dağıtımı**: her PR’a ayrı adres. Tasarımcı ve ürün ekibi de bakabilir.
- **Lighthouse ve axe**: performans ve erişilebilirlik gerilemesi. Ortak runner’da süre ölçümü dalgalıdır, katı eşik yerine eğilime bak.
- **E2E**: yalnız kritik akışlar (giriş, satın alma).

### Dağıtım sırası

```text
1. assets/app.9c1d.js yükle      eski app.3f9a.js duruyor
2. index.html'i değiştir         yeni ziyaretçi yeni dosyayı alır
3. eski dosyaları günlerce tut   açık sekmeler çalışmaya devam eder
```

Ters sırada HTML, henüz yüklenmemiş dosyayı ister ve sayfa boş açılır. Vercel ve Netlify gibi platformlar bunu sürüm bazında kendileri yapar.

### Ortam değişkeni sorunu

`VITE_` ve `NEXT_PUBLIC_` değerleri build sırasında koda gömülür. Aynı build’i staging’den üretime taşırsan staging adresi de taşınır. İki yol var:

- Her ortam için ayrı build al. Basittir, test edilen paket birebir aynı olmaz.
- Ayarı çalışırken oku: `/config.json` ya da sunucunun HTML’e yazdığı küçük bir nesne. Tek build her ortamda çalışır.

İki durumda da ==client bundle’a giren hiçbir değer gizli değildir.==

### Hız

Job’ları paralel çalıştır, cache kullan, monorepo’da Turborepo ya da Nx ile yalnız etkilenen paketleri test et. Hedef: PR geri bildirimi on dakikanın altında.

### Geri dönüş ve yayın

Önceki build’i yeniden işaret et, CDN’deki HTML’i temizle. Riskli özelliği feature flag ile kapalı çıkar, yüzde 5’ten başlat. Hata takibine sürüm etiketi gönder, yeni sürümde hata artarsa flag’i kapat.

## Aklında kalsın

- Önce hash’li dosya, sonra HTML.
- Eski dosyaları bir süre tut.
- Her PR’a önizleme.
- Build-time değişken pakete gömülür.

## Tuzaklar

- `npm install` ya da `--no-frozen-lockfile` ile CI’da farklı sürüm kurmak.
- Source map’i herkese açık yayınlayıp farkında olmamak. Hata takip servisine yükle, CDN’e koyma.

## Devamı sorulabilir

- Backend’in yeni API’si henüz çıkmadıysa frontend’i nasıl güvenle dağıtırsın?
- Kullanıcının açık sekmesindeki eski sürümü nasıl yenilersin?
