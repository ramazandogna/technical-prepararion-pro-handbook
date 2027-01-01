---
id: be-jvm-jit-aot
baslik: JIT ve AOT derleme farkı nedir? Native image ne zaman mantıklı?
soru_en: What is the difference between JIT and AOT compilation in Java? When does a native image make sense?
konu: java
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 5
etiketler: ["java","jit","aot","graalvm","spring-boot"]
kaynaklar: ["sbe:be-jvm-jit-aot"]
ilgili: ["be-jvm-jdk-jre","lang-v8-pipeline","lang-compiler-vs-interpreter"]
sahip: w4
---
## Soru

`javac` ile JIT’in işini ayır. AOT derleme neyi kazandırır, neyden vazgeçirir? Spring Boot servisini GraalVM native image yapmayı ne zaman önerirsin?

## İpuçları

1. `javac` makine kodu üretir mi?
2. JIT’in elinde AOT’ta olmayan bir bilgi var: programın gerçekte nasıl çalıştığı.
3. Native image derlenirken tüm sınıfların bilinmesi gerekir. Reflection bu kuralı nasıl zorlar?

## Kısa cevap

`javac` kaynağı bytecode’a çevirir, JIT çalışma anında sık çalışan bytecode’u makine koduna derler. AOT makine kodunu çalıştırmadan önce üretir. ==AOT açılış süresi ve bellekte kazandırır, JIT uzun süre çalışan serviste genelde daha yüksek throughput verir.==

## Cevap

### JIT: tiered compilation

1. Interpreter kodu çalıştırır ve sayaç tutar.
2. **C1** sık çağrılan metodu hızlıca derler.
3. **C2** en sıcak metotları profil bilgisiyle ağır optimize eder: inlining, loop unrolling, escape analysis.

Bu yüzden Java servisi ilk dakikalarda daha yavaştır, buna warm-up denir. Benchmark’ı JMH ile yap, o ısınma turlarını ayırır.

Varsayım bozulursa (örneğin arayüzün tek implementasyonu varken ikincisi yüklendi) JVM kodu geri alır. Buna deoptimization denir.

### AOT: GraalVM native image

Uygulamayı tek bir çalıştırılabilir dosyaya çevirir.

| | JVM + JIT | Native image |
|---|---|---|
| Açılış | Saniyeler | Çok kısa |
| Bellek | Yüksek | Düşük |
| Tepe throughput | Genelde yüksek | Genelde daha düşük |
| Build süresi | Kısa | Uzun |
| Reflection, dynamic proxy | Serbest | Önceden bildirilmeli (hint) |

Spring Boot 3 ve sonrası bildirimlerin çoğunu build sırasında kendisi üretir. Kendi reflection kullanan kodun için `RuntimeHints` yazarsın.

### Aradaki yol: AOT cache

JVM’de kalıp açılışı hızlandırabilirsin. Deneme çalıştırmasında yüklenen sınıflar bir dosyaya kaydedilir, sonraki açılış oradan başlar. Spring Boot belgeleri Java 25 ve sonrası için bunu önerir:

```bash
java -Djarmode=tools -jar my-app.jar extract --destination application
cd application
java -XX:AOTCacheOutput=app.aot -Dspring.context.exit=onRefresh -jar my-app.jar
java -XX:AOTCache=app.aot -jar my-app.jar
```

Kod değişikliği ve hint gerekmez. Uygulama ya da Java sürümü değişince dosya yeniden üretilir.

### Seçim

- Uzun çalışan API: JVM, istersen AOT cache.
- Serverless, CLI, sık sıfıra inen container: native image.
- Takılınca hata ayıklamaya vaktin yoksa native image’a acele etme.

## Aklında kalsın

- `javac` bytecode, JIT makine kodu üretir.
- JIT profil bilgisini kullanır, AOT kullanamaz.
- Native image hızlı açılır, reflection’ı kısıtlar.
- AOT cache, JVM’den çıkmadan açılışı kısaltır.

## Tuzaklar

- Isınmamış JVM ile ölçüm yapıp karar vermek.

## Devamı sorulabilir

- Kubernetes’te yeni pod’a trafik vermeden önce neden ısındırma yaparsın?
- Escape analysis nedir?
