---
id: be-data-hibernate-cache
baslik: Hibernate birinci ve ikinci seviye cache farkı nedir? İkincisini ne zaman açarsın?
soru_en: What is the difference between Hibernate's first- and second-level cache, and when does CacheConcurrencyStrategy matter?
konu: veritabani
zorluk: orta
onem: ek
tur: karsilastirma
dakika: 5
etiketler: ["hibernate","cache","second-level-cache","spring"]
kaynaklar: ["sbe:be-data-hibernate-cache"]
ilgili: ["be-data-entity-lifecycle","db-redis-caching-invalidation"]
sahip: w5
---
## Soru

Hibernate’in birinci ve ikinci seviye cache’i arasındaki fark nedir? `CacheConcurrencyStrategy` ne zaman önem kazanır?

## İpuçları

1. Aynı transaction’da aynı id’yi iki kez okursan kaç sorgu gider?
2. Başka bir istek aynı kaydı okursa birinci seviye ona yardım eder mi?
3. Üç sunucun var ve her biri kendi belleğinde tutuyor. Biri güncellerse diğerleri ne görür?

## Kısa cevap

Birinci seviye cache persistence context’in kendisidir: her zaman açık, tek transaction’a özel. İkinci seviye isteğe bağlıdır ve bütün istekler arasında paylaşılır. ==İkinci seviyeyi yalnızca çok okunan, nadiren değişen ve ölçülmüş bir soruna karşılık gelen veride açarım.==

## Cevap

| | Birinci seviye | İkinci seviye |
|---|---|---|
| Kapsam | Bir `Session` | `SessionFactory`, yani uygulama |
| Açık mı? | Her zaman | Sen açarsın |
| Ömür | Genelde bir transaction | TTL ya da geçersiz kılma |
| Ne saklar? | Nesnenin kendisi | Alan değerleri |
| Sağlayıcı | Gerekmez | JCache (Ehcache, Caffeine), Infinispan, Hazelcast |

### Açmak

```java
@Entity
@Cacheable
@org.hibernate.annotations.Cache(usage = CacheConcurrencyStrategy.READ_WRITE)
class Country { ... }
```

```yaml
spring:
  jpa:
    properties:
      hibernate.cache.use_second_level_cache: true
      hibernate.cache.region.factory_class: jcache
      jakarta.persistence.sharedCache.mode: ENABLE_SELECTIVE
```

İkinci seviye id ile okumada çalışır: `findById` ve ilişki yükleme. JPQL sorgusu veritabanına gider. Koleksiyonlar ayrıca işaretlenmelidir.

### Strateji

| Strateji | Veri | Davranış |
|---|---|---|
| `READ_ONLY` | Hiç değişmez: ülke kodu | En hızlı, güncelleme hata verir |
| `NONSTRICT_READ_WRITE` | Çok nadir değişir | Kısa süre eski veri görülebilir |
| `READ_WRITE` | Ara sıra değişir | Güncelleme sırasında kaydı kilitler, okuyan veritabanına gider |
| `TRANSACTIONAL` | JTA kullanan sistem | Cache transaction’a katılır |

### Riskler

- ==Her sunucunun kendi yerel cache’i varsa biri güncellediğinde diğerleri eski veriyi sunar.== Dağıtık sağlayıcı ya da kısa TTL gerekir.
- Hibernate dışından yapılan `UPDATE` cache’i haberdar etmez.
- **Query cache** ayrı bir ayardır. Sonuç listesini saklar ve ilgili tabloya her yazmada geçersiz olur. Sık yazılan tabloda zarar verir.

### Alternatif

Çoğu projede servis düzeyinde Spring Cache ve Redis daha anlaşılırdır: neyin, hangi anahtarla, ne kadar saklandığını kodda görürsün ve hazır DTO’yu saklarsın.

Açtıysan isabet oranını `hibernate.generate_statistics` ya da Micrometer ile ölç. Düşükse kaldır.

## Aklında kalsın

- Birinci seviye: transaction başına, otomatik.
- İkinci seviye: paylaşılan, isteğe bağlı.
- Nadiren değişen veri için.
- Çok sunucuda geçersiz kılmayı çöz.

## Tuzaklar

- Yavaş sorguyu index yerine cache ile örtmek.
- Query cache’i her yerde açmak.

## Devamı sorulabilir

- Hangi entity’yi cache’lemeye değer, nasıl ölçersin?
- Cache’teki veri yetkiye göre değişiyorsa ne olur?
