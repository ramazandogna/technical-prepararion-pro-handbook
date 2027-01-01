---
id: test-coverage-limits
baslik: “CI’da %90 coverage zorunlu olsun” iyi bir fikir mi?
soru_en: Our manager wants 90% coverage enforced in CI. Is that a good idea?
konu: test
zorluk: orta
onem: iyi
tur: tasarim
dakika: 4
etiketler: ["coverage","mutation-testing","vitest"]
kaynaklar: ["ios:test-coverage-limits"]
ilgili: ["test-pyramid-vs-trophy","test-ci-pipeline"]
sahip: w3
---
## Soru

Yöneticin CI’da %90 coverage zorunlu olsun istiyor. Ne cevap verirsin? Coverage neyi ölçer, neyi ölçmez, yerine ne önerirsin?

## İpuçları

1. Coverage hangi satırın **çalıştığını** ölçer. Sonucun denetlendiğini ölçer mi?
2. Hiç `expect` içermeyen bir test %100 verebilir mi?
3. Testlerin bir hatayı fark edip etmeyeceğini nasıl sınarsın? Kodu bilerek bozsan?

## Kısa cevap

Coverage test edilmemiş kodu bulmak için iyi, hedef olarak kötüdür. ==Çalışan satırı sayar, doğrulanan davranışı saymaz.== Genel %90 yerine “değişen kod testsiz gelmesin” kuralını ve kritik modülde mutation testing’i öneririm.

## Cevap

### Yanıltıcı bir %100

```ts
export function canRefund(daysSinceOrder: number, isVip: boolean) {
  return daysSinceOrder <= 14 || (isVip && daysSinceOrder <= 30)
}

it('coverage yükseltir', () => {
  canRefund(10, false)
  canRefund(20, true) // hiçbir expect yok
})
```

Satırlar çalıştı, rapor yeşil. `14`’ü `4` yapsan test yine geçer.

### Türler

- **Line / statement:** Satır çalıştı mı?
- **Branch:** Her `if`’in iki yanı da çalıştı mı? Daha çok şey söyler.
- **Function:** Fonksiyon çağrıldı mı?

Vitest’te varsayılan sağlayıcı `v8`, alternatifi `istanbul`.

### Katı hedef neden ters teper?

- İnsanlar sayıyı yükseltmek için getter test eder, zor dallar boş kalır.
- Son yüzde on çoğu zaman zor üretilen hata yollarıdır, karmaşık testler ya da dışlanan dosyalar doğurur.
- ==Ölçü hedefe dönüşünce ölçü olmaktan çıkar.==

### Yerine ne?

1. Raporu **boşluk bulmak** için oku: fiyat, yetki, hata yolları.
2. Gerilemeyi engelle. Değişen satırlar için eşik koy, toplam için düşmeyen bir taban:

```ts
// vitest.config.ts
export default defineConfig({
  test: {
    coverage: {
      thresholds: {
        branches: 70,                          // bugünkü değer, düşmesin
        'src/pricing/**': { branches: 95 },    // kritik modül
      },
    },
  },
})
```

3. Review’da sor: “Bu davranış bozulsa hangi test düşer?”
4. Kritik modülde **mutation testing** (Stryker): kodu küçük biçimlerde bozar (`<=` yerine `<`), testlerin düşüp düşmediğine bakar. Hayatta kalan mutant eksik assertion demektir. Yavaştır, gecelik ya da yalnızca değişen dosyada çalıştır.

### Yöneticiye cevap

“Amaç hatayı erken yakalamak. %90 bunu garanti etmez. Değişen kodda eşik, kritik modülde mutation skoru ve production’a kaçan hata sayısını izleyelim.”

## Aklında kalsın

- Coverage = çalıştı. Doğrulandı değil.
- Branch, line’dan bilgilidir.
- Genel hedef yerine gerilemeyen taban.
- Mutation testing assertion kalitesini ölçer.

## Tuzaklar

- “%95 coverage var, güvendeyiz” demek.
- Hedefi tutturmak için dosya dışlamak.

## Devamı sorulabilir

- Mutation testing’i CI’ı yavaşlatmadan nasıl eklersin?
- Coverage’ı düşük ama sağlam bir suite olabilir mi?
