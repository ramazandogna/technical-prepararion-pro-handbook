---
id: ip-explaining-tradeoffs
baslik: İş kuyruğu için neden veritabanı değil Redis seçtin? Ödünleşim nasıl anlatılır?
soru_en: Why did you choose Redis for the job queue instead of just using the database?
konu: mulakat-sureci
zorluk: zor
onem: sart
tur: karsilastirma
dakika: 5
etiketler: ["odunlesim","iletisim","redis","postgresql","bullmq","kuyruk"]
kaynaklar: ["ios:ip-explaining-tradeoffs"]
ilgili: ["beh-dd-scraping-system","beh-conflict-disagreement","ip-thinking-out-loud"]
sahip: w7
---
## Soru

*“İş kuyruğu için neden doğrudan veritabanını değil de Redis’i seçtin?”*

Cevabın savunma gibi değil, kıdemli bir mühendisin değerlendirmesi gibi duyulsun. **Nasıl kurarsın?**

## İpuçları

1. Kararla başla, sonra onu zorlayan kısıtları söyle.
2. Yalnız kazandığını değil, neyden vazgeçtiğini de söyle.
3. En az bir gerçek alternatifin adını ver. PostgreSQL ile kuyruk nasıl yapılırdı?
4. Hangi koşulda tersini seçerdin?

## Kısa cevap

Karar, bağlam, seçenekler, neden, bedel, ne zaman değiştiririm sırasıyla anlatırım. ==Bedelini söylemediğin karar güven vermez.== Redis bize hazır retry ve gecikmeli iş verdi, karşılığında ikinci bir sistemi işletmeyi ve daha zayıf dayanıklılığı kabul ettik.

## Cevap

### Altı parçalı kalıp

**Karar → Bağlam → Seçenekler → Neden → Bedel → Ne zaman değiştiririm**

Örnek cevap:

> *“We used Redis with BullMQ for background jobs (**decision**). We needed retries, delayed jobs and concurrency limits, and Redis was already running for caching (**context**). The alternatives were a Postgres-backed queue with `FOR UPDATE SKIP LOCKED`, or a managed queue (**options**). BullMQ gave us retries, back-off and rate limiting out of the box, without adding write load to the primary database (**why**). The cost is a second stateful system and weaker durability: we had to configure persistence and make jobs idempotent, because a job can run twice after a crash (**cost**). If volume were low, or jobs had to commit with business writes, I'd use a Postgres queue (**revisit**).”*

### Alternatifi gerçekten bil

PostgreSQL kuyruğunda `FOR UPDATE` işi alan worker için satırı kilitler. `SKIP LOCKED` ise diğer worker’ları bekletmeden sıradaki işe geçirir:

```sql
UPDATE jobs SET status = 'running', started_at = now()
WHERE id = (
  SELECT id FROM jobs
  WHERE status = 'queued' AND run_at <= now()
  ORDER BY run_at
  FOR UPDATE SKIP LOCKED   -- başka worker'ın kilitlediği satırı atla
  LIMIT 1
)
RETURNING *;
```

En büyük artısı: işi, sipariş kaydıyla **aynı transaction** içinde ekleyebilirsin. Sipariş geri alınırsa iş de kaybolur. Redis’te bu iki yazma ayrı sistemlerdedir ve biri başarısız olabilir.

| | Redis + BullMQ | PostgreSQL kuyruğu |
| --- | --- | --- |
| Hazır özellik | Retry, gecikme, hız sınırı | Kendin yazarsın ya da kütüphane |
| İş verisiyle aynı transaction | Hayır | Evet |
| İşletme yükü | Ek bir sistem | Var olan veritabanı |
| Çökmede veri kaybı | Persistence ayarına bağlı | Commit edilen kalır |

### Redis yeniden başlarsa?

Persistence kapalıysa bekleyen işler kaybolur. Yazmaları bir log dosyasına ekleyen AOF, varsayılan `everysec` ayarında yaklaşık bir saniyelik yazma kaybı riski bırakır. O an çalışan iş de yeniden alınabilir. ==Bu yüzden iş iki kez çalışmaya dayanıklı olmalıdır.==

### Aynı kalıbı her yerde kullan

`useMemo` kullanmak ya da kullanmamak, SSR ya da SPA, tek servis ya da mikroservis.

## Aklında kalsın

- Kararla ve kısıtla başla.
- En az bir gerçek alternatif karşılaştır.
- Bedeli dürüstçe söyle.
- Ne zaman değiştireceğini ekle.

## Tuzaklar

- Tek gerekçe olarak “sektör standardı” demek.
- Seçimin hiçbir eksisi yokmuş gibi konuşmak.

## Devamı sorulabilir

- Redis yeniden başlarsa o an çalışan işlere ne olur?

## Kaynaklar

- [PostgreSQL: SELECT, SKIP LOCKED](https://www.postgresql.org/docs/current/sql-select.html)
- [Redis persistence](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/)
