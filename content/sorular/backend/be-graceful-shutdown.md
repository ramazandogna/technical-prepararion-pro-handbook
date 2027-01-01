---
id: be-graceful-shutdown
baslik: Deploy sırasında istekler neden 502 alıyor? Graceful shutdown nasıl yazılır?
soru_en: Requests fail with 502 during every deploy. What is graceful shutdown and how do you implement it in Node?
konu: backend
zorluk: orta
onem: iyi
tur: kod
dakika: 7
etiketler: ["node","sigterm","kubernetes","deploy","docker"]
kaynaklar: ["repo:fullstack-interview-prep/06-nodejs-express-api/README.md"]
ilgili: ["be-async-error-handling","be-node-cluster-scaling","net-timeouts-keepalive"]
sahip: w5
---
## Soru

Her deploy’da birkaç istek **502** alıyor. Graceful shutdown nedir? Node servisinde nasıl yazarsın, Kubernetes’te nelere dikkat edersin?

## İpuçları

1. Kubernetes süreci öldürmeden önce bir sinyal gönderir. Hangisi?
2. Sinyal geldiğinde devam eden istekler, açık keep-alive bağlantılar ve veritabanı havuzu var. Hangi sırayla kapanmalı?
3. Load balancer bu pod’un kapandığını aynı anda mı öğrenir?

## Kısa cevap

`SIGTERM` gelince yeni istek almayı bırakır, devam edenleri bitirir, sonra veritabanı ve kuyruk bağlantılarını kapatıp çıkarım. Takılan istekler için bir süre sınırı koyarım. ==Kubernetes’te trafik birkaç saniye daha gelebildiği için dinlemeyi hemen kapatmam, önce kısa bir süre beklerim.==

## Cevap

### Kod

```ts
const server = app.listen(3000)
let shuttingDown = false

app.get('/ready', (_req, res) => res.sendStatus(shuttingDown ? 503 : 200))

async function shutdown(signal: string) {
  if (shuttingDown) return
  shuttingDown = true
  logger.info({ signal }, 'kapanıyor')

  setTimeout(() => {
    logger.error('süre doldu, zorla çıkılıyor')
    process.exit(1)
  }, 25_000).unref()

  await sleep(5_000)                          // load balancer bizi listeden çıkarsın
  await new Promise<void>((r) => server.close(() => r()))   // devam edenler bitsin
  await worker.close()                        // kuyruk: elindeki işi bitir
  await pool.end()                            // en son veritabanı
  process.exit(0)
}

process.on('SIGTERM', () => void shutdown('SIGTERM'))
process.on('SIGINT', () => void shutdown('SIGINT'))
```

==Sıra önemlidir: önce trafik, en son veritabanı.== Havuzu önce kapatırsan devam eden istekler hata alır.

`server.close()` Node 19’dan beri boştaki keep-alive bağlantıları da kapatır. WebSocket ve SSE bağlantıları kendiliğinden bitmez, istemciye “yeniden bağlan” mesajı gönderip kapat.

### Kubernetes zaman çizgisi

```text
pod "Terminating" ──┬── SIGTERM uygulamaya gelir
                    └── pod, servis listesinden çıkarılır   (aynı anda, birkaç saniye sürer)
30 sn sonra (terminationGracePeriodSeconds) ── SIGKILL
```

İki iş paralel yürüdüğü için sinyalden sonra da istek gelir. Beklemeyi kodda ya da `preStop` ile yap:

```yaml
spec:
  terminationGracePeriodSeconds: 40
  containers:
    - name: api
      lifecycle:
        preStop:
          sleep:
            seconds: 5
      readinessProbe:
        httpGet: { path: /ready, port: 3000 }
```

İkisinden birini seç. Toplam süre grace period’dan kısa olmalı.

### Sinyal uygulamaya ulaşıyor mu?

```text
CMD npm start              npm ya da shell araya girer, sinyal kaybolabilir
CMD ["node", "server.js"]  Node doğrudan alır
```

Container içinde PID 1 olan süreç sinyali kendisi işlemelidir. Dinleyici yazmazsan `SIGTERM` etkisiz kalabilir ve 30 saniye sonra zorla öldürülürsün. `docker run --init` ya da `tini` da yardımcı olur.

### NestJS ve Spring

- NestJS: `app.enableShutdownHooks()`, sonra `onModuleDestroy` ve `onApplicationShutdown`.
- Spring Boot: graceful shutdown 3.4’ten beri varsayılan. Süre: `spring.lifecycle.timeout-per-shutdown-phase`.

### Yine de yarım kalabilir

`SIGKILL`, elektrik kesintisi ve bellek aşımı uyarı vermez. Bu yüzden işler idempotent olmalı, kuyruk yarım kalan işi başka worker’a verebilmeli.

## Aklında kalsın

- `SIGTERM`: bekle, trafiği bitir, kaynakları kapat.
- Veritabanı en son.
- Süre sınırı koy.
- Sinyalin Node’a ulaştığını dene.

## Tuzaklar

- `SIGTERM` gelince hemen `process.exit()` çağırmak.
- Liveness probe’u da 503 yapıp pod’un erken öldürülmesine yol açmak.

## Devamı sorulabilir

- Liveness ile readiness arasındaki fark nedir?
- 10 dakika süren iş yapan worker’ı nasıl kapatırsın?
