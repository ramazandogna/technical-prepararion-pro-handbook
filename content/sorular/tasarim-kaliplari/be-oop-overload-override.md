---
id: be-oop-overload-override
baslik: Overloading ve overriding farkı nedir? Bu kod ne yazdırır?
soru_en: What is the difference between overloading and overriding? What does this code print and why?
konu: tasarim-kaliplari
zorluk: kolay
onem: sart
tur: cikti
dakika: 4
etiketler: ["oop","java","polymorphism","dynamic-dispatch"]
kaynaklar: ["sbe:be-oop-overload-override"]
ilgili: ["be-oop-pillars","be-oop-abstract-interface"]
sahip: w4
---
## Soru

Çıktıyı tahmin et, sonra hangi metodun **derlemede**, hangisinin **çalışma anında** seçildiğini anlat.

```java
class Animal {
  void sound()           { System.out.println("animal"); }
  static String family() { return "animal family"; }
}
class Cat extends Animal {
  @Override void sound() { System.out.println("cat"); }
  static String family() { return "cat family"; }
}

static void feed(Animal a) { System.out.println("feed animal"); }
static void feed(Cat c)    { System.out.println("feed cat"); }

Animal a = new Cat();
a.sound();
System.out.println(a.family());
feed(a);
```

## İpuçları

1. Değişkenin tipi `Animal`, nesnenin tipi `Cat`. Her satır hangisine bakıyor?
2. Instance metotlar çalışma anında, nesnenin gerçek tipine göre seçilir.
3. Overload seçimi derleyicinin işidir ve derleyici yalnızca değişkenin tipini bilir.

## Kısa cevap

Çıktı `cat`, `animal family`, `feed animal`. ==Overriding’de metodu nesnenin gerçek tipi, overloading’de değişkenin tipi belirler.== Static metotlar override edilmez, alt sınıftaki aynı isimli metot üsttekini yalnızca gizler (hiding).

## Cevap

### Satır satır

- `a.sound()`: override. JVM nesneye bakar, `Cat.sound()` çalışır. Buna dynamic dispatch denir.
- `a.family()`: static metot nesneye değil sınıfa aittir. Derleyici `a`’nın tipine bakıp `Animal.family()` seçer. Bu yüzden static metodu sınıf adıyla çağır.
- `feed(a)`: overload. Derleyici `Animal` tipini gördüğü için ilk metodu seçer.

### Fark

| | Overloading | Overriding |
|---|---|---|
| Nerede | Aynı sınıf ya da hiyerarşi | Alt sınıf |
| İmza | Aynı isim, farklı parametre | Aynı isim, aynı parametre |
| Ne zaman seçilir | Derlemede | Çalışma anında |
| Diğer adı | Compile-time polymorphism | Runtime polymorphism |

Yalnız dönüş tipi farklı iki metot overload sayılmaz, derlenmez.

### Override kuralları

- Erişim daraltılamaz: `public` metot `protected` yapılamaz.
- Yeni ya da daha geniş checked exception eklenemez.
- Dönüş tipi alt tip olabilir (covariant return).
- `private`, `static` ve `final` metotlar override edilemez.
- `@Override` yaz. Parametreyi yanlış yazdığında derleyici uyarır, yoksa sessizce overload olur.

Son maddenin klasik örneği `equals`:

```java
class User {
  public boolean equals(User other) { return true; } // overload! HashSet bunu çağırmaz
}
```

## Aklında kalsın

- Override nesneye, overload değişken tipine bakar.
- Static metot gizlenir, override edilmez.
- `@Override` bu hataları derlemede yakalar.

## Tuzaklar

- Alanların da override edildiğini sanmak. Alanlar da gizlenir, değişkenin tipine göre okunur.

## Devamı sorulabilir

- Constructor içinde override edilen bir metodu çağırmak neden tehlikelidir?
- `feed(null)` hangi metodu çağırır? (En özel olanı: `Cat`.)
