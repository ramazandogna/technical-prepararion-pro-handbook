---
id: os-fd-limit-emfile
baslik: “EMFILE: too many open files” hatası neden çıkar, nasıl çözersin?
soru_en: Your Node service starts failing with "EMFILE: too many open files" after a few hours. What is happening and how do you fix it properly?
konu: isletim-sistemi
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 5
etiketler: ["linux","file-descriptor","node","socket","ulimit"]
kaynaklar: ["repo:software-engineering-roadmap/gates/03-linux.md"]
ilgili: ["os-inodes-file-descriptors","net-ports-sockets","os-io-models-epoll"]
sahip: w4
---
## Soru

Servis birkaç saat sonra `EMFILE: too many open files` vermeye başlıyor. Dosya neredeyse hiç açmıyorsun. Ne tükendi, sızıntı mı limit mi olduğunu nasıl ayırırsın?

## İpuçları

1. Linux’ta file descriptor alan tek şey dosya değildir.
2. Sayı zamanla sürekli artıyorsa anlamı ne, trafiğe göre inip çıkıyorsa ne?
3. Her istekte yeni bir HTTP ya da veritabanı client’ı oluşturuyor olabilir misin?

## Kısa cevap

Her socket, pipe ve dosya bir file descriptor tüketir ve process başına bir sınır vardır. ==Sayı trafikten bağımsız sürekli artıyorsa sızıntıdır, limiti yükseltmek yalnız çökmeyi geciktirir.== `/proc/<pid>/fd` ile sayar, türüne bakıp kapanmayan kaynağı bulurum.

## Cevap

### Teşhis

```bash
grep 'open files' /proc/<pid>/limits           # soft ve hard sınır
ls /proc/<pid>/fd | wc -l                      # şu an kaç tane
ls -l /proc/<pid>/fd | awk '{print $NF}' | cut -d: -f1 | sort | uniq -c | sort -rn
ss -tnp | grep "pid=<pid>," | awk '{print $1, $5}' | sort | uniq -c | sort -rn | head
```

Son komut bağlantıları durum ve karşı adrese göre gruplar:

- Aynı adrese yüzlerce `ESTAB`: client yeniden kullanılmıyor.
- Çok sayıda `CLOSE-WAIT`: karşı taraf kapattı, senin kodun kapatmadı. Bu uygulama hatasıdır.

### Tipik neden

```js
// Hatalı: her istekte yeni havuz, hiç kapanmıyor
app.get('/users', async (req, res) => {
  const pool = new Pool({ connectionString })
  const { rows } = await pool.query('SELECT * FROM users LIMIT 50')
  res.json(rows)
})

// Doğru: process başına bir havuz
const pool = new Pool({ connectionString, max: 10 })
app.get('/users', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM users LIMIT 50')
  res.json(rows)
})
```

Diğerleri: `createReadStream` açıp hata yolunda kapatmamak (`stream.pipeline` ikisini de kapatır), binlerce dosyayı `Promise.all` ile aynı anda açmak, kapanmayan WebSocket.

### Limit ne zaman yükseltilir?

WebSocket sunucusu gibi gerçekten çok bağlantı taşıyan serviste. Her bağlantı bir descriptor’dır, 10.000 bağlantı 1024 sınırına sığmaz.

```yaml
# docker compose
services:
  api:
    ulimits:
      nofile: { soft: 65536, hard: 65536 }
```

systemd ile çalışan serviste `LimitNOFILE=65536` yaz. ==Terminaldeki `ulimit -n` yalnız o shell’i ve çocuklarını etkiler, çalışan servisi değil.==

### Kendin üret

```bash
bash -c 'ulimit -n 64; node -e "
  const fs = require(\"fs\")
  for (let i = 0; i < 100; i++) fs.openSync(\"/etc/hosts\")
"'
# Error: EMFILE: too many open files
```

### İzleme

Açık descriptor sayısını metrik olarak topla, sınırın %70’inde alarm kur. Node’un `prom-client` paketi Linux’ta `process_open_fds` metriğini hazır verir.

## Aklında kalsın

- Socket de bir file descriptor’dır.
- Sürekli artış = sızıntı.
- `CLOSE-WAIT` senin kapatmadığın bağlantıdır.
- Client ve havuzu process başına bir kez kur.

## Tuzaklar

- İlk iş olarak limiti yükseltmek.

## Devamı sorulabilir

- `EMFILE` ile `ENFILE` farkı nedir? (Process sınırı ve sistem geneli sınır.)
- Hot reload sırasında veritabanı bağlantıları neden birikir?
