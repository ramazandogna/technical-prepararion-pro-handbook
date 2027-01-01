---
id: be-lang-modern
baslik: Java 8’den 25’e hangi yenilikler geldi, hangilerini kullanırsın?
soru_en: What are the most important changes from Java 8 to Java 25? Which ones have you used, and why?
konu: java
zorluk: orta
onem: sart
tur: kavram
dakika: 7
etiketler: ["java","record","sealed","pattern-matching","lts"]
kaynaklar: ["sbe:be-lang-modern"]
ilgili: ["be-conc-virtual-threads","be-lang-immutability","be-lang-functional"]
sahip: w4
---
## Soru

LTS sürümlerini sırala (8, 11, 17, 21, 25) ve her birinden günlük işi değiştiren bir iki özelliği anlat. `record`, `sealed` ve pattern matching birlikte ne sağlar?

## İpuçları

1. Tüm listeyi ezberleme. LTS’lere böl, her birinden iki şey seç.
2. Java 8’in büyük konusu fonksiyonel stildi. 17’nin konusu veri modelleme, 21’in konusu eşzamanlılık.
3. Bir tipin alt türlerini derleyici tam olarak bilseydi `switch` içinde `default` gerekir miydi?
4. Her özelliği “hangi kodu sildi?” sorusuyla anlat.

## Kısa cevap

Java 8 lambda ve stream’i, 17 record ve sealed tipleri, 21 virtual thread ve `switch` için pattern matching’i getirdi. Güncel LTS Java 25’tir. ==En büyük kazanç az kodla güvenli veri modeli: record alanları sabitler, sealed alt türleri sınırlar, switch eksik durumu derlemede yakalar.==

## Cevap

### LTS haritası

| LTS | Bu sürüme kadar gelenler |
|---|---|
| 8 | Lambda, stream, `Optional`, `java.time`, default metot |
| 11 | Modüller ve `List.of` (9), `var` (10), `HttpClient`, `isBlank`, `strip` |
| 17 | Switch expression (14), text block (15), record ve `instanceof` pattern (16), sealed (17) |
| 21 | Virtual thread, record pattern, `switch` için pattern matching, sequenced collections |
| 25 | `ScopedValue`, compact source file, module import, constructor’da `super` öncesi kod |

Java 27 (Eylül 2026) LTS değildir. Structured concurrency orada hâlâ preview.

Spring Boot 3 ve 4 en az Java 17 ister.

### Record

```java
public record OrderDto(Long id, BigDecimal total) {
  public OrderDto {                       // compact constructor
    if (total.signum() < 0) throw new IllegalArgumentException("total < 0");
  }
}
```

Alanlar final’dır, `equals`, `hashCode`, `toString` hazır gelir. Record başka sınıfı extend edemez ama interface implement eder. JPA entity olamaz: entity parametresiz constructor ve değişebilen alan ister. DTO ve projection için idealdir.

### Sealed ve switch

```java
sealed interface Shape permits Circle, Square {}
record Circle(double radius) implements Shape {}
record Square(double side) implements Shape {}

String describe(Shape s) {
  return switch (s) {
    case Circle c when c.radius() > 10 -> "büyük daire";
    case Circle c -> "daire";
    case Square(double side) -> "kare, kenar " + side;   // record pattern
  };                                                     // default yok
}
```

Yarın `Triangle` eklersen bu `switch` derlenmez. ==Unutulan durumu kullanıcı değil derleyici bulur.== TypeScript’teki discriminated union ve `never` denetiminin karşılığıdır.

Ok biçimi (`case X ->`) Java 14’te kalıcı oldu ve fall-through yapmaz. Eski `case X:` biçimi hâlâ geçerli, switch expression içinde değeri `yield` ile döndürür.

### Küçük ama her gün kullanılanlar

```java
var orders = new ArrayList<Order>();        // tip sağ taraftan belli

String sql = """
    SELECT * FROM orders
    WHERE status = 'PAID'
    """;

if (obj instanceof User u && u.isActive()) { send(u); }   // cast yok
```

### Mülakatta nasıl anlatırsın?

Liste sayma, bir geçişi anlat. Örnek kalıp: “Boot 3 için Java 17’ye geçtik, DTO’ları record yaptık, Lombok’a ihtiyacımız azaldı.” Yapmadığın geçişi yapmış gibi anlatma, “kendi projemde denedim” demek de yeterlidir.

## Aklında kalsın

- LTS sırası: 8, 11, 17, 21, 25.
- Record veri, sealed sınırlı hiyerarşi, switch tam kapsama.
- Virtual thread 21’de kalıcı oldu.
- Record JPA entity olmaz.

## Tuzaklar

- “`case X:` artık yok” demek.
- `var`’ı dinamik tip sanmak. Tip derlemede sabitlenir.

## Devamı sorulabilir

- Record içindeki `List` alanı record’u immutable olmaktan çıkarır mı?
- 17’den 21’e geçerken neyi test edersin?
