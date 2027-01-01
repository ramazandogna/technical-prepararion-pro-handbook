---
id: docker-stop-graceful-shutdown
baslik: Her dağıtımda birkaç istek kopuyor ve docker stop 10 saniye sürüyor
soru_en: Every deploy drops a few requests and docker stop always takes 10 seconds. What is happening, and how do you shut down gracefully?
konu: devops
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 7
etiketler: ["docker","signals","graceful-shutdown","node","kubernetes","sigterm"]
kaynaklar: ["repo:software-engineering-roadmap/gates/03-linux.md"]
ilgili: ["ops-health-checks","ops-dockerfile-multistage","os-linux-signals-permissions","ops-deployment-strategies"]
sahip: w6
---
## Soru

Her dağıtımda kullanıcılar birkaç `502` görüyor. `docker stop api` da her seferinde tam **10 saniye** sürüyor. Bu iki belirti neyi söylüyor? Node.js uygulamasını düzgün kapanacak hale getir.

```text
CMD npm start
```

## İpuçları

1. `docker stop` önce hangi sinyali yollar, 10 saniye sonra hangisini?
2. Sinyal container’daki hangi sürece gider?
3. PID 1, handler tanımlamadığı `SIGTERM`’e normal süreçler gibi tepki verir mi?
4. Açık istek varken `process.exit(0)` çağırırsan client ne görür?

## Kısa cevap

Tam 10 saniye, `SIGTERM`’e kimsenin cevap vermediğini ve Docker’ın süre dolunca `SIGKILL` yolladığını gösterir. Uygulama PID 1 olarak çalışmalı, `SIGTERM` gelince yeni bağlantıyı bırakıp açık istekleri bitirmelidir. ==Düzgün kapanış: trafiği kes, eldekini bitir, kaynakları kapat, çık.==

## Cevap

### Ne oluyor?

```text
docker stop -> SIGTERM -> PID 1 = sh/npm
                            uygulamaya ulaşmıyor ya da handler yok
            -> 10 sn bekle
            -> SIGKILL       açık istekler kopar -> proxy 502 döner
```

PID 1 özeldir: çekirdek, PID 1’e kendi namespace’i içinden gelen ve handler’ı olmayan sinyali uygulamaz. Dışarıdan gelen `SIGTERM` için de varsayılan “sonlan” davranışı PID 1’de çalışmaz. Handler yazmadıysan `SIGTERM` yok sayılır.

### Düzeltme

```text
CMD ["node", "dist/main.js"]
```

```js
import http from 'node:http'

const server = http.createServer(app)
server.listen(3000)

let closing = false
async function shutdown(signal) {
  if (closing) return
  closing = true
  console.log(`${signal} alındı, kapanıyor`)

  // emniyet: süre dolarsa zorla çık
  setTimeout(() => process.exit(1), 8000).unref()

  server.close(async () => {        // yeni bağlantı alma, açık istekleri bitir
    await worker.close()            // kuyruk: yeni job alma, eldekini bitir
    await redis.quit()
    await pool.end()
    process.exit(0)
  })
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
```

Zorla çıkma süresi (8 sn), orkestratörün süresinden (10 sn) kısa olmalı. WebSocket ve SSE bağlantıları kendiliğinden bitmez, onları ayrıca kapat, yoksa `server.close` tamamlanmaz.

Spring Boot’ta web sunucusunun düzgün kapanması güncel sürümlerde varsayılandır. Süreyi `spring.lifecycle.timeout-per-shutdown-phase` belirler.

### Load balancer ile yarış

Uygulama doğru kapansa bile proxy birkaç saniye daha istek yollayabilir. Kubernetes’te pod’un trafikten çıkarılması ile `SIGTERM` paralel yürür. Sıra şöyle olmalı:

```text
1. readiness 503 döner / instance havuzdan çıkarılır
2. kısa bekleme (ör. 5 sn), yoldaki istekler hâlâ kabul edilir
3. server.close, eldekiler biter
4. çıkış, toplam süre terminationGracePeriodSeconds içinde
```

```yaml
spec:
  terminationGracePeriodSeconds: 30
  containers:
    - name: api
      lifecycle:
        preStop:
          sleep: { seconds: 5 }
```

### Sına

```bash
curl -s localhost:3000/yavas &        # 3 sn süren istek
sleep 0.5; time docker stop api       # ~3 sn sürmeli, curl cevap almalı
docker inspect --format '{{.State.ExitCode}}' api   # 0
```

Çıkış kodu 137 ise hâlâ `SIGKILL` yiyorsun, 143 ise süreç `SIGTERM` ile, temizlik yapmadan sonlandı (ör. `--init` var ama handler yok).

==`SIGKILL` her zaman olabilir: makine çöker, bellek biter.== Düzgün kapanış hata sayısını azaltır, doğruluğu sağlamaz. Yarım kalan iş için idempotency ve kuyruk kirası yine gerekir.

### Zombie süreçler

Uygulaman alt süreç başlatıyorsa (Chromium, ffmpeg) PID 1 onların çıkış bilgisini toplamalıdır, yoksa zombie birikir. `docker run --init` ya da Compose’ta `init: true` küçük bir init süreci ekler ve sinyali uygulamaya iletir.

## Aklında kalsın

- Tam 10 saniye = kimse `SIGTERM` dinlemiyor.
- Exec biçimli `CMD`, handler, süre sınırı.
- Önce trafikten çık, sonra kapan.
- Alt süreç varsa `--init`.

## Tuzaklar

- `SIGTERM` gelince hemen `process.exit(0)`.
- Kapanış süresini en uzun istekten kısa tutmak.

## Devamı sorulabilir

- Worker’da 10 dakikalık iş sürerken dağıtım yapman gerekirse?
- `nodemon` ya da `ts-node` ile üretimde çalışmak sinyalleri nasıl etkiler?
