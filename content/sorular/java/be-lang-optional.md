---
id: be-lang-optional
baslik: Optional ne için var? Bu kod neden gereksiz sorgu atıyor?
soru_en: What is Optional for, and where should you avoid it? Why does this code run an unnecessary query?
konu: java
zorluk: kolay
onem: iyi
tur: hata-bul
dakika: 4
etiketler: ["java","optional","null"]
kaynaklar: ["sbe:be-lang-optional"]
ilgili: ["be-lang-functional","be-spring-exception-handling"]
sahip: w4
---
## Soru

Kullanıcı bulunsa bile `loadDefaultFromDb()` her seferinde çalışıyor. Nedenini bul. `Optional`’ı nerede kullanır, nerede kullanmazsın?

```java
User user = userRepository.findByEmail(email)
    .orElse(loadDefaultFromDb());
```

## İpuçları

1. Java, metodu çağırmadan önce argümanları hesaplar.
2. Hesabı ertelemek için değer yerine ne verebilirsin?
3. `Optional` bir dönüş tipi olarak çağırana ne söyler? Alan olarak aynı işi görür mü?

## Kısa cevap

`orElse` argümanı her zaman hesaplanır, `orElseGet` ise lambda’yı yalnız değer yoksa çalıştırır. ==`Optional` “sonuç olmayabilir” bilgisini dönüş tipinde açıkça söyler.== Alan, metot parametresi ve koleksiyon elemanı olarak kullanmam.

## Cevap

### Düzeltme

```java
User user = userRepository.findByEmail(email)
    .orElseGet(() -> loadDefaultFromDb());   // yalnız boşsa çalışır
```

Hazır bir sabit için `orElse("unknown")` uygundur.

### Zincirleme

```java
User user = userRepository.findById(id)
    .orElseThrow(() -> new UserNotFoundException(id));

String city = findUser(id)
    .map(User::getAddress)      // null dönerse zincir boş devam eder
    .map(Address::getCity)
    .orElse("unknown");

findUser(id).ifPresentOrElse(this::greet, this::askToRegister);
```

Metot zaten `Optional` döndürüyorsa `map` yerine `flatMap` kullan, yoksa `Optional<Optional<T>>` olur.

### Nerede kullanma?

- **Alan:** `Optional` serileştirilebilir değildir, JPA ve JSON araçlarıyla sorun çıkarır.
- **Parametre:** çağıran `null` da geçebilir, üç durum oluşur. Overload yaz.
- **Liste:** `Optional<List<T>>` yerine boş liste döndür.

`isPresent()` ve ardından `get()`, `null` kontrolünün uzun halidir. Değer yoksa `get()` `NoSuchElementException` fırlatır. `get()` yerine niyetini gösteren `orElseThrow()` yaz.

## Aklında kalsın

- Dönüş tipi için tasarlandı.
- `orElse` hemen, `orElseGet` gerektiğinde çalışır.
- Koleksiyonda boş koleksiyon dön.

## Tuzaklar

- `Optional` döndüren metottan `null` döndürmek.
- `Optional.of(null)` yazmak. `NullPointerException` verir, `ofNullable` kullan.

## Devamı sorulabilir

- TypeScript’teki `?.` ve `??` ile karşılaştırır mısın?
- `Optional<User>` ile exception fırlatmak arasında nasıl seçersin?
