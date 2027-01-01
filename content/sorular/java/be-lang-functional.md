---
id: be-lang-functional
baslik: Lambda, functional interface ve method reference nedir?
soru_en: What are lambdas, functional interfaces and method references? Name the core functional interfaces in java.util.function.
konu: java
zorluk: orta
onem: sart
tur: kavram
dakika: 5
etiketler: ["java","lambda","functional-interface","method-reference"]
kaynaklar: ["sbe:be-lang-functional"]
ilgili: ["be-lang-stream","be-lang-optional"]
sahip: w4
---
## Soru

Bu üç kavram birbirine nasıl bağlanır? `java.util.function` içindeki temel arayüzler hangileri? Aşağıdaki kod neden derlenmez?

```java
int total = 0;
orders.forEach(o -> total += o.getAmount());
```

## İpuçları

1. Lambda’nın tek başına tipi yoktur. Tipini atandığı yerden alır.
2. O yer, tek abstract metodu olan bir interface olmalı.
3. Arayüzleri girdi ve çıktıya göre ayır: alır ve döndürür, yalnız alır, yalnız üretir, test eder.
4. Lambda dışarıdaki local değişkeni nasıl görür: kendisini mi, değerini mi?

## Kısa cevap

==Lambda, tek abstract metotlu bir interface’in (functional interface) kısa yazılmış implementasyonudur.== Method reference, yalnızca var olan bir metodu çağıran lambda’nın kısaltmasıdır. Kod derlenmez, çünkü lambda’nın yakaladığı local değişken effectively final olmalıdır.

## Cevap

![Anonim sınıf ve lambda karşılaştırması](img/23-be-lambda.gif)

### Aynı şeyin üç yazımı

```java
// Anonim sınıf
Function<User, String> f1 = new Function<>() {
  @Override public String apply(User u) { return u.getEmail(); }
};
// Lambda
Function<User, String> f2 = u -> u.getEmail();
// Method reference
Function<User, String> f3 = User::getEmail;
```

`@FunctionalInterface` zorunlu değildir. Arayüze ikinci bir abstract metot eklenirse derleyicinin hata vermesini sağlar.

### Temel arayüzler

| Arayüz | Metot | İş | Örnek |
|---|---|---|---|
| `Function<T,R>` | `apply` | Dönüştür | `User::getEmail` |
| `Predicate<T>` | `test` | Koşulu sına | `User::isActive` |
| `Consumer<T>` | `accept` | Tüket | `System.out::println` |
| `Supplier<T>` | `get` | Üret | `ArrayList::new` |
| `UnaryOperator<T>` | `apply` | Aynı tipe dönüştür | `String::trim` |
| `BiFunction<T,U,R>` | `apply` | İki girdi | `(a, b) -> a + b` |

```java
Predicate<User> isActive = User::isActive;

List<String> emails = users.stream()
    .filter(isActive.and(u -> u.getAge() >= 18))
    .map(User::getEmail)
    .toList();
```

### Yakalama kuralı

Lambda local değişkenin **değerini** kopyalar. Değişken sonradan değişebilseydi iki kopya ayrışırdı, bu yüzden Java değişkenin bir daha atanmamasını (effectively final) ister. Sorudaki toplamın doğru hali:

```java
int total = orders.stream().mapToInt(Order::getAmount).sum();
```

`int[] total = {0}` ile kuralı aşmak derlenir ama parallel stream’de race condition yaratır.

### Anonim sınıftan farkı

- Lambda yeni bir `this` oluşturmaz. İçindeki `this` çevreleyen sınıftır.
- Derleyici ek `.class` dosyası üretmez, `invokedynamic` kullanır.

### Fonksiyonel stil

![Fonksiyonel programlama özeti](img/24-be-fp-summary.gif)

Pure function aynı girdiye aynı çıktıyı verir ve dışarıyı değiştirmez. Higher-order function, fonksiyon alan ya da döndüren fonksiyondur. Java bu stili stream, `Optional` ve record ile destekler.

Bedeli de var: uzun zincirlerde hata ayıklamak zorlaşır, checked exception fırlatan kod lambda içine doğrudan giremez.

## Aklında kalsın

- Lambda’nın tipi bir functional interface’tir.
- Yakalanan local değişken effectively final olmalı.
- Function dönüştürür, Predicate sınar, Consumer tüketir, Supplier üretir.
- Lambda içinde `this` dıştaki sınıftır.

## Tuzaklar

- Method reference’ı “metodu çağırmak” sanmak. `User::getEmail` çağırmaz, çağrıyı tarif eder.

## Devamı sorulabilir

- `Comparator` iki abstract metot içeriyor gibi görünür. Neden yine de functional interface’tir? (`equals`, `Object`’ten gelir.)
- `Function.andThen` ile `compose` farkı nedir?
