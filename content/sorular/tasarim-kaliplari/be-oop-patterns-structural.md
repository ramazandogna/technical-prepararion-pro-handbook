---
id: be-oop-patterns-structural
baslik: Adapter, Decorator, Facade ve Proxy’yi nasıl ayırırsın?
soru_en: How do you tell Adapter, Decorator, Facade, Proxy, Composite and Bridge apart? Give a real use for each.
konu: tasarim-kaliplari
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 6
etiketler: ["design-patterns","adapter","decorator","proxy","facade"]
kaynaklar: ["sbe:be-oop-patterns-structural"]
ilgili: ["be-oop-dynamic-proxy","be-oop-patterns-behavioral","be-arch-clean-hexagonal"]
sahip: w4
---
## Soru

Dördü de başka bir nesneyi sarar. Birini diğerinden ayıran nedir? Composite ve Bridge’i de ekle.

## İpuçları

1. Sarılan nesnenin arayüzü değişiyor mu, aynı mı kalıyor?
2. Aynı kalıyorsa amaç davranış eklemek mi, erişimi denetlemek mi?
3. Arkada bir nesne mi var, koca bir alt sistem mi?

## Kısa cevap

==Adapter arayüzü değiştirir, Decorator aynı arayüze davranış ekler, Proxy aynı arayüzle erişimi denetler, Facade bir alt sistemi tek kapıdan sunar.== Composite ağacı tek nesne gibi işletir, Bridge soyutlama ile uygulamayı ayrı geliştirmeyi sağlar.

## Cevap

### Karar tablosu

| Pattern | Arayüz | Amaç | Gerçek örnek |
|---|---|---|---|
| Adapter | Değişir | Uyumsuzu uydur | Dış SDK’yı kendi portuna çevirmek |
| Decorator | Aynı | Davranış ekle | `BufferedInputStream` |
| Proxy | Aynı | Erişimi denetle | `@Transactional`, Hibernate lazy yükleme |
| Facade | Yeni ve sade | Karmaşıklığı gizle | `CheckoutFacade` |
| Composite | Parça ve bütün aynı | Ağacı tek tip işle | Menü, klasör, React ağacı |
| Bridge | İki ayrı hiyerarşi | Bağımsız evrim | `Notification` türleri ve kanalları |

### Adapter

```java
interface ShippingPort { TrackingNo ship(Parcel p); }

class YamatoShippingAdapter implements ShippingPort {
  private final YamatoClient client;
  YamatoShippingAdapter(YamatoClient client) { this.client = client; }

  @Override public TrackingNo ship(Parcel p) {
    var res = client.createShipment(toRequest(p));
    return new TrackingNo(res.getSlipNumber());
  }
}
```

Kargo firması değişince yeni adapter yazarsın, sipariş kodu aynı kalır. Hexagonal mimarideki “port ve adapter” adı buradan gelir.

### Decorator

```java
interface PriceCalculator { long price(Cart c); }

record Base() implements PriceCalculator {
  public long price(Cart c) { return c.subtotal(); }
}
record WithTax(PriceCalculator inner) implements PriceCalculator {
  public long price(Cart c) { return inner.price(c) * 110 / 100; }
}
record WithCoupon(PriceCalculator inner, long off) implements PriceCalculator {
  public long price(Cart c) { return Math.max(0, inner.price(c) - off); }
}

var calc = new WithTax(new WithCoupon(new Base(), 500));  // sıra sonucu değiştirir
```

### Decorator mı, Proxy mi?

Kodları neredeyse aynıdır, niyet ayırır. Decorator’ı **sen** kurar ve zincirlersin. Proxy’yi genelde framework kurar, çağıran varlığını bilmez.

### Adapter mı, Facade mı?

Adapter’da hedef arayüz bellidir, sen uydurursun. Facade’da arayüzü sen tasarlarsın, arkasında birden çok sınıf vardır.

### Bridge

`UrgentNotification` ve `DailyDigest` türlerini, `EmailChannel` ve `SmsChannel` kanallarından ayırırsın. 2 × 2 sınıf yerine 2 + 2 sınıf yazılır, tür kanalı alan olarak tutar. JDBC’nin API ve sürücü ayrımı da bu fikre dayanır.

## Aklında kalsın

- Önce sor: arayüz değişti mi?
- Decorator ekler, Proxy denetler.
- Facade sadeleştirir, Adapter çevirir.

## Tuzaklar

- İsmi bilmek ama hangi sorunu çözdüğünü söyleyememek.

## Devamı sorulabilir

- Express middleware hangi pattern’e benzer?
- React’te higher-order component hangisidir?
