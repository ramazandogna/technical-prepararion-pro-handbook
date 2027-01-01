---
id: be-jvm-jdk-jre
baslik: JDK, JRE ve JVM farkı nedir? Bir .java dosyası çalışana kadar ne olur?
soru_en: What is the difference between the JDK, the JRE and the JVM? What happens between writing a .java file and running it?
konu: java
zorluk: kolay
onem: sart
tur: kavram
dakika: 4
etiketler: ["java","jvm","jdk","bytecode"]
kaynaklar: ["sbe:be-jvm-jdk-jre"]
ilgili: ["be-jvm-classloader","be-jvm-jit-aot","lang-compiler-vs-interpreter"]
sahip: w4
---
## Soru

JDK, JRE ve JVM arasındaki farkı açıkla. Sonra `HelloWorld.java` dosyasının ekrana yazı basana kadar geçtiği adımları sırayla anlat.

## İpuçları

1. Üç kavram iç içe geçen kutular gibidir. En içteki hangisi?
2. `javac` ile `java` komutları farklı işler yapar. Hangisi `.class` üretir?
3. `.class` dosyası makine kodu değildir. Onu kim okur?
4. Yükleme, doğrulama, ilklendirme, yorumlama ve sıcak kodun derlenmesi: sırayı kur.

## Kısa cevap

JVM bytecode’u çalıştıran sanal makinedir. JRE buna standart kütüphaneleri ekler, JDK ise `javac`, `jshell`, `jcmd` gibi geliştirme araçlarını. ==Kaynak kod önce bytecode olur, JVM onu yükler, yorumlar ve sık çalışan kısmını makine koduna derler.==

## Cevap

### Üç kutu

```text
JDK = JRE + geliştirme araçları (javac, jar, jdb, jshell, jcmd)
JRE = JVM + standart kütüphaneler (java.base, java.sql ...)
JVM = bytecode çalıştıran motor (class loader, interpreter, JIT, GC)
```

Oracle, Java 11’den beri ayrı bir JRE dağıtmıyor. Bazı dağıtımlar hâlâ JRE paketi sunar. Küçük bir Docker imajı istiyorsan `jlink` ile yalnız gereken modülleri içeren bir runtime üretebilirsin.

### Koddan çalışmaya

1. **`javac`** kaynağı platformdan bağımsız bytecode’a (`.class`) derler.
2. **ClassLoader** sınıfı ilk ihtiyaç anında belleğe yükler.
3. **Linking** üç adımdır: verify bytecode’un geçerli olduğunu denetler, prepare static alanlara varsayılan değer verir, resolve sembolik adları gerçek referanslara bağlar.
4. **Initialization** static alan atamalarını ve static blokları çalıştırır.
5. **Execution engine** kodu önce yorumlar. Sık çağrılan (hot) metotları JIT derleyicisi makine koduna çevirir.

```bash
javac HelloWorld.java   # HelloWorld.class üretir
java HelloWorld         # JVM açılır, sınıf yüklenir, main çalışır
java HelloWorld.java    # Java 11+: tek dosyayı bellekte derleyip çalıştırır

jlink --add-modules java.base,java.sql --output custom-runtime
```

**JAR**, birden çok `.class` ve kaynak dosyayı taşıyan zip biçimidir. Spring Boot’un fat jar’ı bağımlılıkları da içine koyar, bu yüzden `java -jar app.jar` yeter.

### İlklendirme sırası

Mülakatta çoğu zaman çıktı sorusu olarak gelir:

```java
class Parent {
  static { System.out.println("1 parent static"); }
  { System.out.println("3 parent instance"); }
  Parent() { System.out.println("4 parent constructor"); }
}
class Child extends Parent {
  static { System.out.println("2 child static"); }
  { System.out.println("5 child instance"); }
  Child() { System.out.println("6 child constructor"); }
}
// new Child(): 1 2 3 4 5 6
// ikinci new Child(): 3 4 5 6
```

Static alan atamaları ve static bloklar **yazıldıkları sırayla** çalışır. “Önce bloklar, sonra alanlar” diye bir kural yok. Static kısım sınıf ilk kullanıldığında bir kez, instance kısmı her `new` çağrısında çalışır.

## Aklında kalsın

- JDK geliştirir, JRE çalıştırır, JVM yürütür.
- `javac` bytecode üretir, makine kodunu çalışma anında JIT üretir.
- Static ilklendirme bir kez olur ve üst sınıftan başlar.

## Tuzaklar

- “Java yorumlanan bir dildir” deyip JIT’i atlamak.
- JVM’i platformdan bağımsız sanmak. Bağımsız olan bytecode’dur, her işletim sisteminin JVM’i ayrıdır.

## Devamı sorulabilir

- Java 17 ile derlenen bir sınıfı Java 11’de çalıştırırsan ne olur? (`UnsupportedClassVersionError`)
- Spring Boot fat jar içindeki bağımlılıklar nasıl yüklenir?
