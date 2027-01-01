---
id: be-data-jdbc-orm
baslik: JDBC, JPA, Hibernate ve Spring Data JPA nasıl ilişkilidir? ORM’in bedeli ne?
soru_en: How are JDBC, JPA, Hibernate and Spring Data JPA related, and what are the pros and cons of an ORM?
konu: veritabani
zorluk: kolay
onem: iyi
tur: karsilastirma
dakika: 6
etiketler: ["jdbc","jpa","hibernate","spring-data","orm"]
kaynaklar: ["sbe:be-data-jdbc-orm"]
ilgili: ["be-data-entity-lifecycle","be-data-spring-data","db-n-plus-one-prisma"]
sahip: w5
---
## Soru

JDBC, JPA, Hibernate ve Spring Data JPA arasındaki ilişki nedir? ORM ne kazandırır, ne kaybettirir?

## İpuçları

1. Bunlar rakip değil, üst üste katmanlar. En altta hangisi var?
2. Biri yalnızca kurallar ve arayüzlerdir, kendi başına çalışmaz.
3. ORM satırları nesneye çevirir. Milyon satırlık raporda bu sana lazım mı?

## Kısa cevap

JDBC veritabanıyla konuşan temel API, JPA bir ORM standardı, Hibernate bu standardı uygulayan kütüphane, Spring Data JPA ise üzerine repository ekleyen katmandır. ORM tekrar eden kodu azaltır ama ürettiği SQL’i gizler. ==Yazma ve basit okumada ORM, ağır raporda SQL kullanırım.==

## Cevap

### Katmanlar

```text
Spring Data JPA   repository arayüzleri, isimden sorgu
      JPA         standart: @Entity, EntityManager
   Hibernate      standardı uygular, SQL üretir
     JDBC         Connection, PreparedStatement, ResultSet
  JDBC sürücüsü   PostgreSQL protokolü
```

### Aynı okuma, üç düzey

```java
// JDBC: her şeyi sen yaparsın
try (var con = dataSource.getConnection();
     var ps = con.prepareStatement("select id, email from users where id = ?")) {
  ps.setLong(1, id);
  try (var rs = ps.executeQuery()) {
    return rs.next() ? new UserRow(rs.getLong("id"), rs.getString("email")) : null;
  }
}

// Spring JdbcClient: SQL senin, kaynak yönetimi Spring'in
jdbc.sql("select id, email from users where id = :id")
    .param("id", id).query(UserRow.class).optional();

// Spring Data JPA
userRepository.findById(id);
```

### ORM olmadan ilişki

![ORM olmadan tablo ve entity yapısı](img/33-be-without-orm.gif)

ORM yoksa ilişki yalnızca bir id’dir (`private Long userId`) ve join’i sen yazarsın. Mikroservisler arasında da doğru biçim budur: başka servisin entity’sine değil, id’sine bağlanırsın.

### Artı ve eksi

| ORM kazandırır | ORM’in bedeli |
|---|---|
| Az tekrar eden kod | SQL gözden kaçar, N+1 oluşur |
| Değişikliği kendisi bulup yazar | Beklenmedik `UPDATE` |
| İlişkileri nesne olarak gezersin | Gereğinden çok veri çekilir |
| Optimistic lock, cache hazır | Öğrenmesi zaman alır |

Parametreli sorgu hem ORM’de hem JDBC’de SQL injection’ı önler. ORM kullanıp `@Query` metnini birleştirerek kurarsan koruma kalkar.

### Birlikte kullan

Aynı projede ikisi yaşayabilir. Karmaşık rapor için `JdbcClient`, jOOQ ya da native sorgu meşru bir seçimdir. Aynı transaction’da karıştırırken sıraya dikkat et: Hibernate bekleyen değişikliği henüz yazmamış olabilir, düz SQL eski veriyi görür. Önce `flush()` çağır.

==ORM kullanmak SQL bilmeyi gereksiz kılmaz.== Geliştirmede üretilen SQL’i logla, testte sorgu sayısını kontrol et.

## Aklında kalsın

- JPA standart, Hibernate uygulama.
- Hepsi en altta JDBC kullanır.
- ORM yazma tarafında güçlü, raporda zayıf.
- Üretilen SQL’i izle.

## Tuzaklar

- “JPA mı Hibernate mi?” diye rakip gibi karşılaştırmak.
- Rapor için binlerce entity yüklemek.

## Devamı sorulabilir

- jOOQ ne zaman JPA’dan iyi bir seçimdir?
- İş mantığını stored procedure’a koymanın bedeli nedir?
