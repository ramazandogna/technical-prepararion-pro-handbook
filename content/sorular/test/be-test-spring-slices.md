---
id: be-test-spring-slices
baslik: @SpringBootTest, @WebMvcTest ve @DataJpaTest: hangisi ne zaman?
soru_en: What are the differences between @SpringBootTest, @WebMvcTest and @DataJpaTest, and when do you use each?
konu: test
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["spring","java","junit","testcontainers"]
kaynaklar: ["sbe:be-test-spring-slices"]
ilgili: ["be-test-testcontainers","be-test-junit-mockito","be-sec-filter-chain"]
sahip: w3
---
## Soru

Üç şeyi test edeceksin: geçersiz e-postada 400 dönmesi, yazdığın JPQL sorgusunun doğruluğu, siparişin uçtan uca oluşması. Hangi Spring test annotation’ı hangisine uyar, neden?

## İpuçları

1. Her annotation uygulamanın ne kadarını ayağa kaldırır? Süre buna bağlı.
2. 400 kararını kim verir: servis mi, web katmanı mı?
3. Sorguyu H2’de test etmek PostgreSQL’de çalışacağını kanıtlar mı?

## Kısa cevap

400 için `@WebMvcTest`, sorgu için gerçek veritabanına bağlanan `@DataJpaTest`, bütün akış için `@SpringBootTest`. ==Riski kapsayan en dar dilimi seç.== Testlerin süresini en çok, kaç farklı context açıldığı belirler.

## Cevap

### Ne yüklenir?

| | Yüklenen | Taklit edilen | Kanıtladığı |
|---|---|---|---|
| `@WebMvcTest` | Controller, advice, filter, JSON dönüşümü | Servisler (`@MockitoBean`) | HTTP sözleşmesi: yol, doğrulama, status |
| `@DataJpaTest` | Entity, repository, `EntityManager` | Yok | Sorgu ve eşleme |
| `@SpringBootTest` | Uygulamanın tamamı | Yalnızca dış servisler | Parçalar birlikte çalışıyor |

### Web katmanı

```java
@WebMvcTest(UserController.class)
class UserControllerTest {
  @Autowired MockMvc mvc;
  @MockitoBean UserService service;

  @Test
  @WithMockUser
  void returns400_whenEmailIsInvalid() throws Exception {
    mvc.perform(post("/api/v1/users").with(csrf())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email": "x"}
                """))
        .andExpect(status().isBadRequest());

    verifyNoInteractions(service);
  }
}
```

Spring Security varsa bu dilimde de devrededir. 400 beklerken 401 ya da 403 görürsen önce kullanıcıya ve CSRF’e bak.

### Veri katmanı

```java
@DataJpaTest
@Testcontainers
class OrderRepositoryTest {
  @Container @ServiceConnection
  static PostgreSQLContainer pg = new PostgreSQLContainer("postgres:18-alpine");

  @Autowired OrderRepository orders;
  @Autowired TestEntityManager em;

  @Test
  void findsOnlyPaidOrders() {
    em.persist(Order.paid("a"));
    em.persist(Order.pending("b"));
    em.flush();
    em.clear(); // persistence context'ten değil veritabanından okunsun

    assertThat(orders.findPaid()).extracting(Order::customer).containsExactly("a");
  }
}
```

Her test transaction içinde çalışır, sonunda geri alınır. Classpath’te H2 gibi gömülü bir veritabanı varsa `@DataJpaTest` kendi veritabanınla değiştirir. ==`@ServiceConnection` ile gelen Testcontainers veritabanı bunun dışındadır, yerinde kalır.== Testte sabit bir harici veritabanı kullanıyorsan `@AutoConfigureTestDatabase(replace = Replace.NONE)` yaz.

### Uçtan uca

```java
@SpringBootTest
@AutoConfigureMockMvc   // Boot 4'te MockMvc kendiliğinden gelmez
class OrderFlowIT { /* ... */ }
```

Gerçek HTTP portu gerekiyorsa `webEnvironment = RANDOM_PORT`. Bu modda sunucu ayrı thread ve transaction’da çalışır, testteki `@Transactional` onun yazdığını geri almaz.

### Süre: context cache

Spring aynı yapılandırmadaki context’i testler arasında yeniden kullanır. Her farklı `@MockitoBean` birleşimi, profil ya da property yeni context demektir. Ortak bir taban sınıf kullan, `@DirtiesContext`’ten kaçın.

### Sürüm notları

- `@MockBean` ve `@SpyBean`, Spring Boot 4’te kaldırıldı. Yerlerine `@MockitoBean` ve `@MockitoSpyBean`.
- Boot 4’te test desteği teknolojiye göre modüllere ayrıldı: `spring-boot-starter-webmvc-test`, `spring-boot-starter-security-test` gibi. Import yolları da değişti.

## Aklında kalsın

- Web sözleşmesi, sorgu, akış: üç risk, üç araç.
- Sorguyu production’daki veritabanında test et.
- Farklı mock birleşimi = yeni context = yavaş suite.
- `flush` ve `clear` olmadan repository testi yanıltabilir.

## Tuzaklar

- Her şeye `@SpringBootTest` koymak.
- Mock servisle `@WebMvcTest` yazıp iş kuralını test ettiğini sanmak.

## Devamı sorulabilir

- Context’in kaç kez açıldığını nasıl görürsün?
- Harici bir HTTP servisini bu testlerde nasıl taklit edersin?
