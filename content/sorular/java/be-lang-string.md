---
id: be-lang-string
baslik: String neden immutable? String pool ve StringBuilder ne işe yarar?
soru_en: Why is String immutable in Java? Explain the string pool, reference vs content comparison, and StringBuilder vs StringBuffer.
konu: java
zorluk: kolay
onem: sart
tur: cikti
dakika: 5
etiketler: ["java","string","string-pool"]
kaynaklar: ["sbe:be-lang-string"]
ilgili: ["be-lang-immutability","be-dsa-equals-hashcode"]
sahip: w4
---
## Soru

Her satırın sonucunu söyle. Sonra `String`’in neden immutable tasarlandığını ve `StringBuilder` ile `StringBuffer` farkını anlat.

```java
String a = "abc";
String b = "abc";
String c = new String("abc");

System.out.println(a == b);
System.out.println(a == c);
System.out.println(a.equals(c));
System.out.println(a == c.intern());
```

## İpuçları

1. Çift eşittir referansı karşılaştırır, `equals` içeriği.
2. Derleyici aynı literal için kaç nesne üretir?
3. `new` her zaman yeni nesne demektir. `intern()` ise havuzdakini döndürür.
4. Havuzdaki nesneyi birçok değişken paylaşıyor. Biri onu değiştirebilseydi ne olurdu?

## Kısa cevap

Çıktı `true`, `false`, `true`, `true`. Literal’ler string pool’da tek nesne olarak paylaşılır, `new String` havuz dışında yeni nesne yaratır. ==Paylaşım güvenli olsun diye String immutable’dır: her değişiklik yeni nesne üretir.==

## Cevap

### Dört satır

- `a` ve `b` aynı literal, yani pool’daki aynı nesne.
- `c` içeriği aynı ama heap’te ayrı bir nesne.
- `equals` karakterleri karşılaştırır.
- `c.intern()` pool’daki kopyayı döndürür, o da `a`’dır.

Pool heap’in içindedir. İş kodunda içerik karşılaştırırken her zaman `equals` kullan.

### Neden immutable?

- **Paylaşım:** pool’daki nesneyi kimse bozamaz.
- **Hash:** `hashCode` bir kez hesaplanıp saklanır. `HashMap` anahtarı olarak bu yüzden idealdir.
- **Thread güvenliği:** kilitsiz paylaşılır.
- **Güvenlik:** doğruladığın dosya yolu ya da URL sonradan değişemez.

### Birleştirme

```java
// Her turda yeni String: toplam iş O(n²)
String bad = "";
for (String s : parts) bad += s + ",";

// Tek buffer: O(n)
StringBuilder sb = new StringBuilder();
for (String s : parts) sb.append(s).append(',');
String good = sb.toString();

// Ayırıcılı birleştirmede en okunaklısı
String csv = String.join(",", parts);
```

Tek satırlık `a + b + c` ifadesini derleyici zaten optimize eder, orada `StringBuilder` gerekmez. ==Sorun döngü içindeki birleştirmedir.==

| | Değişebilir | Thread-safe | Ne zaman |
|---|---|---|---|
| `String` | Hayır | Evet | Varsayılan |
| `StringBuilder` | Evet | Hayır | Döngüde birleştirme |
| `StringBuffer` | Evet | Evet, `synchronized` | Neredeyse hiç |

Bir builder’ı thread’ler arasında paylaşmak nadiren gerekir, bu yüzden yeni kodda `StringBuffer` görmezsin.

### Bellek notu

Java 9’dan beri Compact Strings var: yalnız Latin-1 karakter içeren metin, karakter başına 2 yerine 1 byte tutar. `intern()` ile havuza sürekli yeni değer eklemek havuzu şişirir.

## Aklında kalsın

- İçerik için `equals`.
- Literal pool’da paylaşılır, `new String` paylaşılmaz.
- Döngüde `StringBuilder`, tek satırda `+`.

## Tuzaklar

- `s.toUpperCase();` yazıp sonucu atamamak. `s` değişmez.
- Testte literal’lerle çalışan referans karşılaştırmasının, veritabanından gelen String’de bozulması.

## Devamı sorulabilir

- `final String x = "a"; x + "bc"` ile `"abc"` aynı referans mıdır? (Evet, derleyici sabiti hesaplar.)
- Parola neden `String` yerine `char[]` ile tutulur?
