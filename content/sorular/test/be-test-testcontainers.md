---
id: be-test-testcontainers
baslik: H2 ile geçen test PostgreSQL’de neden patlar?
soru_en: Why is Testcontainers a better choice than H2 for integration tests, and what does it cost?
konu: test
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 6
etiketler: ["testcontainers","h2","postgresql","spring","docker"]
kaynaklar: ["sbe:be-test-testcontainers"]
ilgili: ["be-test-spring-slices","test-nestjs-testcontainers","be-data-migration"]
sahip: w3
---
## Soru

Repository testleri H2’de yeşil, uygulama production’daki PostgreSQL’de hata veriyor. Bu nasıl olur? Testcontainers bunu nasıl çözer, karşılığında ne ister?

## İpuçları

1. H2 başka bir veritabanıdır. PostgreSQL uyumluluk modu her şeyi kapsar mı?
2. `jsonb`, kısmi index, `ON CONFLICT`, kilit davranışı: hangisi H2’de aynı?
3. Gerçek PostgreSQL’i her test makinesinde, temiz hâliyle nasıl bulursun?

## Kısa cevap

H2’nin SQL lehçesi, tipleri ve kilit davranışı farklıdır; test başka bir veritabanını doğrular. ==Testcontainers, test sırasında Docker’da production ile aynı sürümde gerçek bir PostgreSQL açar.== Bedeli Docker gereksinimi ve birkaç saniyelik açılıştır, container paylaşılarak azalır.

## Cevap

### Nerede ayrışırlar?

- PostgreSQL’e özgü tip ve operatörler: `jsonb @> ...`, diziler, tam metin arama.
- Kısmi ve ifade index’leri, extension’lar.
- Kilitler ve izolasyon: `FOR UPDATE SKIP LOCKED`, deadlock.
- Constraint adları ve hata kodları. “E-posta kayıtlı” hatasını ada göre çeviriyorsan fark eder.
- Migration dosyaların H2’de hiç çalışmayabilir. O zaman testte şemayı Hibernate üretir ve migration test edilmemiş kalır.

### Kurulum

```java
import org.testcontainers.postgresql.PostgreSQLContainer; // Testcontainers 2

@TestConfiguration(proxyBeanMethods = false)
class ContainersConfig {

  @Bean
  @ServiceConnection // url, kullanıcı ve parolayı Spring'e bağlar
  PostgreSQLContainer postgres() {
    return new PostgreSQLContainer("postgres:18-alpine");
  }
}
```

```java
@SpringBootTest
@Import(ContainersConfig.class)
class OrderServiceIT {
  @Autowired OrderService service;
  @Autowired OrderRepository orders;

  @Test
  void storesOrderWithMetadata() {
    var id = service.create(new NewOrder("ayse", Map.of("kanal", "mobil")));
    assertThat(orders.findById(id).orElseThrow().metadata()).containsEntry("kanal", "mobil");
  }
}
```

Container bir bean olduğu için aynı context’i paylaşan testler aynı container’ı kullanır. Uygulama açılırken Flyway migration’ları çalışır, ==böylece her test koşusu migration’larını da sınar.==

Testcontainers 2’de sınıf `org.testcontainers.postgresql` paketine taşındı, generic parametre kalktı ve artifact adı `testcontainers-postgresql` oldu. 1.x’te `PostgreSQLContainer<?>` görürsün.

### Hızlandırma

- Test başına değil, koşu başına bir container.
- Testler arasında `TRUNCATE` ya da rollback.
- `withReuse(true)` lokalde container’ı koşular arasında açık tutar. CI’da kullanma.

Redis, Kafka ve RabbitMQ için de aynı yol geçerli.

### H2 ne zaman yeter?

Yalnızca taşınabilir, basit JPA sorguları olan küçük projede ya da Docker çalıştırılamayan ortamda. Kararı bilerek ver.

## Aklında kalsın

- Test ettiğin veritabanı, kullandığın veritabanı olsun.
- Container sürümünü production sürümüne eşitle.
- `@ServiceConnection` ayarı bağlar.
- Migration testin parçasıdır.

## Tuzaklar

- `postgres:latest` kullanmak. Test bir sabah sebepsiz kırılır.
- Her test sınıfında ayrı container açmak.

## Devamı sorulabilir

- CI’da Docker yoksa ne yaparsın?
- Büyük bir örnek veriyi teste nasıl hızlı yüklersin?
