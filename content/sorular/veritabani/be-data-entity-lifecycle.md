---
id: be-data-entity-lifecycle
baslik: save() çağırmadan UPDATE nasıl gidiyor? JPA entity durumlarını anlat
soru_en: What are the JPA entity lifecycle states, and how do the persistence context and dirty checking work?
konu: veritabani
zorluk: orta
onem: iyi
tur: kavram
dakika: 7
etiketler: ["jpa","hibernate","persistence-context","dirty-checking"]
kaynaklar: ["sbe:be-data-entity-lifecycle"]
ilgili: ["be-data-lazy-eager","be-data-hibernate-cache","be-data-transactional","be-data-cascade"]
sahip: w5
---
## Soru

Bu kodda `save()` yok ama veritabanı güncelleniyor. Nasıl? JPA entity’sinin durumları neler?

```java
@Transactional
public void rename(Long id, String name) {
  User u = userRepository.findById(id).orElseThrow();
  u.setName(name);
}
```

## İpuçları

1. `findById`’nin döndürdüğü nesneyi birisi izlemeye devam ediyor.
2. İlk okunan hali bir yerde saklanıyor. Ne zaman karşılaştırılır?
3. Transaction bitince aynı nesneyi değiştirirsen ne olur?

## Kısa cevap

Transaction içinde okunan entity managed durumdadır ve persistence context onu izler. Commit’ten önce Hibernate ilk haliyle karşılaştırır, fark varsa `UPDATE` üretir; buna dirty checking denir. ==Managed entity’de `save()` gereksizdir, detached entity’de ise değişiklik kaybolur.==

## Cevap

### Dört durum

```text
new User()          persist()              transaction biter
Transient  ------------------>  Managed  ------------------>  Detached
                                 |   ^                            |
                        remove() |   |   merge() (kopya döner)    |
                                 v   +----------------------------+
                               Removed
```

| Durum | İzleniyor mu? | Veritabanında satırı var mı? |
|---|---|---|
| Transient | Hayır | Hayır |
| Managed | Evet | Var ya da flush’ta olacak |
| Detached | Hayır | Evet |
| Removed | Evet, silinecek | Flush’a kadar |

### Persistence context

Transaction boyunca yaşayan bir nesne haritasıdır: id → nesne.

- Aynı id’yi ikinci kez istersen sorgu gitmez, aynı nesne döner.
- Okunan her entity’nin ilk hali de saklanır. Dirty checking bunu kullanır.
- Yalnızca okuyacaksan `@Transactional(readOnly = true)` bu kopyayı ve karşılaştırmayı azaltır. DTO ile okumak ikisini de kaldırır.

### Flush commit değildir

**Flush** SQL’i veritabanına gönderir. **Commit** kalıcı yapar. Hibernate üç durumda flush eder: commit öncesi, ilgili tabloya JPQL sorgusundan önce ve sen `flush()` deyince.

Bu yüzden unique hatası `save()` satırında değil, metodun sonunda çıkabilir. Hatayı orada yakalamak istiyorsan `saveAndFlush()` kullan.

### merge tuzağı

```java
User managed = em.merge(detached);
detached.setName("A");   // izlenmez, kaybolur
managed.setName("B");    // yazılır
```

`merge` verdiğin nesneyi bağlamaz, managed bir kopya döner. Ayrıca detached nesnenin bütün alanlarını kopyalar. İstekten gelen yarım bir nesneyi merge edersen boş alanlar dolu kolonların üzerine yazılır. ==Güvenli yol: entity’yi oku, yalnızca izin verilen alanları değiştir.==

### Toplu iş

100 bin kayıt eklerken hepsi bellekte kalır. Parça parça boşalt:

```java
for (int i = 0; i < rows.size(); i++) {
  em.persist(toEntity(rows.get(i)));
  if (i % 50 == 49) { em.flush(); em.clear(); }
}
```

### Open Session in View

Spring Boot’ta varsayılan olarak açıktır ve başlangıçta uyarı yazar. Persistence context’i yanıt yazılana kadar açık tutar. Lazy alanlar çalışır ama gizli sorgular controller’a taşınır ve bağlantı daha uzun tutulur. API’lerde kapat:

```yaml
spring:
  jpa:
    open-in-view: false
```

## Aklında kalsın

- Managed nesne izlenir, değişiklik commit’te yazılır.
- Flush gönderir, commit kalıcı yapar.
- `merge` kopya döner.
- Toplu işte `flush()` ve `clear()`.

## Tuzaklar

- Managed entity’yi DTO gibi kullanıp geçici değer yazmak. Veritabanına gider.
- `merge`’e verdiğin nesneyi kullanmaya devam etmek.

## Devamı sorulabilir

- `LazyInitializationException` hangi durumda çıkar?
- Dirty checking binlerce entity’de neden yavaşlar?
