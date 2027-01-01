---
id: be-data-transactional-rollback
baslik: @Transactional hangi exception’larda rollback yapar, hangilerinde commit eder?
soru_en: On which exceptions does @Transactional roll back, and what do rollbackFor and noRollbackFor do?
konu: veritabani
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["spring","transaction","rollback","exception"]
kaynaklar: ["sbe:be-data-transactional-rollback"]
ilgili: ["be-data-transactional","be-data-transactional-selfinv","be-data-entity-lifecycle"]
sahip: w5
---
## Soru

Spring’de `@Transactional` metot hangi exception’larda rollback, hangilerinde commit yapar? `rollbackFor` ve `noRollbackFor` ne işe yarar? Rollback sonrası bellekteki nesnelere ne olur?

## İpuçları

1. Checked ve unchecked exception farkını düşün. Varsayılan ikisine aynı davranmaz.
2. Kararı metodu saran proxy verir. Exception ona hiç ulaşmazsa ne yapar?
3. Veritabanı geri döndü. Java nesnesindeki alanı kim geri alacak?

## Kısa cevap

Varsayılan olarak `RuntimeException` ve `Error` rollback yapar, checked exception commit eder. `rollbackFor` kapsamı genişletir, `noRollbackFor` daraltır. ==Exception’ı metodun içinde yakalayıp yutarsan proxy onu görmez ve commit eder.==

## Cevap

![@Transactional commit / rollback kuralları](img/26-be-transactional-commit-rollback.gif)

| Metottan çıkan | Sonuç |
|---|---|
| Normal dönüş | Commit |
| `RuntimeException`, `Error` | Rollback |
| Checked exception, örneğin `IOException` | **Commit** |
| Yakalanıp yutulan exception | Commit |

### Checked exception tuzağı

```java
@Transactional
public void importFile(Path p) throws IOException {
  importRepository.save(new ImportRecord(p));
  Files.readString(p);          // IOException: kayıt yine de commit edilir
}

@Transactional(rollbackFor = Exception.class)   // artık geri alınır
public void importFileSafe(Path p) throws IOException { ... }
```

Spring 6.2’den beri bunu bütün uygulamada değiştirebilirsin:

```java
@EnableTransactionManagement(rollbackOn = RollbackOn.ALL_EXCEPTIONS)
```

İş hatalarını `RuntimeException`’dan türetmek de bu sürprizi ortadan kaldırır.

### Yutulan exception

```java
@Transactional
public void placeOrder(Order o) {
  orderRepository.save(o);
  try {
    stockService.reserve(o);
  } catch (OutOfStockException e) {
    log.warn("stok yok", e);    // dışarı çıkmıyor
  }
}
```

`reserve` düz bir metotsa sipariş stoksuz commit edilir.

`reserve` de `@Transactional` ise ve aynı transaction’a katılıyorsa sonuç farklıdır. İçteki proxy transaction’ı “yalnızca rollback” diye işaretler. Dıştaki commit etmek isteyince `UnexpectedRollbackException` alırsın. Exception’ı yakalamak bunu geri almaz.

Çözüm kararına bağlı: ya exception’ı yukarı bırak, ya da iç işi gerçekten bağımsızsa `REQUIRES_NEW` ile ayır.

Exception fırlatmadan geri almak için:

```java
TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
```

### Bellek geri dönmez

![Mülakat tuzağı: rollback RAM’deki nesneleri geri almaz](img/30-be-rollback-ram-trap.png)

```java
try {
  accountService.withdraw(account, 100);   // bakiyeyi düşürür, sonra hata verir
} catch (PaymentException e) {
  account.getBalance();                    // bellekte hâlâ düşük
}
```

==Rollback yalnızca veritabanını geri alır; Java nesnesi değişmiş kalır.== Hatadan sonra nesneyi kullanma, veritabanından yeniden oku. Gönderilmiş e-posta ve Kafka mesajı da geri gelmez. Onları commit sonrasına bırak: `@TransactionalEventListener` ya da outbox.

## Aklında kalsın

- Unchecked rollback, checked commit.
- `rollbackFor = Exception.class` ikisini de kapsar.
- Yutulan exception commit demektir.
- Bellek ve dış dünya geri alınmaz.

## Tuzaklar

- `catch` içinde log yazıp başarı dönmek.
- Rollback sonrası aynı entity ile devam etmek.

## Devamı sorulabilir

- `UnexpectedRollbackException` ne zaman çıkar?
- Denetim kaydı, iş başarısız olsa da kalsın istiyorsan ne yaparsın?
