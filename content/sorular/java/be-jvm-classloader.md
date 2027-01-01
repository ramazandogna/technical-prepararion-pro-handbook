---
id: be-jvm-classloader
baslik: ClassLoader nasıl çalışır, parent delegation neden var?
soru_en: How do class loaders work, and what is the parent delegation model?
konu: java
zorluk: orta
onem: iyi
tur: kavram
dakika: 5
etiketler: ["java","jvm","classloader","spring-boot"]
kaynaklar: ["sbe:be-jvm-classloader"]
ilgili: ["be-jvm-jdk-jre","be-lang-reflection"]
sahip: w4
---
## Soru

JVM bir sınıfı nereden ve ne zaman yükler? Parent delegation neyi önler? `ClassNotFoundException` ile `NoClassDefFoundError` arasındaki fark nedir?

## İpuçları

1. Üç yerleşik loader var. Biri çekirdek sınıfları, biri senin kodunu yükler.
2. Kendi `java.lang.String` sınıfını yazıp classpath’e koysan ne olmalı?
3. Biri “ada göre aradım, yok”, diğeri “derlerken vardı, şimdi yok” der.

## Kısa cevap

ClassLoader, sınıfı ilk kullanıldığında belleğe yükler. ==Parent delegation’da loader önce üst loader’a sorar, o bulamazsa kendisi yükler;== böylece çekirdek sınıfların yerine sahtesi geçemez. Sıra Bootstrap, Platform, Application’dır.

## Cevap

### Hiyerarşi

```text
Bootstrap      java.base ve çekirdek modüller
   ▲
Platform       diğer JDK modülleri (Java 9 öncesi: Extension)
   ▲
Application    senin classpath’in
```

İstek aşağıdan gelir, arama yukarıdan başlar.

```java
System.out.println(String.class.getClassLoader());      // null: Bootstrap
System.out.println(MyService.class.getClassLoader());   // ...AppClassLoader
```

Java 9’daki modül sistemiyle Extension loader yerini Platform loader’a bıraktı, `lib/ext` klasörü kalktı.

### Sınıfın kimliği

==JVM için bir sınıf, adı ve onu yükleyen loader ile tanınır.== Aynı `.class` iki loader’dan yüklenirse iki ayrı tiptir. “`X cannot be cast to X`” gibi görünen tuhaf `ClassCastException` bundan çıkar. Uygulama sunucularında ve hot reload’da görülür.

Spring Boot DevTools bunu bilerek kullanır: bağımlılıklar “base” loader’da kalır, senin kodun “restart” loader’da yeniden yüklenir. Yeniden başlatma bu yüzden hızlıdır.

### İki hata

| | Ne zaman | Tipik neden |
|---|---|---|
| `ClassNotFoundException` | `Class.forName("...")` gibi ada göre yüklemede | Sürücü ya da bağımlılık eksik |
| `NoClassDefFoundError` | Derlemede olan sınıf çalışırken yüklenemedi | Eksik jar, sürüm çakışması ya da static blokta hata |

İkincisinde log’un yukarısına bak. Static blok patladıysa ilk hata `ExceptionInInitializerError` olur, sonraki kullanımlar `NoClassDefFoundError` verir.

```bash
java -verbose:class -jar app.jar | grep MyService   # hangi jar’dan yüklendi?
```

## Aklında kalsın

- Yükleme lazy’dir, ilk kullanımda olur.
- Önce üst loader’a sorulur.
- Sınıf kimliği = ad + loader.

## Tuzaklar

- Java 9+ için hâlâ Extension ClassLoader demek.

## Devamı sorulabilir

- Tomcat neden web uygulamalarında kendi loader’ını kullanır?
- ClassLoader sızıntısı Metaspace’i nasıl doldurur?
