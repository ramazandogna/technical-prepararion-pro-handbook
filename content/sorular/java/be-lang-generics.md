---
id: be-lang-generics
baslik: Type erasure, wildcard ve PECS: bu generics kodu neden derlenmiyor?
soru_en: Explain Java generics, type erasure, wildcards and PECS. Why doesn't this code compile?
konu: java
zorluk: zor
onem: iyi
tur: hata-bul
dakika: 6
etiketler: ["java","generics","type-erasure","pecs"]
kaynaklar: ["sbe:be-lang-generics"]
ilgili: ["be-lang-reflection","ts-generics-constraints-keyof","lang-type-erasure-mcq"]
sahip: w4
---
## Soru

`sum(ints)` neden derlenmez? İmzayı düzelt. Sonra type erasure’ı ve PECS kuralını anlat.

```java
static double sum(List<Number> nums) {
  double s = 0;
  for (Number n : nums) s += n.doubleValue();
  return s;
}

List<Integer> ints = List.of(1, 2, 3);
sum(ints);
```

## İpuçları

1. `Integer` bir `Number`’dır. `List<Integer>` bir `List<Number>` mıdır?
2. Öyle olsaydı metot listeye `3.14` ekleyebilir miydi?
3. Listeden yalnız okuyorsan `extends`, yalnız yazıyorsan `super`.

## Kısa cevap

Generics invariant’tır: `List<Integer>`, `List<Number>`’ın alt tipi değildir, bu yüzden imza `List<? extends Number>` olmalı. ==PECS: üreten (okuduğun) yerde `extends`, tüketen (yazdığın) yerde `super`.== Tip bilgisi derlemeden sonra silinir, buna type erasure denir.

## Cevap

### Neden invariant?

İzin verilseydi şu kod listeyi bozardı:

```java
List<Integer> ints = new ArrayList<>();
List<Number> nums = ints;   // derlenmez, iyi ki
nums.add(3.14);             // Integer listesine Double girerdi
```

Diziler bu kontrolü yapmaz. `Object[] a = new String[1]; a[0] = 42;` derlenir, çalışınca `ArrayStoreException` fırlatır.

### PECS

```java
// Producer: listeden okuyoruz
static double sum(List<? extends Number> nums) {
  double s = 0;
  for (Number n : nums) s += n.doubleValue();
  return s;
}

// Consumer: listeye yazıyoruz
static void fill(List<? super Integer> target) { target.add(42); }

fill(new ArrayList<Number>());   // olur
fill(new ArrayList<Object>());   // olur
```

`? extends Number` listesine eleman ekleyemezsin, çünkü gerçek tip bilinmez. `? super Integer` listesinden okuduğun ise yalnızca `Object`’tir. JDK örneği: `Collections.copy(List<? super T> dest, List<? extends T> src)`.

Hem okuyup hem yazacaksan wildcard kullanma, tip parametresi ver:

```java
static <T extends Comparable<T>> T max(List<T> list) {
  T best = list.get(0);
  for (T x : list) if (x.compareTo(best) > 0) best = x;
  return best;
}
```

### Type erasure

==`List<String>` çalışma anında yalnız `List`’tir.== Sonuçları:

- `new T()`, `new T[10]` ve `x instanceof T` yazılamaz.
- `void f(List<String> a)` ile `void f(List<Integer> a)` aynı sınıfta olamaz, imzaları aynı hale gelir.
- Jackson’a generic tipi ayrıca anlatman gerekir:

```java
List<UserDto> users = mapper.readValue(json, new TypeReference<List<UserDto>>() {});
```

`new TypeReference<...>() {}` bir alt sınıf oluşturur. Üst sınıfın tip argümanı `.class` dosyasında saklandığı için reflection ile okunabilir.

## Aklında kalsın

- Generics invariant, diziler covariant.
- Okuyorsan `extends`, yazıyorsan `super`.
- Tipler çalışma anında silinir.

## Tuzaklar

- Raw type (`List` tek başına) kullanmak. Derleyici kontrolü kapanır.

## Devamı sorulabilir

- `List<?>` ile `List<Object>` farkı nedir?
- TypeScript neden `Dog[]`’u `Animal[]`’a atamana izin verir?
