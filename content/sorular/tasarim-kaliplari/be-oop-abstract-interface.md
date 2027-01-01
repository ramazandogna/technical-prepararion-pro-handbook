---
id: be-oop-abstract-interface
baslik: Abstract class ile interface farkı nedir, hangisini ne zaman seçersin?
soru_en: What is the difference between an abstract class and an interface since Java 8, and how do you choose?
konu: tasarim-kaliplari
zorluk: kolay
onem: sart
tur: karsilastirma
dakika: 4
etiketler: ["oop","java","interface","abstract-class"]
kaynaklar: ["sbe:be-oop-abstract-interface"]
ilgili: ["be-oop-solid","be-oop-patterns-behavioral","be-oop-composition"]
sahip: w4
---
## Soru

Java 8’den beri interface’ler de gövdeli metot içerebiliyor. O halde abstract class’a neden hâlâ ihtiyaç var? İki interface aynı default metodu tanımlarsa ne olur?

## İpuçları

1. Gövdeli metot farkı kapandı. Hangi fark kapanmadı? Alanları düşün.
2. Bir sınıf kaç sınıfı extend, kaç interface’i implement edebilir?
3. `Collection.stream()` Java 8’de eklendi. Eski implementasyonlar neden kırılmadı?

## Kısa cevap

Interface bir yeteneği tanımlar, instance alanı tutmaz ve sınıf birden çoğunu uygulayabilir. ==Abstract class ortak durum (alan, constructor) ve ortak kod paylaşan yakın akraba sınıflar içindir,== ama yalnızca biri extend edilebilir. Varsayılan seçimim interface’tir.

## Cevap

### Karşılaştırma

| | Interface | Abstract class |
|---|---|---|
| Instance alanı | Yok, yalnız `public static final` sabit | Var |
| Constructor | Yok | Var |
| Kaç tane | Birden çok | Bir |
| Gövdeli metot | `default`, `static`, `private` (Java 9+) | Her türlü |
| Anlattığı | Ne yapabilir | Ne olduğu |

### İkisi birlikte

```java
interface ReportExporter { byte[] export(Report report); }

abstract class TemplateExporter implements ReportExporter {
  private final Clock clock;                       // durum: interface’te olmaz
  protected TemplateExporter(Clock clock) { this.clock = clock; }

  @Override public final byte[] export(Report r) { // sabit iskelet
    return render(r, LocalDate.now(clock));
  }
  protected abstract byte[] render(Report r, LocalDate date);
}
```

Dışarıya interface ver, ortak kodu içeride abstract class ile paylaş. Bu iskelet Template Method pattern’idir.

### Default metot neden geldi?

==Yayınlanmış bir interface’e, onu uygulayan sınıfları kırmadan yeni metot eklemek için.== `Collection.stream()` böyle eklendi. Amaç çoklu kalıtım değildi.

İki interface aynı default metodu verirse derleyici seçim yapmaz, sen override edersin:

```java
interface A { default String hi() { return "A"; } }
interface B { default String hi() { return "B"; } }

class C implements A, B {
  @Override public String hi() { return A.super.hi(); }
}
```

### Spring’de her servise interface gerekir mi?

Hayır. Spring Boot sınıftan türeyen proxy (CGLIB) kullanır, interface şart değildir. Birden çok implementasyon varsa ya da modül sınırı çiziyorsan interface yaz. Tek implementasyonlu `UserService` ve `UserServiceImpl` ikilisi çoğu zaman yalnızca dosya sayısını artırır.

## Aklında kalsın

- Ortak durum varsa abstract class, yetenek varsa interface.
- Default metot geriye uyumluluk içindir.
- Çakışan default metodu sınıf çözer: `A.super.hi()`.

## Tuzaklar

- “Interface’te gövdeli metot olmaz” demek. Java 8’den beri olur.

## Devamı sorulabilir

- `sealed interface` ile `abstract class` arasında nasıl seçersin?
- Functional interface nedir?
