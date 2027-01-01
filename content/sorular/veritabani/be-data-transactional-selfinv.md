---
id: be-data-transactional-selfinv
baslik: @Transactional neden bazen hiç çalışmaz? Self-invocation nasıl çözülür?
soru_en: Why does @Transactional sometimes have no effect? What is self-invocation and how do you fix it?
konu: veritabani
zorluk: orta
onem: sart
tur: hata-bul
dakika: 6
etiketler: ["spring","transactional","proxy","aop","self-invocation"]
kaynaklar: ["sbe:be-data-transactional-selfinv"]
ilgili: ["be-data-transactional","be-data-transactional-rollback"]
sahip: w5
---
## Soru

`register` çağrılıyor, `save` içinde hata çıkıyor, ama ilk kayıt veritabanında kalıyor. Neden? `@Transactional`’ın çalışmadığı diğer durumlar neler?

```java
@Service
public class UserService {
  public void register(User u) {
    save(u);
  }

  @Transactional
  public void save(User u) {
    userRepo.save(u);
    profileRepo.save(new Profile(u));   // burada hata çıkıyor
  }
}
```

## İpuçları

1. Transaction’ı başlatan sınıfın kendisi değil, önündeki proxy’dir.
2. `save(u)` aslında `this.save(u)` demek. Burada `this` proxy mi, gerçek nesne mi?
3. Çağrının bean’in dışından gelmesi için metodu nereye taşırsın?

## Kısa cevap

`@Transactional` proxy ile çalışır ve yalnızca dışarıdan gelen çağrıyı yakalar. ==`this.save()` proxy’yi atlar, bu yüzden transaction hiç başlamaz.== En temiz çözüm transactional metodu ayrı bir bean’e taşımaktır.

## Cevap

### Ne oldu?

![Self-invocation tuzağı ve çözümü](img/28-be-self-invocation.gif)

```text
controller -> proxy.register()      annotation yok, doğrudan geçer
                -> this.save()      gerçek nesne, proxy görmez
```

Ortak transaction olmadığı için her repository çağrısı kendi transaction’ında commit edilir. İkinci çağrı hata verince birincisi kalıcı olmuştur.

### Çözümler

```java
// 1. Ayrı bean: en temiz
@Service
class RegistrationService {
  private final UserWriter writer;
  public void register(User u) { writer.save(u); }   // proxy üzerinden geçer
}

// 2. Dış metodu transactional yap
@Transactional
public void register(User u) { save(u); }

// 3. Sınırı kodla çiz
public void register(User u) {
  transactionTemplate.executeWithoutResult(status -> save(u));
}
```

`TransactionTemplate`, metodun yalnızca bir bölümü transaction içinde olacaksa da iyidir: önce dış API’yi çağır, sonra kısa bir transaction aç.

Bean’e kendisini `@Lazy` ile inject etmek ve `AopContext.currentProxy()` de çalışır. İkisi de kodu dolaştırır, ilk üç yolu tercih et.

### Çalışmamasının diğer sebepleri

| Sebep | Açıklama |
|---|---|
| Metot `private` ya da `final` | Proxy alt sınıfı onu değiştiremez |
| Nesne `new` ile oluşturulmuş | Spring bean’i değil, proxy yok |
| Hata yakalanıp yutulmuş | Proxy hatayı görmez, commit eder |
| Checked exception fırlatılmış | Varsayılan davranış commit’tir |
| `@PostConstruct` içinden çağrılmış | Proxy henüz devrede değildir |
| Yanlış transaction manager | Birden çok veritabanında sık görülür |

==Spring 6’dan beri sınıf tabanlı proxy’lerde `protected` ve paket içi metotlar da transactional olabilir.== “Yalnızca public çalışır” bilgisi eskidir. Interface tabanlı proxy’de metot hâlâ `public` olmalı.

### Aynı kural başka yerde

`@Async`, `@Cacheable` ve `@Retryable` da proxy ile çalışır. Sınıf içinden çağrılınca hepsi sessizce etkisiz kalır.

### Nasıl anlarsın?

```text
logging.level.org.springframework.transaction.interceptor=TRACE
```

Logda metot için transaction açıldığını görmüyorsan proxy devrede değildir. Testte `TransactionSynchronizationManager.isActualTransactionActive()` de söyler.

## Aklında kalsın

- Proxy yalnızca dışarıdan gelen çağrıyı görür.
- En temiz çözüm ayrı bean.
- `private` ve `final` metot proxy’lenemez.
- Aynı kural `@Async` ve `@Cacheable` için de geçerli.

## Tuzaklar

- Annotation’ı `private` metoda koyup çalıştığını varsaymak.
- Test sınıfı `@Transactional` olduğu için sorunu testte görmemek.

## Devamı sorulabilir

- Spring hangi durumda JDK proxy, hangi durumda CGLIB kullanır?
- `@Transactional` ve `@Async` aynı metotta olursa transaction hangi thread’de açılır?
