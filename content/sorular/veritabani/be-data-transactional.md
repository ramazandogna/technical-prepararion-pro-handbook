---
id: be-data-transactional
baslik: @Transactional nasıl çalışır? REQUIRED ve REQUIRES_NEW ne zaman fark eder?
soru_en: How does @Transactional work, and what do the propagation levels such as REQUIRED, REQUIRES_NEW and NESTED do?
konu: veritabani
zorluk: orta
onem: sart
tur: kavram
dakika: 8
etiketler: ["spring","transactional","propagation","jpa","aop"]
kaynaklar: ["sbe:be-data-transactional"]
ilgili: ["be-data-transactional-selfinv","be-data-transactional-rollback","db-isolation-levels","db-connection-pooling"]
sahip: w5
---
## Soru

Spring’de `@Transactional` arka planda ne yapar? Transactional bir metot başka bir transactional metodu çağırınca ne olur? `REQUIRED`, `REQUIRES_NEW`, `NESTED` ve diğer propagation seviyelerini açıkla.

## İpuçları

1. Annotation tek başına iş yapmaz. Metodun önüne kim geçiyor?
2. Propagation tek soruya cevap verir: “Zaten açık bir transaction varsa ne yapayım?”
3. Sipariş geri alınsa bile denetim kaydı kalsın istiyorsan hangisini seçersin?
4. İçteki metot hata verdi, dıştaki yakaladı. Aynı transaction’ı paylaşıyorlarsa dıştaki commit edebilir mi?

## Kısa cevap

Spring bean’in önüne bir proxy koyar; proxy transaction’ı başlatır, metot normal biterse commit, `RuntimeException` ya da `Error` çıkarsa rollback yapar. `REQUIRED` açık transaction’a katılır, `REQUIRES_NEW` onu askıya alıp bağımsız bir tane açar. ==`REQUIRED` içinde çıkan hata yakalansa bile ortak transaction artık commit edilemez.==

## Cevap

### Arka planda

```text
çağıran -> proxy: bağlantı al, transaction başlat
              -> senin metodun
          proxy: commit ya da rollback, bağlantıyı bırak
```

Bağlantı thread’e bağlanır (`ThreadLocal`). Bu yüzden metot içinde başlattığın yeni thread ya da `@Async` çağrı bu transaction’a dahil değildir.

![Propagation.REQUIRED örneği](img/27-be-propagation.gif)

### Propagation

| Seviye | Transaction varsa | Yoksa |
|---|---|---|
| `REQUIRED` (varsayılan) | Katılır | Başlatır |
| `REQUIRES_NEW` | Askıya alır, yenisini açar | Başlatır |
| `NESTED` | Savepoint koyar, yalnız oraya dönebilir | Başlatır |
| `SUPPORTS` | Katılır | Transaction’sız çalışır |
| `NOT_SUPPORTED` | Askıya alır | Transaction’sız çalışır |
| `MANDATORY` | Katılır | Hata verir |
| `NEVER` | Hata verir | Transaction’sız çalışır |

`NESTED` savepoint ister. `JdbcTransactionManager` destekler, JPA ile kullanım pratikte sınırlıdır.

### REQUIRES_NEW örneği

```java
@Service
class OrderService {
  @Transactional
  public void placeOrder(OrderCmd cmd) {
    Order order = orderRepo.save(Order.from(cmd));
    audit.log("ORDER_ATTEMPT", order.getId());
    payment.reserve(order);          // hata verirse sipariş geri alınır
  }
}

@Service
class AuditService {
  @Transactional(propagation = Propagation.REQUIRES_NEW)
  public void log(String type, Long refId) {
    auditRepo.save(new AuditLog(type, refId));   // kendi başına commit edilir
  }
}
```

İçteki transaction dıştakinin commit etmediği siparişi göremez. Denetim tablosunda siparişe foreign key varsa içteki kayıt, dıştaki satırı beklerken kilitlenebilir ya da hata verebilir.

==`REQUIRES_NEW` ikinci bir veritabanı bağlantısı tutar.== Havuzda 10 bağlantı varken 10 istek birden dış bağlantıyı alıp ikinciyi beklerse hiçbiri ilerleyemez.

### Rollback-only tuzağı

```java
@Transactional
public void importAll(List<Row> rows) {
  for (Row r : rows) {
    try { rowService.save(r); }         // REQUIRED, aynı transaction
    catch (Exception e) { log.warn("satır atlandı", e); }
  }
}   // UnexpectedRollbackException: içteki hata transaction'ı rollback-only yaptı
```

Her satır bağımsız olacaksa dış metottan `@Transactional`’ı kaldır ya da içtekini `REQUIRES_NEW` yap.

### readOnly

`readOnly = true` Hibernate’e değişiklik izlememesini söyler, sürücüye ipucu verir. Okuma replikasına yönlendirmede de kullanılabilir. Yazmanın engelleneceğine güvenme: ne olacağı sürücüye ve veritabanına bağlıdır.

### Mülakat klasiği

“Transactional metotta bir `ArrayList`’e eleman ekledim, sonra rollback oldu. Liste geri alınır mı?” Hayır. Transaction yalnızca yönettiği kaynağı, yani veritabanı bağlantısını geri alır. Bellek, gönderilen e-posta ve çağrılan API geri gelmez.

### Kısa tut

Transaction içinde HTTP çağrısı ya da dosya işi yapma. Bağlantı ve kilitler o sürede boşa tutulur. Commit’ten sonra yapılacak iş için `@TransactionalEventListener(phase = AFTER_COMMIT)` kullan.

## Aklında kalsın

- Proxy başlatır, commit eder ya da geri alır.
- `REQUIRED` katılır, `REQUIRES_NEW` ayrı açar ve ikinci bağlantı ister.
- Yakalanan içteki hata dıştakini yine bozar.
- Bellekteki nesneler geri alınmaz.

## Tuzaklar

- `readOnly = true` ile yazmanın engellendiğini varsaymak.
- Yeni thread’in aynı transaction’da çalıştığını sanmak.

## Devamı sorulabilir

- `@Transactional` ne zaman sessizce çalışmaz?
- Sipariş commit edilince mesaj göndermeyi nasıl garanti edersin?
