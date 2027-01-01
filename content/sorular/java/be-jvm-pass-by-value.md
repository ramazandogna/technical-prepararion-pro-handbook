---
id: be-jvm-pass-by-value
baslik: Java pass-by-value mu, pass-by-reference mı?
soru_en: Is Java pass-by-value or pass-by-reference? What does this code print?
konu: java
zorluk: kolay
onem: sart
tur: cikti
dakika: 3
etiketler: ["java","referans","parametre"]
kaynaklar: ["sbe:be-jvm-pass-by-value"]
ilgili: ["be-jvm-memory","be-lang-immutability"]
sahip: w4
---
## Soru

Çıktıyı söyle, sonra Java’nın parametreyi nasıl geçirdiğini anlat.

```java
static void rename(User u)  { u.setName("Ali"); }
static void replace(User u) { u = new User("Veli"); }
static void add(int n)      { n = n + 1; }

User user = new User("Ayşe");
int n = 1;

rename(user);
System.out.println(user.getName());
replace(user);
System.out.println(user.getName());
add(n);
System.out.println(n);
```

## İpuçları

1. Metot parametresi, metodun kendi local değişkenidir.
2. `user` değişkeninin değeri nesnenin kendisi değil, onu gösteren referanstır.
3. Referansın kopyası da aynı nesneyi gösterir. Kopyaya yeni nesne atarsan asıl değişken ne olur?

## Kısa cevap

Çıktı `Ali`, `Ali`, `1`. ==Java her zaman pass-by-value’dur; nesnelerde kopyalanan değer referanstır.== Kopya referansla nesneyi değiştirebilirsin, ama çağıranın değişkenini başka nesneye çeviremezsin.

## Cevap

![Primitive ve referans tipinin metoda geçirilmesi](img/01-be-pass-by-value.gif)

### Adım adım

```text
çağrıdan önce   user ──► [User "Ayşe"]
rename(user)    u ─────► aynı nesne, adı "Ali" olur
replace(user)   u ─────► [User "Veli"]   user hâlâ "Ali" nesnesini gösterir
add(n)          metottaki n = 2, dışarıdaki n = 1
```

- `rename` kopya referans üzerinden **nesneyi** değiştirir. Çağıran aynı nesneye baktığı için değişikliği görür.
- `replace` yalnızca kendi local değişkenini değiştirir. Metot bitince yeni nesneyi gösteren kalmaz.
- `add` sayının kopyasıyla çalışır.

### Pass-by-reference olsaydı?

C++’taki `User& u` gibi gerçek bir referans geçişinde `replace` çağıranın değişkenini de değiştirirdi ve ikinci satır `Veli` yazardı. Java’da bunu yapan bir söz dizimi yok.

### Günlük işte

- Yeni değeri dışarı vermek istiyorsan `return` et: `user = replace(user)`.
- Parametre olarak gelen listeyi değiştirmek çağıranı şaşırtır. Kopyasıyla çalış: `new ArrayList<>(input)`.
- `String` ve `Integer` immutable olduğu için metot içinde değişmiş gibi görünmezler. Kural yine aynıdır.

## Aklında kalsın

- Kopyalanan şey ya primitive değerdir ya da referans.
- Nesneyi değiştirmek dışarıdan görünür, parametreye atama yapmak görünmez.
- Cevapta “referansın kopyası geçer” de.

## Tuzaklar

- “Primitive’ler value, nesneler reference ile geçer” demek. Yaygın ama yanlış.

## Devamı sorulabilir

- İki değişkenin değerini yer değiştiren bir `swap(a, b)` metodu Java’da neden yazılamaz?
- Dizi parametresinde `arr[0] = 5` dışarıdan görünür mü?
