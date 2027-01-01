---
id: be-spring-why
baslik: Spring ile Spring Boot arasındaki fark nedir?
soru_en: Why does the Spring Framework exist, and what does Spring Boot add on top of it?
konu: spring
zorluk: kolay
onem: iyi
tur: karsilastirma
dakika: 4
etiketler: ["spring","spring-boot","java"]
kaynaklar: ["sbe:be-spring-why"]
ilgili: ["be-spring-autoconfig","be-spring-di","be-jvm-why-java"]
sahip: w4
---
## Soru

Spring Framework hangi sorunu çözer? Spring Boot ona ne ekler? Boot 3’ten 4’e geçen bir projede seni neler bekler?

## İpuçları

1. Biri nesneleri bağlar, diğeri kurulumu kısaltır.
2. Boot’suz bir web uygulamasında neleri elle ayarlardın?
3. “Boot sihir” diyen birine, neyin neden açıldığını nasıl gösterirsin?

## Kısa cevap

Spring; dependency injection, AOP, transaction yönetimi, veri erişimi ve web desteği veren framework’tür. ==Spring Boot onun yerine geçmez, üstüne hazır varsayılanlar koyar:== auto-configuration, starter’lar, gömülü sunucu ve Actuator.

## Cevap

### Spring Framework

Nesneleri kurar, birbirine bağlar ve ortak işleri (transaction, güvenlik) iş kodundan ayırır. Transaction açma, kapama ve geri alma kodunu her metoda yazmak yerine `@Transactional` eklersin.

### Spring Boot ne ekler?

| Elle yapılan | Boot ile |
|---|---|
| Uyumlu kütüphane sürümlerini bulmak | Starter bağımlılığı |
| `DispatcherServlet`, Jackson, `DataSource` tanımlamak | Auto-configuration |
| WAR paketini harici Tomcat’e kurmak | Gömülü sunucu, `java -jar app.jar` |
| Sağlık ve metrik endpoint’i yazmak | Actuator |

```java
@SpringBootApplication
public class App {
  public static void main(String[] args) { SpringApplication.run(App.class, args); }
}
```

### Sihir değil

Classpath’te ne olduğuna ve senin hangi bean’leri tanımladığına bakarak karar verir. Kararı görmek için `--debug` ile başlat ya da Actuator’ın `/actuator/conditions` endpoint’ine bak. ==Kendi bean’ini tanımladığında varsayılan çoğu zaman geri çekilir.==

### Sürümler

- **Boot 3:** en az Java 17. `javax.*` paketleri `jakarta.*` oldu.
- **Boot 4:** Spring Framework 7 ve Jakarta EE 11 tabanlı, yine en az Java 17.
  - `spring-boot-starter-web`, `spring-boot-starter-webmvc` adını aldı. Eski ad deprecated.
  - Varsayılan JSON kütüphanesi Jackson 3, paketi `tools.jackson`.
  - Gömülü sunucu Tomcat ya da Jetty. Undertow desteği kalktı.
  - `@MockBean` yerine `@MockitoBean`.

## Aklında kalsın

- Spring temel, Boot hızlı kurulum.
- Starter bağımlılığı, auto-configuration bean’leri getirir.
- Varsayılanı kendi bean’inle değiştirirsin.

## Tuzaklar

- “Spring Boot, Spring’in yeni sürümüdür” demek.

## Devamı sorulabilir

- NestJS’i Spring’e benzeten nedir?
- Boot 3’ten 4’e geçişte ilk neyi test edersin?
