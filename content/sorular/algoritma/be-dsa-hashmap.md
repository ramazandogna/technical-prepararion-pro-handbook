---
id: be-dsa-hashmap
baslik: HashMap içeride nasıl çalışır, collision olunca ne yapar?
soru_en: How does HashMap work internally? Explain collisions, treeification, load factor and resizing.
konu: algoritma
zorluk: orta
onem: sart
tur: kavram
dakika: 8
etiketler: ["java","hashmap","collision","hashing"]
kaynaklar: ["sbe:be-dsa-hashmap"]
ilgili: ["be-dsa-equals-hashcode","be-dsa-tree-set","be-conc-chm"]
sahip: w2
---
## Soru

`map.put("ayse", user)` çağrısından sonra içeride ne olduğunu sırayla anlat. İki anahtar aynı yere düşerse ne olur? Tablo ne zaman büyür?

## İpuçları

1. Altta bir dizi var. `hashCode()` çok büyük bir sayı, dizi ise 16 elemanlı. Index nasıl bulunur?
2. Aynı bucket’ta iki farklı anahtar varsa hangisinin aranan olduğuna ne karar verir?
3. Bir bucket çok uzarsa Java 8 ve sonrası yapıyı değiştirir. Neye çevirir, neden?
4. 16 kapasite ve 0.75 doluluk oranı: kaçıncı elemandan sonra büyür?

## Kısa cevap

`hashCode` bir bucket index’ine çevrilir, aynı bucket’takiler arasında `equals` ile doğru anahtar bulunur. ==Çakışanlar önce bağlı listede durur, bucket çok uzarsa red-black tree’ye dönüşür.== Doluluk 0.75’i aşınca tablo iki katına çıkar.

## Cevap

### put adımları

1. `hashCode()` alınır ve üst bitler alt bitlere karıştırılır: `h ^ (h >>> 16)`. Küçük tabloda üst bitler de etkili olur.
2. Index `(n - 1) & hash` ile bulunur. Bu, `n` ikinin kuvvetiyken hızlı bir mod işlemidir ve eksi hash için de geçerli index verir. ==Kapasitenin hep ikinin kuvveti olmasının nedeni budur.==
3. Bucket boşsa yeni düğüm konur.
4. Doluysa hash ve `equals` ile aynı anahtar aranır. Bulunursa değer değişir, bulunmazsa sona eklenir. Bu ikincisi collision’dır.

![HashMap örneği: anahtardan değere erişim](img/16-be-hashmap.gif)

Görseldeki kullanıcı adı ve şifre örneği yalnızca yapıyı gösterir. Gerçek sistemde şifreyi düz metin olarak saklama.

### Ağaca dönüşme

- Bir bucket’ta 8 düğüm varken yenisi gelirse ve tablo en az 64 ise bucket red-black tree olur.
- Tablo 64’ten küçükse ağaç yerine tablo büyütülür.
- Resize sırasında bölünen ağaç 6 ya da daha az düğüme düşerse listeye döner.

Amaç kötü `hashCode`’a ve bilerek çakışan anahtar gönderen saldırılara (hash flooding) karşı en kötü durumu sınırlamaktır. Arama O(n)’den O(log n)’e iner. Hash’ler tamamen aynıysa bunun için anahtarın `Comparable` olması gerekir.

### Büyüme

Varsayılan kapasite 16, load factor 0.75. Eleman sayısı 12’yi aşınca kapasite 32 olur. Java 8’den beri hash yeniden hesaplanmaz: tek bir bite bakılır, düğüm ya aynı index’te kalır ya `index + eskiKapasite` konumuna gider.

Eleman sayısını biliyorsan baştan yer aç:

```java
// Java 19 ve sonrası: 10.000 eleman için resize olmaz
Map<String, User> byEmail = HashMap.newHashMap(10_000);

// Öncesi: doluluk oranını kendin hesaba kat
Map<String, User> old = new HashMap<>((int) (10_000 / 0.75f) + 1);
```

`new HashMap<>(10_000)` bu işi tam görmez. Parametre eleman sayısı değil, kapasitedir.

### Tehlikeli iki durum

**Değişebilen anahtar:** ==eklendikten sonra `hashCode`’u değişen anahtar bir daha bulunamaz.== Yanlış bucket’a bakılır. Anahtarı değişmez yap: `String`, `Long`, `record`.

**Thread güvenliği:** `HashMap` eşzamanlı yazmaya uygun değildir, kayıt kaybolabilir. `ConcurrentHashMap` kullan. O, `null` anahtar ve değeri kabul etmez. `HashMap` bir tane `null` anahtara izin verir ve onu index 0’a koyar.

## Aklında kalsın

- `hashCode` bucket’ı, `equals` anahtarı bulur.
- Index `(n - 1) & hash`.
- 8 düğüm ve 64 kapasite: ağaç.
- 0.75 doluluk: iki katına büyüme.
- Anahtar değişmez olmalı.

## Tuzaklar

- "Aynı `hashCode` aynı nesne demektir" demek.
- Gezinme sırasına güvenmek. Büyüyünce sıra değişir.

## Devamı sorulabilir

- `ConcurrentHashMap` bütün tabloyu kilitlemeden nasıl çalışır?
- Bütün nesneler için `return 1` yazan bir `hashCode` geçerli midir?
