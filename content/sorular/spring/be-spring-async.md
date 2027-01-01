---
id: be-spring-async
baslik: @Async mail metodu kullanıcıyı neden bazen bulamıyor?
soru_en: This @Async method sometimes can't find the user that was just saved. Why? What else should you know before combining @Async and @Transactional?
konu: spring
zorluk: zor
onem: iyi
tur: hata-bul
dakika: 6
etiketler: ["spring","async","transactional","executor","event"]
kaynaklar: ["sbe:be-spring-async"]
ilgili: ["be-conc-executor","be-data-transactional","be-lang-references","be-oop-patterns-behavioral"]
sahip: w4
---
## Soru

Kayıttan sonra hoş geldin maili gönderiliyor. Bazen `sendWelcome` içinde kullanıcı bulunamıyor. Nedenini bul ve düzelt.

```java
@Transactional
public void register(CreateUserRequest req) {
  User user = users.save(new User(req.name(), req.email()));
  notifications.sendWelcome(user.getId());
}

// NotificationService
@Async
public void sendWelcome(Long userId) {
  User user = users.findById(userId).orElseThrow();
  mail.send(user.getEmail(), "Hoş geldin");
}
```

## İpuçları

1. İki metot kaç thread’de çalışıyor?
2. `register` bitmeden commit olmaz. Diğer transaction commit edilmemiş satırı görür mü?
3. Commit’ten sonra çalışan bir listener türü var.

## Kısa cevap

`sendWelcome` ayrı thread’de hemen başlar ve çağıranın transaction’ı henüz commit edilmemiş olabilir. ==Transaction bağlamı thread’e bağlıdır, `@Async` ile taşınmaz.== İşi `@TransactionalEventListener(AFTER_COMMIT)` ile commit sonrasına bırakırım.

## Cevap

### Düzeltme

```java
@Transactional
public void register(CreateUserRequest req) {
  User user = users.save(new User(req.name(), req.email()));
  events.publishEvent(new UserRegistered(user.getId()));
}

@Component
class WelcomeMailListener {
  @Async
  @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
  void on(UserRegistered e) { /* kullanıcıyı oku, mail at */ }
}
```

İki kazanç var: satır artık görünür ve kayıt geri alınırsa mail gitmez.

### @Async’in kuralları

- `@EnableAsync` gerekir.
- Proxy ile çalışır. Aynı sınıf içinden çağırırsan aynı thread’de, senkron çalışır.
- Dönüş tipi `void` ya da `CompletableFuture` olmalı.
- `void` metottaki exception çağırana ulaşmaz, varsayılan olarak yalnız loglanır. Alarm istiyorsan `AsyncUncaughtExceptionHandler` tanımla.
- `SecurityContext` ve `MDC` de `ThreadLocal`’dadır, yeni thread’de boştur. Gerekeni parametreyle geçir ya da `TaskDecorator` kullan.

### Hangi havuz?

- **Spring Boot:** executor bean’i yoksa 8 core thread’li bir `ThreadPoolTaskExecutor` kurar. Virtual thread açıksa her iş yeni virtual thread alır.
- **Boot’suz Spring:** executor tanımlamazsan her iş için yeni thread açan `SimpleAsyncTaskExecutor` kullanılabilir.

```yaml
spring:
  task:
    execution:
      pool:
        core-size: 8
        max-size: 16
        queue-capacity: 100     # vermezsen kuyruk sınırsız, max-size etkisiz
      shutdown:
        await-termination: true
        await-termination-period: 20s
```

Yavaş mail işi diğer async işleri bekletmesin diye ayrı executor tanımlayıp adıyla seçebilirsin: `@Async("mailExecutor")`.

### Ne zaman yetmez?

İş bellekte bekler. ==Process ölürse kaybolur; kaybolmaması gereken iş için outbox tablosu ya da mesaj kuyruğu kullan.==

## Aklında kalsın

- `@Async` = başka thread = başka transaction.
- Commit sonrası iş `AFTER_COMMIT` ile.
- Kuyruğu sınırla.
- Kritik iş bellekte beklemez.

## Tuzaklar

- Sorunu `Thread.sleep(500)` ile çözmek.
- Entity’yi async metoda geçirmek. Lazy ilişkisi diğer thread’de patlar, id geçir.

## Devamı sorulabilir

- `AFTER_COMMIT` listener içinde veritabanına yazmak istersen ne gerekir?
- Mail servisi kapalıysa yeniden denemeyi nerede yaparsın?
