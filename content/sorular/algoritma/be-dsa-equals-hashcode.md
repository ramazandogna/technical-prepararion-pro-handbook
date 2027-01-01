---
id: be-dsa-equals-hashcode
baslik: equals yazıp hashCode yazmazsan HashSet neden bozulur?
soru_en: What is the equals and hashCode contract? What breaks if you override only equals, and how do you write them for JPA entities?
konu: algoritma
zorluk: orta
onem: sart
tur: hata-bul
dakika: 8
etiketler: ["java","equals","hashcode","jpa"]
kaynaklar: ["sbe:be-dsa-equals-hashcode"]
ilgili: ["be-dsa-hashmap","be-dsa-tree-set"]
sahip: w2
---
## Soru

`contains` neden `false` dönüyor? Düzelt. Sonra aynı metotları bir JPA entity’sinde nasıl yazacağını anlat.

```java
class Person {
    final String name;
    Person(String name) { this.name = name; }

    @Override public boolean equals(Object o) {
        return o instanceof Person p && name.equals(p.name);
    }
}

Set<Person> set = new HashSet<>();
set.add(new Person("Ali"));
set.contains(new Person("Ali")); // false
```

## İpuçları

1. `HashSet` önce `equals`’a mı, `hashCode`’a mı bakar?
2. `hashCode` yazılmamışsa iki ayrı nesne için hangi değer döner?
3. Kural tek yönlüdür: eşit nesneler aynı hash’i vermeli. Aynı hash eşitlik demek midir?
4. Entity kaydedilmeden önce `id` `null`’dur. Set’e ekledikten sonra kaydedilirse `id` tabanlı hash ne olur?

## Kısa cevap

`HashSet` önce `hashCode` ile bucket’ı bulur, yazılmamışsa iki eşit nesne farklı yerlere düşer. ==Sözleşme: `a.equals(b)` doğruysa `hashCode` değerleri de eşit olmalıdır.== JPA entity’sinde `id` kayıt sırasında değiştiği için sabit bir hash ya da değişmeyen bir iş anahtarı kullanırım.

## Cevap

### Ne oluyor?

`Object.hashCode()` her nesne için ayrı bir değer verir. İkinci `Person("Ali")` başka bir bucket’ta aranır, `equals` hiç çağrılmaz. Aynı nedenle set iki “Ali”yi birden tutar.

![equals ve hashCode yazılmadığında contains false döner](img/10-be-equals-hashcode-broken.gif)

### Düzeltme

```java
class Person {
    final String name;
    Person(String name) { this.name = name; }

    @Override public boolean equals(Object o) {
        if (this == o) return true;
        return o instanceof Person p && name.equals(p.name);
    }

    @Override public int hashCode() {
        return Objects.hash(name); // equals ile aynı alanlar
    }
}
```

En kısa yol `record`’dur, ikisini de kendisi üretir: `public record Person(String name) {}`.

![equals ve hashCode aynı alanlarla yazılmış hâli](img/11-be-equals-hashcode-ok.gif)

### Sözleşme

- Yansımalı, simetrik, geçişli ve tutarlı olmalı, `null` için `false` dönmeli.
- Eşit nesneler aynı hash’i verir. ==Aynı hash ise eşitlik anlamına gelmez, yalnızca collision olur.==
- İki metot aynı alanları kullanmalı.

`instanceof` mi, `getClass()` mı? `getClass()` alt sınıfı farklı sayar. Hibernate bazen entity yerine ondan türeyen bir proxy verir, bu yüzden entity’de `getClass()` karşılaştırması eşit kaydı farklı gösterebilir.

### JPA entity

Sorun: `id` veritabanı tarafından üretilir. Set’e ekle, sonra kaydet: `id` `null`’dan 42’ye geçer, hash değişir, nesne bulunamaz.

```java
@Entity
public class Product {
    @Id @GeneratedValue
    private Long id;

    public Long getId() { return id; }

    @Override public boolean equals(Object o) {
        if (this == o) return true;
        return o instanceof Product other && id != null && id.equals(other.getId());
    }

    @Override public int hashCode() {
        return Product.class.hashCode(); // kayıttan önce de sonra da aynı
    }
}
```

Alan yerine `getId()` okunur, çünkü karşı taraf proxy olabilir ve alanı boş görünebilir.

Sabit hash bütün `Product`’ları aynı bucket’a koyar. Birkaç yüz elemanlı koleksiyonda sorun olmaz. Değişmeyen bir iş anahtarın varsa (SKU, ISBN) onu kullanmak daha iyidir.

Lombok `@Data` entity’de kullanılmaz: bütün alanları, lazy ilişkileri de hesaba katar. Gereksiz sorgu, iki yönlü ilişkide de sonsuz recursion doğurabilir.

## Aklında kalsın

- İkisini birlikte yaz, aynı alanlarla.
- Eşitse hash eşit, tersi şart değil.
- Değer nesnesi için `record`.
- Entity’de sabit hash ya da iş anahtarı.

## Tuzaklar

- `equals(Person p)` yazmak. Bu overload olur, override değil. `@Override` yakalar.
- Set’teki nesnenin hash’e giren alanını sonradan değiştirmek.

## Devamı sorulabilir

- `compareTo` ile `equals` uyuşmazsa `TreeSet` ne yapar?
- Simetri kuralı kalıtımda nasıl bozulur?
