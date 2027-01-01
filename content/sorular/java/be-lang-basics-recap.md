---
id: be-lang-basics-recap
baslik: Integer cache, unboxing ve BigDecimal: bu satırlar ne yazdırır?
soru_en: Java basics with traps: what does each line print, and why?
konu: java
zorluk: kolay
onem: ek
tur: cikti
dakika: 4
etiketler: ["java","primitive","autoboxing","bigdecimal"]
kaynaklar: ["sbe:be-lang-basics-recap"]
ilgili: ["be-lang-string","arch-floating-point-output","be-oop-overload-override"]
sahip: w4
---
## Soru

Her satırın sonucunu söyle:

```java
Integer a = 127, b = 127;
Integer c = 128, d = 128;
System.out.println(a == b);
System.out.println(c == d);
System.out.println(c.equals(d));
System.out.println(0.1 + 0.2 == 0.3);

Integer x = null;
int y = x;
```

## İpuçları

1. Wrapper bir nesnedir. Çift eşittir nesnelerde neyi karşılaştırır?
2. Java küçük tam sayıların nesnelerini saklayıp yeniden kullanır. Hangi aralıkta?
3. `int y = x` aslında `x.intValue()` çağrısıdır.

## Kısa cevap

`true`, `false`, `true`, `false`, son satır `NullPointerException`. ==Wrapper’ları her zaman `equals` ile karşılaştır, parayı `BigDecimal` ile hesapla.==

## Cevap

### Neden?

- −128 ile 127 arasındaki `Integer` nesneleri cache’ten gelir. 127 iki değişkende de aynı nesnedir, 128 her seferinde yeni nesne olur. Testte küçük id’lerle çalışan kod bu yüzden production’da bozulur.
- `0.1` ikilik tabanda tam yazılamaz, toplam `0.30000000000000004` çıkar.
- `null` wrapper’ı primitive’e çevirmek (unboxing) exception fırlatır. Veritabanından gelen boş sütunda sık görülür.

### Para

```java
BigDecimal total = new BigDecimal("0.1").add(new BigDecimal("0.2"));  // 0.3
new BigDecimal(0.1);   // 0.1000000000000000055511..., double hatasını taşır
```

`BigDecimal`’de `equals` ölçeğe de bakar: `1.0` ile `1.00` eşit değildir. Değer karşılaştırmak için `compareTo(...) == 0` kullan.

### Hızlı tekrar

| Tip | Boyut |
|---|---|
| `byte`, `short`, `int`, `long` | 1, 2, 4, 8 byte |
| `float`, `double` | 4, 8 byte |
| `char` | 2 byte, bir UTF-16 birimi |
| `boolean` | Boyutu belirtilmemiş, JVM’e bağlı |

- **Wrapper:** `Integer`, `Long` gibi sınıflar. Koleksiyonlar primitive tutamaz. Java’nın otomatik çevirisine autoboxing denir. Sıcak döngüde `Long sum` yerine `long sum` yaz.
- **Koşul:** `if`, ternary, `switch`. Ok biçimli `switch` fall-through yapmaz.
- **Döngü:** `for`, for-each, `while`, `do-while`. `break` döngüyü bitirir, `continue` sonraki tura geçer.
- **Metot:** aynı isimle farklı parametre overload’dur. Static metot sınıfa aittir.
- **JAR:** derlenmiş sınıfları ve kaynakları taşıyan zip dosyası.

## Aklında kalsın

- `Integer` cache −128 ile 127 arasıdır.
- `null` unboxing exception verir.
- `new BigDecimal("0.1")`, string ile.

## Tuzaklar

- “`boolean` 1 bittir” demek. Spesifikasyon böyle bir boyut vermez.

## Devamı sorulabilir

- `int` taşınca ne olur? `Math.addExact` ne yapar?
- `char` bir emoji’yi neden tutamaz?
