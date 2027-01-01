---
id: sd-cap-pacelc
baslik: CAP teoremi gerçekte neyi seçtirir, PACELC ona ne ekler?
soru_en: A network partition separates two data centres and both keep receiving writes. What does CAP really say, and what does PACELC add?
konu: sistem-tasarimi
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["cap","pacelc","consistency","availability","mongodb","postgresql"]
kaynaklar: ["ios:sd-cap-pacelc","sbe:be-arch-cap"]
ilgili: ["be-arch-consistency","sd-replication-sharding","be-data-sql-nosql"]
sahip: w6
---
## Soru

İki veri merkezi arasındaki ağ koptu (partition), ikisi de yazma isteği almaya devam ediyor. CAP ve PACELC hakkında hangi ifade doğru?

- **A)** C, A ve P’den ikisini baştan seçersin. “CA” sistemde partition yaşanmaz.
- **B)** Partition sırasında tutarlılık (bazı istekleri reddet) ile erişilebilirlik (bayat ya da çakışan veriyle cevap ver) arasında seçersin. PACELC, partition yokken de gecikme ile tutarlılık arasında seçim olduğunu ekler.
- **C)** Eventual consistency verinin kalıcı kaybolabileceği anlamına gelir.
- **D)** CAP’teki C ile ACID’deki C aynı şeydir.

## İpuçları

1. Ağa yayılmış bir sistemde partition yaşamamayı seçebilir misin?
2. Bağlantısı kopan node ya cevap verir ya reddeder. Hangisi hangi harf?
3. Ağ sağlamken senkron replica’yı beklemek neye mal olur?

## Kısa cevap

Doğru cevap B. Partition kaçınılmazdır, asıl seçim o anda doğru cevap mı, her koşulda cevap mı istediğindir. ==CAP bir ürün etiketi değil, partition anındaki davranış seçimidir.==

## Cevap

### Partition anı

```text
      merkez 1                 merkez 2
   stok = 1   --- X kopuk ---   stok = 1
   "satın al"                   "satın al"

CP: çoğunluğu göremeyen taraf reddeder  -> bir satış, bazı kullanıcılar hata görür
AP: iki taraf da kabul eder             -> iki satış, sonradan uzlaştırma gerekir
```

Buradaki “consistency” linearizability demektir: her okuma en son tamamlanan yazmayı görür. “Availability” ise çalışan her node’un hata dışı cevap vermesidir.

### Şıklar neden yanlış?

- **A**: partition bir seçenek değil, başına gelen bir olaydır. Tek node’lu veritabanına “CA dağıtık sistem” demek de anlamsızdır, ortada dağıtık sistem yoktur.
- **C**: eventual consistency, yazmalar durunca kopyaların aynı değerde buluşmasıdır. Okumanın güncelliğiyle ilgilidir, kalıcılıkla değil.
- **D**: ACID’deki C, transaction’ın kısıtları bozmamasıdır (bakiye eksiye düşmez). CAP’teki C, kopyaların aynı ve güncel görünmesidir.

### Özellik bazında seç

| Özellik | Davranış | Neden |
|---|---|---|
| Ödeme, bakiye, son stok | CP | Yanlış cevap hatadan kötü |
| Dağıtık kilit, lider seçimi (etcd, ZooKeeper) | CP | İki lider felaket |
| Sepet, beğeni sayısı, çevrimiçi durumu | AP | Birkaç saniye eski olması zararsız |
| Ürün kataloğu, DNS | AP | Cevap vermek daha önemli |

AP seçtiysen uzlaştırmayı da tasarla: son yazan kazanır (veri kaybedebilir), CRDT ya da uygulama içi birleştirme.

### PACELC

**P** varsa **A** mı **C** mi; **E**lse (yoksa) **L**atency mi **C**onsistency mi? Partition nadir, bu ikinci seçim ise her istekte yapılır:

```text
asenkron replica:  yazma 2 ms,  failover'da son yazmalar kaybolabilir   (gecikmeyi seçtin)
senkron replica:   yazma 2 ms + replica'ya gidiş dönüş                  (tutarlılığı seçtin)
```

### Veritabanına etiket yapıştırma

Davranış ayara bağlıdır:

- Cassandra’da her sorgu için tutarlılık düzeyi seçilir. N=3, W=2, R=2 ise `R + W > N` olur, okuma ve yazma kümeleri en az bir kopyada kesişir.
- MongoDB’de yazma tek primary’ye gider ve varsayılan write concern `majority`’dir. Çoğunluğu kaybeden taraf yazma kabul etmez, yani varsayılan davranış CP’ye yakındır. Sık duyulan “MongoDB AP’dir” ifadesi bu yüzden yanlış. Secondary’den okursan bayat veri görebilirsin.

## Aklında kalsın

- P seçilmez, yaşanır.
- CP reddeder, AP bayat cevap verir.
- PACELC: ağ sağlamken gecikme ve tutarlılık.
- Sistem değil özellik bazında karar ver.

## Tuzaklar

- “Üçünden ikisini seçeriz” demek.
- Eventual consistency’yi veri kaybı sanmak.

## Devamı sorulabilir

- `R + W > N` neden tek başına linearizability garanti etmez?
- Aynı uygulamada ödeme ile öneri listesini nasıl farklı tasarlarsın?
