---
id: be-spring-bean-scope
baslik: Bean scope’ları nelerdir? Bu singleton servis neden veri karıştırıyor?
soru_en: What bean scopes does Spring offer? Why does this singleton service mix up users, and what happens when you inject a prototype into a singleton?
konu: spring
zorluk: orta
onem: sart
tur: hata-bul
dakika: 5
etiketler: ["spring","bean-scope","singleton","prototype","concurrency"]
kaynaklar: ["sbe:be-spring-bean-scope"]
ilgili: ["be-spring-container","be-oop-patterns-creational","be-lang-references"]
sahip: w4
---
## Soru

Bu servis yük altında bazen bir kullanıcının raporunu başkasına gönderiyor. Neden? Sonra scope’ları say ve singleton’a prototype bean enjekte edince ne olduğunu anlat.

```java
@Service
class ReportService {
  private User currentUser;

  Report build(User user) {
    this.currentUser = user;
    var rows = loadRows();
    return new Report(currentUser.getName(), rows);
  }
}
```

## İpuçları

1. Varsayılan scope’ta bu sınıftan kaç nesne var?
2. Aynı anda gelen iki istek farklı thread’lerde çalışır. `currentUser` kimin?
3. Injection kaç kez yapılır? Prototype bean singleton’ın içinde yenilenir mi?

## Kısa cevap

Varsayılan scope singleton’dır, yani tüm istek thread’leri aynı nesneyi paylaşır. ==Singleton bean isteğe özel değişebilen alan tutmamalıdır.== Singleton’a enjekte edilen prototype bir kez verilir ve hep aynı kalır, her seferinde yenisi gerekiyorsa `ObjectProvider` kullanılır.

## Cevap

### Hata

İstek A `currentUser` alanına Ayşe’yi yazar. `loadRows()` sürerken istek B Ali’yi yazar. A’nın raporu Ali’nin adıyla döner. Çözüm alanı silip parametreyi kullanmaktır:

```java
Report build(User user) {
  var rows = loadRows(user.getId());
  return new Report(user.getName(), rows);
}
```

Local değişkenler her thread’in kendi stack’inde durduğu için karışmaz.

### Scope’lar

| Scope | Ömür |
|---|---|
| `singleton` | `ApplicationContext` başına bir nesne, varsayılan |
| `prototype` | Container’dan her istendiğinde yeni nesne |
| `request` | HTTP isteği |
| `session` | HTTP oturumu |
| `application` | `ServletContext` |
| `websocket` | WebSocket oturumu |

### Prototype, singleton içinde

Injection, singleton oluşturulurken bir kez yapılır. Prototype de o anda bir kez üretilir. Her çağrıda yenisini istiyorsan:

```java
@Service
class ReportFactory {
  private final ObjectProvider<ReportBuilder> builders;
  ReportFactory(ObjectProvider<ReportBuilder> builders) { this.builders = builders; }

  Report build() { return builders.getObject().withDefaults().build(); }
}
```

Diğer yollar `@Lookup` metodu ve scoped proxy’dir. `request` scope bir bean’i singleton’a enjekte ederken de scoped proxy gerekir, `@RequestScope` bunu kendisi ayarlar.

Spring prototype bean’i teslim ettikten sonra izlemez, `@PreDestroy` metodunu çağırmaz. Kaynağı sen kapatırsın.

### “Singleton bean thread-safe midir?”

Spring böyle bir garanti vermez. ==Bean’i stateless yazarsan thread-safe olur.== `final` bağımlılıklar sorun değildir, çünkü değişmezler.

## Aklında kalsın

- Varsayılan singleton, nesneyi tüm istekler paylaşır.
- İsteğe özel veri parametreyle taşınır.
- Prototype singleton içinde yenilenmez, `ObjectProvider` kullan.

## Tuzaklar

- Sorunu `synchronized` ile çözmek. Doğru çalışır ama istekleri sıraya dizer.

## Devamı sorulabilir

- Spring singleton’ı ile GoF Singleton pattern’i arasındaki fark nedir?
- Cache için tutulan bir `Map` alanı singleton’da nasıl güvenli olur?
