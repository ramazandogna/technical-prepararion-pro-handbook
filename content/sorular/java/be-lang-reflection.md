---
id: be-lang-reflection
baslik: Reflection nedir? Spring ve Hibernate onu nasıl kullanır?
soru_en: What is reflection, how do frameworks like Spring and Hibernate use it, and what does it cost?
konu: java
zorluk: orta
onem: iyi
tur: kavram
dakika: 5
etiketler: ["java","reflection","annotation","spring","hibernate"]
kaynaklar: ["sbe:be-lang-reflection"]
ilgili: ["be-oop-dynamic-proxy","be-jvm-classloader","be-jvm-jit-aot"]
sahip: w4
---
## Soru

Reflection ile kendi küçük `@Audited` annotation’ını oku ve çalıştır. Framework’ler bunu ne için kullanıyor, bedeli ne?

## İpuçları

1. Derlerken adını bilmediğin bir sınıfın metodunu nasıl çağırırsın?
2. Annotation tek başına bir şey yapmaz. Onu okuyan biri olmalı.
3. Annotation çalışma anında görünsün diye hangi ayar gerekir?

## Kısa cevap

Reflection, çalışma anında sınıfın alan, metot ve annotation’larını inceleme ve kullanma API’sidir. Spring bean’leri, Hibernate entity alanlarını, Jackson JSON eşlemesini, JUnit testleri böyle bulur. ==Bedeli yavaş çağrı, kaybolan derleme denetimi ve delinen encapsulation’dır.==

## Cevap

### Küçük bir framework

```java
@Retention(RetentionPolicy.RUNTIME)   // yoksa çalışma anında görünmez
@Target(ElementType.METHOD)
@interface Audited {}

class UserService {
  @Audited public void delete(Long id) { /* ... */ }
  public void list() { /* ... */ }
}

for (Method m : UserService.class.getDeclaredMethods()) {
  if (m.isAnnotationPresent(Audited.class)) {
    System.out.println("audit: " + m.getName());   // audit: delete
  }
}
```

Metodu ada göre çağırmak:

```java
Class<?> type = Class.forName("com.app.UserService");
Object target = type.getDeclaredConstructor().newInstance();
type.getDeclaredMethod("delete", Long.class).invoke(target, 1L);
```

Metodun adını yanlış yazarsan derleyici susar, çalışınca `NoSuchMethodException` alırsın.

### Framework’ler

- **Spring:** `@Service` sınıflarını bulur, constructor’ı çağırır, proxy kurar.
- **Hibernate:** entity’yi parametresiz constructor ile üretir, alanları doldurur.
- **Jackson:** JSON anahtarını alana ya da record bileşenine eşler.
- **JUnit:** `@Test` metotlarını bulup çalıştırır.

### Bedel

- Doğrudan çağrıdan yavaştır. Framework’ler sonuçları saklayarak bunu azaltır.
- `setAccessible(true)` private alana erişir. Modül sistemi JDK’nın iç sınıflarında buna izin vermez (`InaccessibleObjectException`).
- GraalVM native image kullanılacak sınıfları build sırasında bilmek ister, reflection için bildirim gerekir.

### Alternatif: derlemede kod üretmek

MapStruct ve Lombok, annotation’ı derleme sırasında işleyip kod üretir. ==Hata derlemede çıkar, çalışma anında reflection maliyeti olmaz.==

İş kodunda reflection yazmam. Framework’ün davranışını anlamak ve kütüphane yazmak için bilmek gerekir.

## Aklında kalsın

- Annotation okunmadıkça yalnız bir nottur.
- `@Retention(RUNTIME)` şart.
- Esneklik, derleme denetiminden vazgeçmektir.

## Tuzaklar

- Private metodu test etmek için reflection kullanmak. Davranışı public metottan test et.

## Devamı sorulabilir

- Hibernate entity’nin parametresiz constructor’ını neden ister?
- TypeScript’te buna en yakın mekanizma nedir?
