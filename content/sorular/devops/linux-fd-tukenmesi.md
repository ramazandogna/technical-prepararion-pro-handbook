---
id: linux-fd-tukenmesi
baslik: “Too many open files”: limiti artırmak neden çoğu zaman çözüm değil?
soru_en: Your service logs “EMFILE: too many open files”. What is a file descriptor, how do you find the leak, and when is raising the limit right?
konu: devops
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 6
etiketler: ["linux","file-descriptor","ulimit","sockets","node","systemd"]
kaynaklar: ["repo:software-engineering-roadmap/gates/03-linux.md"]
ilgili: ["be-ops-linux","os-inodes-file-descriptors","net-ports-sockets","db-connection-pooling"]
sahip: w6
---
## Soru

Birkaç gündür çalışan Node servisi bu hatayı vermeye başladı, yeni bağlantı da kabul edemiyor. Yeniden başlatınca düzeliyor, iki gün sonra tekrar ediyor. Nasıl teşhis edersin, kodda ne yanlış?

```js
// Error: EMFILE: too many open files, open '/data/reports/8123.csv'
const open = promisify(fs.open), read = promisify(fs.read)

app.get('/reports/:id/first-line', async (req, res) => {
  const fd = await open(`/data/reports/${Number(req.params.id)}.csv`, 'r')
  const { buffer, bytesRead } = await read(fd, Buffer.alloc(200), 0, 200, 0)
  res.send(buffer.subarray(0, bytesRead).toString().split('\n')[0])
})
```

## İpuçları

1. Linux’ta soket de dosya gibi bir numarayla temsil edilir. Hata yalnız dosyalarla mı ilgili?
2. Açılan `fd` nerede kapanıyor?
3. “İki gün sonra tekrar” ifadesi ani yükü mü, birikmeyi mi anlatıyor?
4. Sürecin açık dosyalarını türüne göre nasıl sayarsın?

## Kısa cevap

File descriptor, sürecin açık dosya, soket ya da pipe için tuttuğu numaradır ve süreç başına sınırı vardır. Kod dosyayı açıp kapatmıyor, her istek bir tane sızdırıyor. ==Sayı zamanla sürekli artıyorsa sızıntıdır: limiti büyütmek yalnız çökmeyi geciktirir.==

## Cevap

### Teşhis

```bash
PID=$(pgrep -f dist/main.js)
ls /proc/$PID/fd | wc -l                    # kaç tane açık
grep 'open files' /proc/$PID/limits         # sınır
watch -n 5 "ls /proc/$PID/fd | wc -l"       # artıyor mu?

sudo lsof -p $PID | awk '{print $5}' | sort | uniq -c | sort -rn   # türe göre
sudo lsof -p $PID | awk '$5=="REG" {print $NF}' | sort | uniq -c | sort -rn | head
```

Bu örnekte listede yüzlerce `/data/reports/*.csv` görürsün. Türler yönü gösterir:

| Çoğunluk | Şüpheli |
|---|---|
| `REG` (dosya) | Kapatılmayan dosya |
| `IPv4`, `ESTABLISHED` | Havuzsuz bağlantı, çok client |
| `IPv4`, `CLOSE_WAIT` | Karşı taraf kapattı, senin kodun kapatmadı |
| `a_inode` | Sızan epoll, timer ya da watcher |

### Düzeltme

```js
app.get('/reports/:id/first-line', async (req, res) => {
  const file = await fs.promises.open(`/data/reports/${Number(req.params.id)}.csv`)
  try {
    const { buffer, bytesRead } = await file.read(Buffer.alloc(200), 0, 200, 0)
    res.send(buffer.subarray(0, bytesRead).toString().split('\n')[0])
  } finally {
    await file.close() // hata olsa da çalışır
  }
})
```

Java’da aynı iş `try-with-resources` ile yapılır. Aynı hata türü: her istekte yeni `Redis` ya da `Pool` nesnesi oluşturmak. Client uygulama başına bir kez açılır.

Stream’lerde `pipe` yerine `pipeline` kullan. Client indirmeyi yarıda keserse `pipeline` dosya stream’ini de kapatır.

Düzeltmede sorudaki callback API’si yerine `fs.promises.open` var. Sayı değil `FileHandle` nesnesi döndürür, `close` metodu üstündedir. Kapatmayı unutup çöp toplayıcıya güvenme: Node.js bunu uzun süre uyarıyla kapatıyordu, güncel sürümlerde hata fırlatır.

### Limit ne zaman artırılır?

Sayı trafikle yükselip trafik düşünce iniyorsa sızıntı yoktur. 20.000 WebSocket bağlantısı 20.000 descriptor demektir, 1.024’lük sınır yetmez.

```text
# systemd servisi
[Service]
LimitNOFILE=65535
```

```yaml
# Compose
services:
  api:
    ulimits:
      nofile: { soft: 65535, hard: 65535 }
```

Kabukta `ulimit -n` yazmak yalnız o kabuktan başlayan süreçleri etkiler, systemd servisini etkilemez. Soft sınır geçerli olan, hard sınır yükseltilebilecek tavandır. Node.js açılışta soft sınırı hard sınıra kendisi yükseltir, bu yüzden gerçek değeri `/proc/<pid>/limits` içinden oku.

`EMFILE` süreç sınırı, `ENFILE` bütün sistemin sınırıdır.

### Kendin üret

```bash
( ulimit -n 64; node dist/main.js )     # soft ve hard birlikte 64
for i in $(seq 1 80); do curl -s localhost:3000/reports/1/first-line > /dev/null; done
```

Hatayı bir kez görmek, üretimde tanımanı hızlandırır. ==Descriptor sayısını metrik olarak topla ve sınırın yüzde 80’ine alarm kur.==

## Aklında kalsın

- Dosya, soket, pipe: hepsi descriptor.
- Sürekli artış sızıntı, trafikle inip çıkma kapasite.
- `finally` içinde kapat.
- Sınırı servis tanımında ver, kabukta değil.

## Tuzaklar

- Limiti artırıp konuyu kapatmak.
- `CLOSE_WAIT` birikmesini ağ sorunu sanmak. Kapatmayan senin uygulamandır.

## Devamı sorulabilir

- `TIME_WAIT` ile `CLOSE_WAIT` farkı ne?
- Descriptor’lar bitince health check cevap verebilir mi, neden?
