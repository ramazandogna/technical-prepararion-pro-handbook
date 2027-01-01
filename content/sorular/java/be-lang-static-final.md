---
id: be-lang-static-final
baslik: final bir List’e eleman eklenir mi? static, final ve varargs ne yapar?
soru_en: Can you add to a final List? Explain static, final and varargs.
konu: java
zorluk: kolay
onem: iyi
tur: kavram
dakika: 4
etiketler: ["java","static","final","varargs"]
kaynaklar: ["sbe:be-lang-static-final"]
ilgili: ["be-lang-immutability","be-spring-di","be-oop-overload-override"]
sahip: w4
---
## Soru

Hangi satırlar derlenir?

```java
final List<String> names = new ArrayList<>();
names.add("Ali");            // 1
names = new ArrayList<>();   // 2
```

Sonra `static`, `final` ve varargs’ın ne yaptığını açıkla.

## İpuçları

1. `final` değişkeni mi sabitler, değişkenin gösterdiği nesneyi mi?
2. `static` metot hangi nesne üzerinde çalışır?
3. `String... args` metodun içinde hangi tiptedir?

## Kısa cevap

1 derlenir, 2 derlenmez. ==`final` referansı sabitler, nesneyi değil.== `static` üye sınıfa aittir, varargs ise değişken sayıda argümanı dizi olarak alır.

## Cevap

### final

| Nerede | Etkisi |
|---|---|
| Değişken | Bir kez atanır |
| Metot | Override edilemez |
| Sınıf | Extend edilemez |

Nesnenin de değişmemesini istiyorsan `List.copyOf(names)` ya da tam bir immutable sınıf kullan.

Spring’de bağımlılıkları `private final` tutup constructor’dan almak iki şey sağlar: alan sonradan değişmez ve bağımlılık eksikse nesne hiç oluşmaz.

### static

```java
class RetryPolicy {
  static final int MAX_RETRY = 3;      // tek kopya ve sabit
  private static int created = 0;      // tüm nesneler paylaşır

  RetryPolicy() { created++; }         // çok thread’de güvenli değil
  static int created() { return created; }
}
```

- `static` metotta `this` yoktur, instance alanına doğrudan erişemez.
- Static metot override edilmez, yalnız gizlenir.
- Değişebilen static alan, global değişkendir: testler birbirini etkiler, thread’ler yarışır.

### varargs

```java
static int sum(int... nums) {          // nums: int[]
  int total = 0;
  for (int n : nums) total += n;
  return total;
}
sum();          // 0
sum(1, 2, 3);   // 6
sum(new int[]{4, 5}); // dizi de verilebilir
```

Varargs son parametre olmalıdır ve metotta bir tane olabilir.

### finalize ile karıştırma

`finalize()` ayrı bir konudur. Nesne toplanmadan önce çağrılması umulan eski bir metottur, çağrılacağı garanti değildir ve kaldırılmak üzere deprecated’dır. Kaynak kapatmak için `try-with-resources` kullan.

## Aklında kalsın

- `final` referansı sabitler, içeriği değil.
- `static` sınıfa aittir.
- Varargs içeride dizidir.

## Tuzaklar

- `final` ile immutable’ı eş anlamlı kullanmak. JavaScript’teki `const` ile aynı yanılgı.

## Devamı sorulabilir

- `static final` bir `List` dışarıya açılırsa ne olabilir?
- Blank final alan nedir, en geç nerede atanır?
