---
id: be-node-cluster-scaling
baslik: Node tek thread’se 8 çekirdeği nasıl kullanırsın? Cluster mı, worker mı, container mı?
soru_en: Node runs JavaScript on one thread. How do you use all 8 cores: cluster, worker_threads or more containers?
konu: backend
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["node","cluster","worker-threads","olcekleme","pm2"]
kaynaklar: ["repo:fullstack-interview-prep/06-nodejs-express-api/README.md","repo:software-engineering-roadmap/gates/02-node-internals.md"]
ilgili: ["be-libuv-threadpool-cpu-bound","be-graceful-shutdown","db-connection-pooling"]
sahip: w5
---
## Soru

8 çekirdekli makinede Node servisi tek çekirdeği doldurmuş, diğerleri boş. `cluster`, `worker_threads`, `child_process` ve daha fazla container arasında nasıl seçersin?

## İpuçları

1. Sorun çok istek mi, yoksa tek bir isteğin ağır hesabı mı? Çözümleri farklı.
2. Süreçler bellek paylaşır mı? Bellekteki oturum ve cache ne olur?
3. Kubernetes zaten kopya çalıştırıyorsa içeride bir daha kopyalamak ne kazandırır?

## Kısa cevap

Çok istek varsa süreci çoğaltırım: tek makinede `cluster`, Kubernetes’te container başına tek süreç ve daha çok pod. Tek istekte ağır hesap varsa onu `worker_threads`’e taşırım. ==Süreci çoğaltmak toplam kapasiteyi artırır, tek bir ağır isteği hızlandırmaz.==

## Cevap

| | `cluster` | `worker_threads` | `child_process` | Container |
|---|---|---|---|---|
| Birim | Süreç | Aynı süreçte thread | Süreç | Süreç |
| Bellek | Ayrı | Ayrı heap, `SharedArrayBuffer` paylaşılır | Ayrı | Ayrı |
| İyi olduğu iş | Port paylaşıp istek dağıtmak | CPU ağır JavaScript | Başka program çalıştırmak: ffmpeg | Birden çok makine |
| Çökme etkisi | O worker | Ele alınmazsa süreç | O süreç | O pod |

### Cluster

```js
import cluster from 'node:cluster'
import { availableParallelism } from 'node:os'

if (cluster.isPrimary) {
  for (let i = 0; i < availableParallelism(); i++) cluster.fork()
  cluster.on('exit', (worker, code) => {
    if (!worker.exitedAfterDisconnect) {
      console.error('worker öldü', worker.process.pid, code)
      cluster.fork()
    }
  })
} else {
  await import('./server.js')     // hepsi aynı portu dinler
}
```

Primary bağlantıları worker’lara sırayla dağıtır (Windows dışında varsayılan). PM2’nin cluster modu aynı şeyi yapar.

Açılışta hemen çöken worker sonsuz döngüyle yeniden başlamasın, araya artan bekleme koy.

### Süreç çoğalınca ne bozulur?

- Bellekteki oturum, cache ve rate limit sayacı her süreçte ayrıdır. ==Paylaşılan durumu Redis’e taşı.==
- Veritabanı havuzu çarpılır: 8 süreç × 10 = 80 bağlantı.
- Zamanlanmış iş 8 kez çalışır. Tek yerde çalıştır ya da kilit kullan.
- Socket.IO gibi uzun polling kullanan kütüphaneler aynı worker’a dönmek ister.

### Kubernetes’te

Container başına tek süreç daha sade: ölçekleme, sağlık kontrolü ve bellek sınırı tek yerde olur. Çok çekirdekli tek VM’de `cluster` ya da PM2 mantıklıdır.

`os.cpus().length` container’da makinenin bütün çekirdeklerini gösterebilir. 1 CPU sınırlı pod’da 32 worker açarsın. `availableParallelism()` bile CPU kotasını her sürümde hesaba katmayabilir, worker sayısını ortam değişkeniyle ver.

### Önce ölç

Event loop gecikmesi düşük ve CPU boşsa sorun Node değildir, veritabanı ya da dış servistir. Süreç çoğaltmak onu daha da yorar.

## Aklında kalsın

- Çok istek: süreç çoğalt.
- Ağır hesap: `worker_threads`.
- Durumu dışarı al.
- Kubernetes’te container başına tek süreç.

## Tuzaklar

- `cluster` ile tek isteğin hızlanacağını beklemek.
- Bağlantı havuzunu çarpmayı unutmak.

## Devamı sorulabilir

- Her istek için yeni worker thread açmak neden kötü?
- Bir worker’ın yavaş bellek sızıntısını nasıl fark edersin?
