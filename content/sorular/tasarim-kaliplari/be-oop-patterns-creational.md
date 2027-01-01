---
id: be-oop-patterns-creational
baslik: Thread-safe singleton yaz, creational pattern’leri nerede kullandığını anlat
soru_en: Write a thread-safe lazy singleton. Then explain Singleton, Factory Method, Abstract Factory, Builder and Prototype with real uses.
konu: tasarim-kaliplari
zorluk: orta
onem: iyi
tur: kod
dakika: 7
etiketler: ["design-patterns","singleton","factory","builder","java"]
kaynaklar: ["sbe:be-oop-patterns-creational"]
ilgili: ["be-spring-bean-scope","be-oop-patterns-structural","be-conc-sync-volatile"]
sahip: w4
---
## Soru

Java’da thread-safe ve lazy bir singleton yaz. Sonra beş creational pattern’i (Singleton, Factory Method, Abstract Factory, Builder, Prototype) birer gerçek kullanımla anlat.

## İpuçları

1. `if (instance == null) instance = new X()` iki thread’de ne yapar?
2. JVM bir sınıfı yalnız ilk kullanımda ve tek kez ilklendirir. Bunu kilit yerine kullanabilir misin?
3. Sekiz parametreli constructor’ı okunur yapan pattern hangisi?

## Kısa cevap

En temiz lazy singleton holder idiom’dur: iç sınıf ilk kullanımda, JVM garantisiyle tek kez ilklenir. ==Creational pattern’ler nesnenin nasıl üretildiğini onu kullanan koddan ayırır.== Spring projesinde singleton’ı elle yazmam, bean scope’una bırakırım.

## Cevap

### Singleton

```java
public final class Config {
  private Config() {}
  private static class Holder { static final Config INSTANCE = new Config(); }
  public static Config get() { return Holder.INSTANCE; }
}

// Lazy gerekmiyorsa en kısası; reflection ve serialization’a karşı da güvenli
public enum IdGenerator {
  INSTANCE;
  private final AtomicLong seq = new AtomicLong();
  public long next() { return seq.incrementAndGet(); }
}
```

Singleton global durumdur: bağımlılığı gizler ve testleri birbirine bağlar.

**Spring singleton’ı farklıdır.** GoF Singleton’da sınıfın tek nesnesi vardır. Spring’de her `ApplicationContext` ve bean tanımı için bir nesne vardır, aynı sınıftan iki ayrı bean tanımlayabilirsin. İkisinde de isteğe özel değişebilen alan tutma.

### Factory Method

Hangi sınıfın üretileceğine çağıran değil metot karar verir:

```java
static PaymentProvider of(String method) {
  return switch (method) {
    case "card"   -> new StripeProvider();
    case "iyzico" -> new IyzicoProvider();
    default -> throw new IllegalArgumentException(method);
  };
}
```

Bu basit biçime static factory denir. GoF tanımında üretim metodunu alt sınıf override eder. Tanıdık örnekler: `LoggerFactory.getLogger`, `List.of`.

### Abstract Factory

Birbirine uyması gereken nesne ailesi üretir. Örnek: AWS için storage ve queue, GCP için storage ve queue. Aileleri karıştırmak mümkün olmaz.

### Builder

```java
Order order = Order.builder().customerId(42L).currency("JPY").build();
```

Çok sayıda opsiyonel alanı okunur kılar. Zorunlu alanları `build()` içinde denetle. Lombok `@Builder` kodu üretir.

### Prototype

Var olan nesneyi kopyalar. `Object.clone()` **shallow** kopyadır, içteki liste ortak kalır. Copy constructor ya da record daha güvenlidir:

```java
Order(Order other) {
  this.customerId = other.customerId;
  this.items = new ArrayList<>(other.items);  // liste ayrıldı, elemanlar hâlâ ortak
}
```

## Aklında kalsın

- Holder ya da enum ile singleton.
- Spring’de singleton’ı container yönetir.
- Builder çok alan, Factory tip seçimi, Abstract Factory uyumlu aile için.
- `clone()` shallow kopyadır.

## Tuzaklar

- Double-checked locking’te `volatile`’ı unutmak.
- “Singleton GC tarafından özel olarak korunur” demek. Static alandan ulaşıldığı için yaşar.

## Devamı sorulabilir

- Record’da builder’a hâlâ ne zaman ihtiyaç duyarsın?
- Shallow ve deep copy farkını JavaScript’te nasıl gösterirsin?
