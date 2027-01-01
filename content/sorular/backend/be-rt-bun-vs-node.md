---
id: be-rt-bun-vs-node
baslik: NestJS API’sini “daha hızlı” diye Bun’a taşımayı nasıl değerlendirirsin?
soru_en: A teammate proposes moving your NestJS API and tooling from Node to Bun because it's much faster. How would you evaluate that and what would you recommend?
konu: backend
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 6
etiketler: ["bun","node","runtime","tooling"]
kaynaklar: ["ios:be-rt-bun-vs-node"]
ilgili: ["be-rt-node-modern-features","be-rt-vite-dev-vs-build"]
sahip: w5
---
## Soru

Ekip arkadaşın NestJS API’sini ve araçlarını “çok daha hızlı” diye Node’dan Bun’a taşımayı öneriyor. Nasıl değerlendirirsin, ne önerirsin?

## İpuçları

1. Bun tek bir şey değil. Hangi parçalarını üretim ortamına dokunmadan kullanabilirsin?
2. API’nin bir isteği süresinin çoğunu JavaScript çalıştırarak mı, veritabanını bekleyerek mi geçiriyor?
3. “Node ile büyük oranda uyumlu” cümlesinde seni ilgilendiren, uyumsuz kalan küçük bölümdür.

## Kısa cevap

Bun’ı parçalara ayırırım: paket yöneticisi ve test aracı düşük risklidir, üretimde runtime değiştirmek yüksek risklidir. ==Veritabanını bekleyen bir API’de runtime hızı çoğu zaman p95’i değiştirmez.== Önce araçlarda dener, runtime’a ancak kendi testlerim ve yük testim gerekçe verirse geçerim.

## Cevap

### Bun nedir?

Tek programda dört araç: runtime (V8 değil JavaScriptCore), paket yöneticisi, test aracı ve bundler. TypeScript’i doğrudan çalıştırır, Node API’lerinin çoğunu destekler.

### Parça parça risk

| Parça | Kazanç | Risk |
|---|---|---|
| `bun install` | CI’da kısa kurulum | Düşük: lockfile değişir |
| Script çalıştırma | Derleme adımı yok | Düşük |
| `bun test` | Hızlı başlangıç | Orta: Jest eklentilerin çalışmayabilir |
| Üretim runtime’ı | Duruma bağlı | Yüksek |

### Hız nerede işe yarar?

Bir istek 40 ms sürüyor ve 36 ms’si PostgreSQL beklemesiyse, JavaScript bölümünü iki kat hızlandırmak 2 ms kazandırır. “Hello world” ölçümü bunu göstermez. Kendi route’larını ölç.

### Üretimde kontrol listesi

Bun’ın uyumluluk sayfası eksikleri listeler. NestJS API’si için bakılacaklar:

- **İzleme:** APM ajanları `async_hooks` ve `inspector` gibi modüllere dayanır. Bun’da `AsyncLocalStorage` çalışır, `createHook` ise içi boştur.
- **Profil alma:** V8’e özgü CPU profili ve alışık olduğun araçlar yok ya da farklı.
- **Native eklentiler:** `bcrypt`, `sharp` gibi paketleri tek tek dene.
- **`cluster`:** Sabit portta süreçler arası yük paylaşımı yalnızca Linux’ta çalışır.
- **Decorator metadata:** Nest buna dayanır. Çalıştığını varsayma, testle göster.
- **Ekip:** İki runtime, iki ayrı hata kaynağıdır.

### Önerim

1. `bun install` ile CI süresini ölç. Kazanç anlamlıysa al.
2. Bütün test paketini iki runtime’da da çalıştır.
3. Hazırlık ortamında gerçek route’lara yük testi yap: p95, bellek, hata oranı.
4. Trace ve metriklerin geldiğini doğrula.
5. Geçersen küçük bir servisle başla, trafiği kademeli ver.

==Ortak kodda `Bun.serve` gibi özel API’leri kullanma; geri dönüş açık kalsın.==

Yeni ve küçük bir serviste, Node’a özgü bağımlılık yoksa karar daha kolaydır.

## Aklında kalsın

- Bun dört araçtır, ayrı ayrı benimsenir.
- I/O bekleyen API’de runtime hızı nadiren darboğazdır.
- Riskler: izleme, native eklenti, profil araçları.
- Ölç, kademeli geç, geri dönüşü koru.

## Tuzaklar

- “Hello world” ölçümüyle karar vermek.
- Denemeden Bun’a özgü API’lerle yeniden yazmak.

## Devamı sorulabilir

- Aynı testleri iki runtime’da CI’da nasıl çalıştırırsın?
- Hangi ölçüm sonucu seni geçişe ikna eder?
