---
id: db-n-plus-one-prisma
baslik: N+1 sorgu problemi nedir? Prisma ve JPA’da nasıl bulur ve çözersin?
soru_en: This endpoint gets slower as the number of posts grows. What is the N+1 problem, how do you fix it in Prisma and JPA, and how do you catch it before production?
konu: veritabani
zorluk: orta
onem: sart
tur: hata-bul
dakika: 9
etiketler: ["n-plus-one","orm","prisma","jpa","hibernate","performans"]
kaynaklar: ["ios:db-n-plus-one-prisma","sbe:be-data-n-plus-one"]
ilgili: ["be-data-lazy-eager","db-connection-pooling","be-api-batching","db-explain-analyze"]
sahip: w5
---
## Soru

Bu endpoint yazı sayısı arttıkça yavaşlıyor. Sorun ne, nasıl düzeltirsin, üretime çıkmadan nasıl yakalarsın?

```ts
const posts = await prisma.post.findMany({ where: { published: true }, take: 50 })
const result = await Promise.all(
  posts.map(async (p) => ({
    ...p,
    author: await prisma.user.findUnique({ where: { id: p.authorId } }),
    commentCount: await prisma.comment.count({ where: { postId: p.id } }),
  })),
)
```

JPA’da aynı sorun nasıl görünür? `JOIN FETCH` ile `@EntityGraph` arasındaki fark ne?

## İpuçları

1. 50 yazı için veritabanına kaç çağrı yazılmış, say.
2. `Promise.all` çağrıları aynı anda başlatır. Sayılarını azaltır mı? Bağlantı havuzuna ne olur?
3. ORM’e ilişkiyi baştan söylersen verileri toplu alabilir. Prisma’da `include`, JPA’da `JOIN FETCH`.
4. Her istek için kaç SQL çalıştığını test içinde sayarsan sorun geri gelince yakalarsın.

## Kısa cevap

Bir sorguyla N kayıt alıp her kayıt için ayrı sorgu atmaktır; süre kayıt sayısıyla doğru orantılı büyür. ==`Promise.all` sorgu sayısını azaltmaz, hepsini aynı anda havuza yığar.== İlişkiyi ana sorguda ya da toplu `IN (...)` sorgusuyla yükler, istek başına sorgu sayısını testle sınırlarım.

## Cevap

### Say

Kodda 1 liste sorgusu ve yazı başına 2 çağrı var: 50 yazı için 101 çağrı. Prisma 7’ye kadarki istemci aynı tick içindeki `findUnique` çağrılarını tek sorguda toplar, yani yazarlar topluca gelir. `count` çağrıları toplanmaz ve 50 sorgu olarak kalır. Sayı yine N ile büyür.

### Prisma’da çözüm

```ts
const posts = await prisma.post.findMany({
  where: { published: true },
  take: 50,
  include: {
    author: { select: { id: true, name: true } },
    _count: { select: { comments: true } },
  },
})
```

Artık sorgu sayısı N’den bağımsızdır. Prisma ilişkiyi ya ayrı bir `IN (...)` sorgusuyla ya da veritabanında join ile yükler.

Bu yazım Prisma 7 ve öncesi içindir. Prisma 8 baştan yazıldı ve sorgular farklı görünür, fikir aynıdır:

```ts
// Prisma 8
const posts = await db.orm.public.Post
  .where((p) => p.published.eq(true))
  .include('author')
  .include('comments', (c) => c.count())   // satırları değil, sayısını getirir
  .limit(50)
  .all()
```

### JPA’da aynı sorun

![N+1 sorgu senaryosu ve SQL çıktısı](img/36-be-n-plus-one.gif)

```java
List<User> users = userRepository.findAll();   // 1 sorgu
users.forEach(u -> u.getOrders().size());      // N sorgu
```

Dört çözüm:

```java
// 1. Fetch join: sorguda açıkça yazılır
@Query("select u from User u left join fetch u.orders where u.active = true")
List<User> findActiveWithOrders();

// 2. Entity graph: aynı yükleme, türetilmiş sorguya annotation ile eklenir
@EntityGraph(attributePaths = "orders")
List<User> findByActiveTrue();

// 3. DTO projection: yalnızca ekrana gerekenler
@Query("select new com.acme.UserRow(u.id, u.email, count(o)) " +
       "from User u left join u.orders o group by u.id, u.email")
List<UserRow> findRows();
```

```text
# 4. Toplu yükleme: N sorgu yerine N/100 adet IN (...) sorgusu
spring.jpa.properties.hibernate.default_batch_fetch_size=100
```

`JOIN FETCH` sorgunun içindedir ve koşullarla birleşir. `@EntityGraph` sorguyu değiştirmeden neyin yükleneceğini söyler. Ürettikleri SQL benzerdir. Hibernate 6’dan beri `distinct` yazmana gerek yok, tekrarlanan ana kayıtlar kendiliğinden elenir.

### Sayfalama tuzağı

`@OneToMany` koleksiyonunu fetch join ile çekip `Pageable` verirsen satır sayısı ana kayıt sayısından farklıdır.

- **Hibernate 7.3 ve öncesi:** `LIMIT` SQL’e yazılamaz. ==Bütün satırlar belleğe alınır, sayfalama orada yapılır.== Logda `HHH90003004` uyarısı görünür. `@EntityGraph` için de geçerlidir.
- **Hibernate 7.4 ve sonrası (Spring Boot 4.2):** Sınır SQL alt sorgusuna yazılır, yani çoğu veritabanında güvenlidir.

Eski sürümde çözüm iki adımdır: önce id’leri sayfala, sonra o id’ler için fetch join yap. `hibernate.query.fail_on_pagination_over_collection_fetch=true` ile sessiz bellek sayfalaması hataya dönüşür.

İki `List` koleksiyonunu aynı anda fetch join yapmak `MultipleBagFetchException` verir. `Set` hatayı giderir, ama satırlar çarpılır: 10 sipariş ve 10 adres 100 satır olur. Ayrı sorgu ya da toplu yükleme daha iyidir.

### GraphQL’de

Her resolver tek kayıt için çalıştığı için N+1 kendiliğinden oluşur. DataLoader aynı tick’teki id’leri toplayıp tek sorgu atar.

### Erken yakala

- Geliştirmede SQL’i göster: Prisma’da `log: ['query']`, Spring’de `logging.level.org.hibernate.SQL=debug`.
- Trace’lerde bir istek altında onlarca benzer veritabanı span’i ara.
- Testte sınır koy:

```java
Statistics stats = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
stats.setStatisticsEnabled(true);
stats.clear();
service.listUsers();
assertThat(stats.getPrepareStatementCount()).isLessThanOrEqualTo(3);
```

## Aklında kalsın

- Sorgu sayısı kayıt sayısıyla büyüyorsa N+1’dir.
- `Promise.all` çözüm değildir.
- İlişkiyi ana sorguda ya da toplu yükle.
- Koleksiyon ve sayfalamada Hibernate sürümünü bil.
- Sorgu sayısını testle sınırla.

## Tuzaklar

- İlişkiyi `EAGER` yaparak çözdüğünü sanmak.
- Bütün ilişki ağacını `include` ile çekmek. Az sorgu, ama devasa veri.

## Devamı sorulabilir

- Her yazının ilk 3 yorumunu N+1 olmadan nasıl getirirsin?
- Fetch join ile toplu yüklemeyi hangi durumda ayrı ayrı seçersin?
