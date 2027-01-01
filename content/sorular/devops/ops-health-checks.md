---
id: ops-health-checks
baslik: Kısa bir Redis kesintisi neden bütün pod’ları yeniden başlattı?
soru_en: Your /health endpoint checks Postgres, Redis and a third-party API, and it is used as the liveness probe. During a short Redis outage all pods restarted repeatedly. Which change is correct?
konu: devops
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 6
etiketler: ["health-check","kubernetes","graceful-shutdown","spring","redis"]
kaynaklar: ["ios:ops-health-checks","sbe:be-ops-health-checks"]
ilgili: ["docker-stop-graceful-shutdown","be-ops-k8s","ops-deployment-strategies"]
sahip: w6
---
## Soru

API’nin `/health` ucu PostgreSQL’i, Redis’i ve bir üçüncü parti API’yi kontrol ediyor. Kubernetes bunu **liveness** probe olarak kullanıyor. Kısa bir Redis kesintisinde **bütün pod’lar tekrar tekrar yeniden başladı**. Hangi değişiklik doğru?

- **A)** Liveness yalnız sürecin cevap verdiğini kontrol etsin. Bağımlılık kontrolü readiness’e taşınsın, hazır olmayan pod yeniden başlamadan trafikten çıksın.
- **B)** Liveness timeout’u 60 saniyeye çıkarılsın.
- **C)** Health check’ler kaldırılsın, süreç çökünce orkestratör zaten görür.
- **D)** Üçüncü parti API kontrolü de liveness’e eklensin.

## İpuçları

1. Pod’u yeniden başlatmak Redis’i düzeltir mi?
2. Kilitlenmiş ama çökmemiş bir süreci orkestratör nasıl fark eder?
3. “Yeniden başlat” ile “trafik gönderme” iki ayrı karar. Hangi probe hangisini verir?

## Kısa cevap

Doğru cevap A. Liveness “süreç takıldı mı, yeniden başlatayım mı?”, readiness “şu an trafik alabilir mi?” sorusudur. ==Liveness’e dış bağımlılık koymak, başkasının kesintisini kendi yeniden başlatma fırtınana çevirir.==

## Cevap

### Ne oldu?

```text
Redis 1 dk kapalı -> /health 500 -> liveness başarısız -> bütün pod'lar restart
   -> soğuk açılış, boş cache, yeni bağlantılar -> Redis dönse de yük artmış
```

### Şıklar

- **A doğru.**
- **B yanlış.** Yeniden başlatmayı geciktirir, anlamı düzeltmez. Gerçekten takılan süreç de geç fark edilir.
- **C yanlış.** Deadlock’taki ya da event loop’u tıkanmış süreç çökmez, cevap veremediği halde trafik almaya devam eder.
- **D yanlış.** Başkasının kesintisi seni daha da çok yeniden başlatır.

### Üç probe

| Probe | Soru | Başarısızsa | İçinde ne var |
|---|---|---|---|
| Startup | Açılış bitti mi? | Bekler, sonunda yeniden başlatır | Uzun açılan uygulama |
| Liveness | Takıldı mı? | Container yeniden başlar | Ucuz, yerel kontrol |
| Readiness | Trafik alabilir mi? | Service’ten çıkar, yaşar | Isınma, kapanış, kendine özel kritik bağımlılık |

```yaml
startupProbe:
  httpGet: { path: /livez, port: 3000 }
  periodSeconds: 5
  failureThreshold: 30        # açılış için 150 sn'ye kadar
livenessProbe:
  httpGet: { path: /livez, port: 3000 }
  periodSeconds: 10
readinessProbe:
  httpGet: { path: /readyz, port: 3000 }
  periodSeconds: 5
```

```ts
let shuttingDown = false
app.get('/livez', (_req, res) => res.sendStatus(200))
app.get('/readyz', async (_req, res) => {
  if (shuttingDown) return res.sendStatus(503)
  const ok = await dbReachable() // kısa timeout, sonucu birkaç saniye cache'le
  res.sendStatus(ok ? 200 : 503)
})
```

### Readiness’te de ölçülü ol

Veritabanı bütün pod’lar için ortaksa, o düşünce hepsi aynı anda trafikten çıkar ve kullanıcı anlamlı bir hata yerine boş bir 503 görür. Redis yalnız cache ise readiness’e koyma, veritabanına düşerek çalış. ==Readiness’e, yokluğunda hiçbir işe yaramayacağın bağımlılığı koy.==

### Spring Boot

Actuator uçları hazırdır: `/actuator/health/liveness` ve `/actuator/health/readiness`. Güncel sürümlerde probe’lar varsayılan olarak açıktır, `management.endpoint.health.probes.enabled` ile yönetilir. Dış sistemler readiness’e kendiliğinden eklenmez, bilerek eklersin:

```yaml
management.endpoint.health.group.readiness.include: readinessState,db
spring.lifecycle.timeout-per-shutdown-phase: 30s
```

`server.shutdown=graceful` artık varsayılandır, ayrıca yazman gerekmez. Eski sürümlerde açman gerekiyordu.

### Graceful shutdown ile bağı

`SIGTERM` gelince: readiness’i düşür, yeni bağlantı alma, açık istekleri bitir, havuzları kapat, süre dolmadan çık. Kubernetes trafiği kesme ile `SIGTERM` gönderme işini paralel yürütür. Bu yüzden birkaç saniyelik `preStop` beklemesi, hâlâ yolda olan isteklerin kapalı pod’a düşmesini önler.

### Kubernetes dışında

Docker’ın `HEALTHCHECK`’i container’ı yalnız `unhealthy` işaretler, düz Docker onu kendiliğinden yeniden başlatmaz. Load balancer’ın health check’i ise readiness anlamı taşır.

## Aklında kalsın

- Liveness yeniden başlatır, readiness trafikten çıkarır.
- Liveness ucuz ve yerel.
- Ortak bağımlılık readiness’te bile dikkat ister.
- Kapanış readiness ile başlar.

## Tuzaklar

- Aynı `/health` ucunu iki probe’da kullanmak.
- Her probe’da ağır sorgu çalıştırıp veritabanını yormak.

## Devamı sorulabilir

- Liveness, tıkanmış event loop’u nasıl yakalar?
- Açılışı 90 saniye süren uygulamada hangi probe gerekir?
