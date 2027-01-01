---
id: be-oop-patterns-behavioral
baslik: Büyüyen if/else zincirini Strategy’ye çevir, behavioral pattern’leri anlat
soru_en: Refactor this growing if/else chain into a Strategy. Then explain the other behavioral patterns you have used.
konu: tasarim-kaliplari
zorluk: orta
onem: iyi
tur: kod
dakika: 7
etiketler: ["design-patterns","strategy","observer","template-method","spring"]
kaynaklar: ["sbe:be-oop-patterns-behavioral"]
ilgili: ["be-oop-solid","be-spring-async","be-arch-eda","be-lang-enum"]
sahip: w4
---
## Soru

Her kampanya bu metoda yeni bir dal ekliyor. Strategy ile düzelt. Sonra Observer, Template Method, Chain of Responsibility, Command ve State’i birer örnekle anlat.

```java
long discount(String type, long price) {
  if (type.equals("STUDENT")) return price * 20 / 100;
  else if (type.equals("VIP")) return price * 30 / 100;
  else if (type.equals("COUPON")) return Math.min(500, price);
  return 0;
}
```

## İpuçları

1. Dallar arasında ortak olan imza nedir? Onu bir arayüze koy.
2. Java’da tek metotlu strateji için sınıf yazmak şart mı?
3. “Bir şey oldu, ilgilenen duysun” hangi pattern? “İstek sırayla birkaç işleyiciden geçsin” hangisi?

## Kısa cevap

Her dal aynı arayüzü uygulayan ayrı bir stratejiye dönüşür ve tipe göre bir map’ten seçilir. ==Behavioral pattern’ler nesnelerin birlikte nasıl çalıştığını düzenler; adını değil, çözdüğü sorunu anlat.==

## Cevap

### Strategy

```java
interface DiscountStrategy { long apply(long price); }

static final Map<String, DiscountStrategy> DISCOUNTS = Map.of(
    "STUDENT", p -> p * 20 / 100,
    "VIP",     p -> p * 30 / 100,
    "COUPON",  p -> Math.min(500, p));

long discount(String type, long price) {
  return DISCOUNTS.getOrDefault(type, p -> 0).apply(price);
}
```

Stratejiler büyüyüp bağımlılık isterse her biri Spring bean’i olur ve `List<DiscountStrategy>` olarak enjekte edilir. İki sabit dal için bu dönüşüm gereksizdir.

### Diğerleri

| Pattern | Sorun | Örnek |
|---|---|---|
| Observer | Bir olayı birçok yer duymalı | Spring event’leri |
| Template Method | İskelet aynı, adımlar farklı | `OncePerRequestFilter` |
| Chain of Responsibility | İstek sırayla işlenmeli | Servlet filter, Spring Security |
| Command | İşi nesne olarak sakla | Kuyruğa atılan job, undo |
| State | Davranış duruma göre değişir | Sipariş durum makinesi |

Strategy ile State’in kodu benzer. Strategy’yi çağıran seçer, State’te geçişi nesnenin kendisi yapar.

Adını duyman yeterli olanlar: **Mediator** (nesneler merkezden konuşur), **Iterator** (`for-each`’in temeli), **Visitor** (ağaç yapısına yeni işlem, AST araçları), **Memento** (durum kopyası, geri alma).

### Observer, doğru haliyle

```java
public record OrderPlaced(Long orderId) {}

@Service
class OrderService {
  private final OrderRepository repo;
  private final ApplicationEventPublisher events;
  OrderService(OrderRepository repo, ApplicationEventPublisher events) {
    this.repo = repo;
    this.events = events;
  }
  @Transactional
  public void place(Order o) {
    repo.save(o);
    events.publishEvent(new OrderPlaced(o.getId()));
  }
}

@Component
class MailListener {
  @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
  void on(OrderPlaced e) { /* onay maili */ }
}
```

==Düz `@EventListener` commit’ten önce çalışır: transaction geri alınırsa müşteriye olmayan siparişin maili gider.== `AFTER_COMMIT` bunu önler. Transaction yoksa bu listener varsayılan olarak hiç çalışmaz.

Process commit’ten hemen sonra ölürse event kaybolur. Kaybolmaması gerekiyorsa outbox tablosu kullanılır.

## Aklında kalsın

- Büyüyen `if/else` Strategy adayıdır.
- Java’da strateji bir lambda olabilir.
- Strategy’yi çağıran, State’i nesne değiştirir.
- Mail gibi yan etkiler commit’ten sonra.

## Tuzaklar

- Her `if` için pattern kurmak.

## Devamı sorulabilir

- Redux reducer hangi pattern’lere benzer?
- Listener yavaşsa sipariş isteği neden uzar?
