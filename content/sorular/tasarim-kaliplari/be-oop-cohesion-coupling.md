---
id: be-oop-cohesion-coupling
baslik: High cohesion ve loose coupling nedir, kodda nasıl görünür?
soru_en: What do high cohesion and loose coupling mean in practice, and how do they relate to cross-cutting concerns?
konu: tasarim-kaliplari
zorluk: orta
onem: iyi
tur: kavram
dakika: 4
etiketler: ["oop","coupling","cohesion","event","spring"]
kaynaklar: ["sbe:be-oop-cohesion-coupling"]
ilgili: ["be-oop-solid","be-spring-aop","be-arch-eda"]
sahip: w4
---
## Soru

Bu servisin cohesion ve coupling sorunlarını göster, sonra iyileştir. Logging ve transaction neden ayrı ele alınır?

```java
class OrderService {
  void place(Order o) {
    new JdbcOrderDao().insert(o);
    new SmtpMailer("smtp.acme.com").send(o.email(), "Siparişin alındı");
    new PdfInvoice().write(o, "/tmp/" + o.id() + ".pdf");
  }
}
```

## İpuçları

1. Mail sunucusu değişince hangi sınıfı açarsın?
2. Bu sınıfı testte mail atmadan çalıştırabilir misin?
3. “Sipariş verildi” bilgisini duyurup gerisini başkasına bırakabilir misin?

## Kısa cevap

Cohesion, bir modülün içindekilerin tek amaca ne kadar hizmet ettiğidir ve yüksek olmalıdır. Coupling, modüllerin birbirine ne kadar bağımlı olduğudur ve düşük olmalıdır. ==Ölçü şudur: bu sınıfı değiştirince kaç sınıf daha değişmek zorunda?==

## Cevap

### Sorunlar

- **Düşük cohesion:** sipariş kaydı, mail ve PDF aynı yerde.
- **Sıkı coupling:** `new` ile somut sınıflara ve sabit bir sunucu adresine bağlı.
- Sonuç: birim testi yazılamaz ve mail sunucusu kapalıyken sipariş alınamaz.

### İyileştirme

```java
public record OrderPlaced(Long orderId) {}

@Service
class OrderService {
  private final OrderRepository orders;
  private final ApplicationEventPublisher events;
  OrderService(OrderRepository orders, ApplicationEventPublisher events) {
    this.orders = orders;
    this.events = events;
  }

  @Transactional
  public void place(Order o) {
    orders.save(o);
    events.publishEvent(new OrderPlaced(o.getId()));
  }
}

@Component
class OrderMailListener {
  @TransactionalEventListener              // varsayılan: AFTER_COMMIT
  void on(OrderPlaced e) { /* mail gönder */ }
}
```

Sipariş servisi artık mailin varlığını bilmez. Fatura için ikinci bir listener eklenir, servis değişmez.

### Coupling’i azaltan araçlar

- Arayüze bağlanmak (DIP) ve dependency injection.
- Event ya da mesaj kuyruğu.
- Katmanlar arasında DTO.

Bedeli vardır: event ile akışı takip etmek zorlaşır. İki sınıf her zaman birlikte değişiyorsa onları zorla ayırma.

### Cross-cutting concern

Separation of Concerns, farklı işleri farklı yerlere koymaktır. Logging, güvenlik ve transaction ise her katmana yayılır, tek sınıfa sığmaz. ==Bunları her metoda kopyalamak yerine AOP ile tek yerde tanımlarsın.== `@Transactional` bunun örneğidir.

## Aklında kalsın

- İçeride odak, dışarıda az bağ.
- `new SomutSınıf()` iş kodunda coupling işaretidir.
- Yayılan işler AOP’ye gider.

## Tuzaklar

- Cohesion’ı “küçük sınıf” sanmak. On dosyaya dağılmış tek iş de düşük cohesion’dır.

## Devamı sorulabilir

- Mikroservislerde coupling nasıl geri gelir? (Ortak veritabanı)
- Listener hata verirse siparişe ne olur?
