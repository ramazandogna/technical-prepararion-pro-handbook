---
id: be-lang-exceptions
baslik: Checked ve unchecked exception farkı nedir, exception nasıl yayılır?
soru_en: What is the difference between checked and unchecked exceptions, and between Error and Exception? How does an exception propagate?
konu: java
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["java","exception","try-with-resources","spring"]
kaynaklar: ["sbe:be-lang-exceptions"]
ilgili: ["be-spring-exception-handling","be-data-transactional-rollback"]
sahip: w4
---
## Soru

Checked ve unchecked exception’ı ayıran nedir? `Error` nerede durur? Yakalanmayan bir exception’a ne olur? Kendi iş kuralı hatanı hangisinden türetirsin?

## İpuçları

1. Farkı JVM değil derleyici uygular. Derleyici sana neyi zorunlu kılıyor?
2. Hiyerarşiyi çiz: `Throwable` altında iki dal var.
3. Yakalanmayan exception çağrı zincirinde yukarı çıkar. En üstte de yakalanmazsa ne sona erer?
4. Spring `@Transactional` hangi türde rollback yapar?

## Kısa cevap

Checked exception’ı ya yakalarsın ya da `throws` ile bildirirsin, derleyici bunu zorlar. Unchecked olanlar `RuntimeException`’dan türer ve zorunluluk getirmez. ==Spring varsayılan olarak yalnız unchecked exception ve `Error` için rollback yapar,== bu yüzden iş hataları genelde `RuntimeException`’dan türetilir.

## Cevap

### Hiyerarşi

```text
Throwable
├── Error               OutOfMemoryError, StackOverflowError: yakalama
└── Exception           checked: IOException, SQLException
    └── RuntimeException  unchecked: NullPointerException, IllegalArgumentException
```

- **Checked:** çağıranın karşılayabileceği dış sorunlar. Dosya yok, bağlantı koptu.
- **Unchecked:** kod hatası ya da iş kuralı ihlali.
- **Error:** JVM düzeyinde sorun. Uygulama kodu genelde toparlayamaz.

### Yayılma

Exception, uygun `catch` bulana kadar çağrı zincirinde yukarı çıkar. Geçtiği her metodun `finally` bloğu çalışır. Hiç yakalanmazsa o **thread** sonlanır, JVM’in tamamı değil. Spring MVC’de controller’dan çıkan exception’ı `@RestControllerAdvice` karşılar.

### Kendi exception’ın

```java
public class InsufficientStockException extends RuntimeException {
  public InsufficientStockException(String sku, int requested) {
    super("Insufficient stock for " + sku + ", requested=" + requested);
  }
}
```

Checked exception lambda ve stream içinde zahmetlidir, çünkü `Function` gibi arayüzler `throws` bildirmez. Bu da unchecked tercihinin bir nedeni.

### Kaynak kapatma

```java
try (var conn = dataSource.getConnection();
     var ps = conn.prepareStatement(SQL)) {
  ps.executeUpdate();
} // ters sırayla ikisi de kapanır
```

`try-with-resources` her `AutoCloseable` ile çalışır. Hem gövde hem `close()` hata verirse ikincisi kaybolmaz, `getSuppressed()` ile okunur.

### İyi alışkanlıklar

- Boş `catch` yazma. En azından logla ya da yeniden fırlat.
- Nedeni koru: `throw new ReportException("Rapor üretilemedi", e)`.
- Exception’ı akış kontrolü için kullanma. Stack trace toplamak pahalıdır.
- Checked exception’da da rollback istiyorsan `@Transactional(rollbackFor = Exception.class)` yaz.
- `InterruptedException` yakalarsan bayrağı geri koy: `Thread.currentThread().interrupt()`.

Java 14 ile gelen ayrıntılı `NullPointerException` mesajı, zincirdeki hangi referansın null olduğunu söyler.

## Aklında kalsın

- Checked kuralını derleyici uygular.
- Yakalanmayan exception thread’i bitirir.
- Cause’u her zaman taşı.
- Rollback varsayılanı checked exception’ı kapsamaz.

## Tuzaklar

- `catch (Exception e) {}` ile hatayı yutmak.
- `finally` içinde `return` yazmak. Fırlatılan exception’ı sessizce yok eder.

## Devamı sorulabilir

- `throw` ile `throws` farkı nedir?
- `catch` bloklarını neden özelden genele sıralarsın?
