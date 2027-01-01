---
id: be-lang-references
baslik: Referans türleri ve ThreadLocal: bu filter neden kullanıcı sızdırıyor?
soru_en: Compare strong, soft, weak and phantom references. Why does this filter leak one user's data into another request?
konu: java
zorluk: zor
onem: ek
tur: hata-bul
dakika: 5
etiketler: ["java","weakreference","threadlocal","memory-leak"]
kaynaklar: ["sbe:be-lang-references"]
ilgili: ["be-jvm-gc","be-spring-async","be-conc-virtual-threads"]
sahip: w4
---
## Soru

Bu filter production’da bazen bir kullanıcının bilgisini başka isteğe taşıyor. Nedenini bul. Sonra dört referans türünü açıkla.

```java
static final ThreadLocal<RequestContext> CTX = new ThreadLocal<>();

void doFilter(Request req, Response res, Chain chain) {
  if (req.hasUser()) CTX.set(new RequestContext(req.userId()));
  chain.doFilter(req, res);
}
```

## İpuçları

1. Tomcat thread’i isteğin sonunda ölür mü?
2. Kullanıcısı olmayan istek aynı thread’e düşerse `CTX.get()` ne döner?
3. Değer thread’in içinde saklanır. Thread yaşadıkça GC onu silebilir mi?

## Kısa cevap

Pool thread’i yeniden kullanır, `ThreadLocal` değeri de thread ile birlikte kalır. Sonraki istek eski kullanıcının bağlamını görür. ==`finally` içinde `remove()` çağırmak zorunludur; aksi hem veri sızıntısı hem memory leak’tir.==

## Cevap

### Düzeltme

```java
void doFilter(Request req, Response res, Chain chain) {
  try {
    if (req.hasUser()) CTX.set(new RequestContext(req.userId()));
    chain.doFilter(req, res);
  } finally {
    CTX.remove();
  }
}
```

Spring’in `SecurityContextHolder`’ı ve transaction bağlamı da varsayılan olarak `ThreadLocal` kullanır. `@Async` ile başka thread’e geçince kullanıcının ve transaction’ın kaybolması bu yüzdendir.

Java 25’te kalıcı olan `ScopedValue` bu hatayı tasarımla önler. Değer yalnız blok boyunca vardır:

```java
static final ScopedValue<RequestContext> CTX = ScopedValue.newInstance();
ScopedValue.where(CTX, ctx).run(() -> handle(req));
```

### Dört referans türü

| Tür | GC ne yapar | Kullanım |
|---|---|---|
| Strong | Ulaşılabildikçe silmez | Normal değişken |
| `SoftReference` | Bellek daralınca siler | Basit cache, davranışı öngörülemez |
| `WeakReference` | Başka güçlü referans yoksa ilk fırsatta siler | `WeakHashMap`, nesneye ek bilgi bağlamak |
| `PhantomReference` | `get()` hep `null` döner, silinince haber verir | `Cleaner` ile native kaynak temizliği |

```java
WeakReference<byte[]> ref = new WeakReference<>(new byte[1024]);
System.gc();                       // yalnız öneri
System.out.println(ref.get());     // çoğu zaman null
```

Uygulama cache’i için `SoftReference` yerine boyutu ve süresi belli bir cache seç, örneğin Caffeine.

`ThreadLocalMap` anahtarı zayıf, **değeri güçlü** referansla tutar. `ThreadLocal` nesnesi silinse bile değer bir süre kalabilir.

## Aklında kalsın

- `set` varsa `finally` içinde `remove` olmalı.
- Weak: güçlü referans yoksa silinir. Soft: bellek daralınca silinir.
- `ScopedValue` bloğun sonunda kendisi biter.

## Tuzaklar

- `CTX.set(null)` ile temizlediğini sanmak. Kayıt map’te kalır.

## Devamı sorulabilir

- JavaScript’teki `WeakMap` hangisine benzer?
- Log’daki `MDC` neden temizlenmeli?
