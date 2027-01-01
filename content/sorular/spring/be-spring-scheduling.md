---
id: be-spring-scheduling
baslik: @Scheduled iş üç pod’da üç kez çalışıyor. Nasıl önlersin?
soru_en: Your @Scheduled job runs once per pod. How do you make sure it runs only once, and what happens if a pod dies in the middle?
konu: spring
zorluk: orta
onem: ek
tur: tasarim
dakika: 5
etiketler: ["spring","scheduled","shedlock","kubernetes","postgresql"]
kaynaklar: ["sbe:be-spring-scheduling"]
ilgili: ["be-api-background-jobs","be-api-idempotency","be-spring-async"]
sahip: w4
---
## Soru

Gece 03.00’teki hesap kapatma işi 3 pod’da 3 kez çalışıyor. Nasıl tek çalıştırırsın? İşi yapan pod yarıda ölürse ne olur?

## İpuçları

1. Pod’lar birbirini tanımaz. Ortak gördükleri şey nedir?
2. Kilidi alan pod ölürse kilit sonsuza kadar kalmamalı.
3. Kilit yine de iki kez çalışmayı tamamen önleyemezse son güvence nedir?

## Kısa cevap

`@Scheduled` her instance’ta ayrı çalışır. ShedLock ile veritabanında ortak bir kilit alırım ya da işi Kubernetes CronJob’a taşırım. ==Kilidin süresi dolabileceği için işin kendisi de idempotent olmalı: iki kez çalışsa da sonuç aynı kalmalı.==

## Cevap

### ShedLock

```java
@Configuration
@EnableScheduling
@EnableSchedulerLock(defaultLockAtMostFor = "30m")
class SchedulingConfig {
  @Bean
  LockProvider lockProvider(DataSource ds) {
    return new JdbcTemplateLockProvider(JdbcTemplateLockProvider.Configuration.builder()
        .withJdbcTemplate(new JdbcTemplate(ds))
        .usingDbTime()
        .build());
  }
}

@Scheduled(cron = "0 0 3 * * *", zone = "Asia/Tokyo")
@SchedulerLock(name = "dailySettlement", lockAtMostFor = "30m", lockAtLeastFor = "1m")
public void dailySettlement() {
  settlementService.run(LocalDate.now(ZoneId.of("Asia/Tokyo")).minusDays(1));
}
```

- Kilidi bir pod alır, diğerleri beklemez, **atlar**.
- `lockAtMostFor`: pod ölürse kilit en geç bu sürede açılır. İşin en uzun süresinden belirgin biçimde büyük seç. İş bunu aşarsa ikinci pod başlayabilir.
- `lockAtLeastFor`: kısa süren işin, saatleri hafif kayık pod’larda ikinci kez başlamasını önler.
- ShedLock bir scheduler değil, yalnız kilittir. Yarıda kalan işi yeniden başlatmaz.

### Seçenekler

| Yol | Ne zaman |
|---|---|
| ShedLock | Uygulama içinde kalsın, kısa iş |
| Kubernetes CronJob | Uzun iş, ayrı kaynak limiti. `concurrencyPolicy: Forbid` |
| Ayrı worker servisi | Çok sayıda iş, kendi kuyruğu |
| `FOR UPDATE SKIP LOCKED` | İşi pod’lar paylaşsın, hızlansın |

Son seçenek işi tekilleştirmez, bölüştürür:

```sql
UPDATE settlement_jobs SET status = 'RUNNING', started_at = now()
WHERE id IN (
  SELECT id FROM settlement_jobs
  WHERE status = 'PENDING'
  ORDER BY id LIMIT 100
  FOR UPDATE SKIP LOCKED
)
RETURNING id;
```

### Idempotent yap

Hesap kapatma tablosunda `(account_id, settlement_date)` için unique constraint koy ve `INSERT ... ON CONFLICT DO NOTHING` kullan. Pod yarıda ölürse iş yeniden başlatılır, bitmiş hesaplar atlanır.

### Gözden kaçanlar

- `zone` yazmazsan sunucunun saat dilimi kullanılır. Container çoğu zaman UTC’dir, 03.00 işi Tokyo’da 12.00’de çalışır.
- Varsayılan scheduler tek thread’lidir. Uzun bir iş diğerlerini geciktirir: `spring.task.scheduling.pool.size`.
- İşin **çalışmadığını** da fark etmelisin. Son başarılı çalışma zamanına alarm kur.

## Aklında kalsın

- `@Scheduled` instance başınadır.
- Kilit ve idempotent iş birlikte.
- `zone`’u her zaman yaz.

## Tuzaklar

- Kilidi bellekteki bir `boolean` ile kurmak.

## Devamı sorulabilir

- Kilit süresi dolan ama hâlâ çalışan pod’u nasıl durdurursun?
- Yaz saati uygulayan ülkede 02.30 işi ne olur?
