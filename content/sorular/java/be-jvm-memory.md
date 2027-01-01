---
id: be-jvm-memory
baslik: JVM bellek alanları nelerdir ve hangi veri nerede durur?
soru_en: Walk me through the JVM memory areas. Where do objects, local variables, static fields and class metadata live?
konu: java
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["java","jvm","heap","stack","metaspace"]
kaynaklar: ["sbe:be-jvm-memory"]
ilgili: ["be-jvm-gc","be-jvm-pass-by-value","be-conc-jmm","os-stack-vs-heap"]
sahip: w4
---
## Soru

Heap, stack, metaspace, PC register ve native method stack ne tutar? Aşağıdaki kodda `id`, `user`, `User` nesnesi, `age` alanı ve `counter` nerede durur?

```java
class User { int age; }

class UserService {
  static int counter = 0;

  void create(int id) {
    User user = new User();
    user.age = 30;
    counter++;
  }
}
```

## İpuçları

1. Alanları ikiye ayır: her thread’e özel olanlar ve paylaşılanlar.
2. `new` ile oluşan her şey tek bir yerde durur. Bir nesnenin `int` alanı nesneden ayrı yaşayabilir mi?
3. `user` bir nesne değil, nesneyi gösteren bir referanstır.
4. Java 8’de PermGen kalktı. Sınıf metadata’sı ve static alanlar aynı yere mi gitti?

## Kısa cevap

Heap paylaşılır, nesneleri tutar ve GC tarafından temizlenir. Stack her thread’e özeldir, metot çağrılarını, local değişkenleri ve referansları tutar. ==Nesneler ve alanları heap’te, onları gösteren local referanslar stack’te durur;== sınıf metadata’sı ise Metaspace’tedir.

## Cevap

### Alanlar

| Alan | Kime ait | Ne tutar | Dolarsa |
|---|---|---|---|
| Heap | Tüm thread’ler | Nesneler, diziler, static alanlar | `OutOfMemoryError: Java heap space` |
| Stack | Tek thread | Metot frame’leri, local değişkenler, referanslar | `StackOverflowError` |
| Metaspace | Tüm thread’ler | Sınıf metadata’sı (native bellekte) | `OutOfMemoryError: Metaspace` |
| PC register | Tek thread | Yürütülen bytecode adresi | |
| Native method stack | Tek thread | JNI ile çağrılan native kodun frame’leri | `StackOverflowError` |

### Sorudaki kod

- `id` ve `user` referansı **stack**’te. Metot bitince frame ile birlikte silinirler.
- `User` nesnesi **heap**’te. `age` primitive olsa da nesnenin parçası olduğu için onunla birlikte heap’te durur.
- `counter` da **heap**’te, `UserService` sınıfının `Class` nesnesiyle birlikte. Java 8’den beri static alanlar Metaspace’te değildir.

“Primitive’ler stack’te durur” cümlesi yalnızca local primitive’ler için doğru.

### Bu ayrım ne işe yarar?

- Local değişkenleri başka thread göremez, bu yüzden senkronizasyon istemezler. ==Race condition paylaşılan heap nesnelerinde çıkar.==
- Çok derin recursion stack’i, sınırsız büyüyen bir cache heap’i, sürekli sınıf üreten bir proxy sızıntısı Metaspace’i doldurur.

### Ayarlar ve container

```bash
java -Xms512m -Xmx512m -jar app.jar          # heap alt ve üst sınırı
java -Xss512k -jar app.jar                   # thread başına stack
java -XX:MaxMetaspaceSize=256m -jar app.jar
java -XX:MaxRAMPercentage=75 -jar app.jar    # heap = container belleğinin %75’i
```

JVM container’ın cgroup limitini okur. Kubernetes’te pod sürekli `OOMKilled` oluyorsa neden çoğu zaman heap dışındaki bellektir: metaspace, thread stack’leri, JIT code cache, direct buffer’lar. Bu yüzden `-Xmx` değerini container limitine eşitleme, heap dışına pay bırak.

## Aklında kalsın

- Heap paylaşılır, stack thread’e özeldir.
- Nesnenin primitive alanı da heap’tedir.
- Static alanlar heap’te, sınıf metadata’sı Metaspace’te.
- Container limiti heap’ten büyük olmalı.

## Tuzaklar

- `OOMKilled` ile `OutOfMemoryError`’ı karıştırmak. İlkinde süreci kernel öldürür, ikincisinde JVM exception fırlatır.
- PermGen’den hâlâ varmış gibi söz etmek.

## Devamı sorulabilir

- Heap dump’ı nasıl alır, nasıl okursun?
- Escape analysis bir nesneyi heap’e hiç koymadan nasıl kurtarır?
