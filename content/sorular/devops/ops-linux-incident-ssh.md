---
id: ops-linux-incident-ssh
baslik: Sunucuda ENOSPC ve Redis MISCONF var. Ne yaparsın?
soru_en: Users report errors. You SSH in and see a full disk, ENOSPC in the API and MISCONF in Redis. Walk through how you investigate and what you fix, now and long term.
konu: devops
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 8
etiketler: ["linux","docker","redis","incident","logs"]
kaynaklar: ["ios:ops-linux-incident-ssh"]
ilgili: ["be-ops-linux","linux-log-analizi-tek-satir","os-inodes-file-descriptors"]
sahip: w6
---
## Soru

Kullanıcılar hata ve yavaşlık bildiriyor. SSH ile girdin, şunu gördün. Nasıl incelersin, şimdi neyi, uzun vadede neyi düzeltirsin?

```bash
$ df -h /
Filesystem      Size  Used Avail Use% Mounted on
/dev/vda1        50G   50G     0 100% /

$ docker logs api --tail 3
Error: ENOSPC: no space left on device, write
Error: ENOSPC: no space left on device, write
[ioredis] Unhandled error event: MISCONF Redis is configured to save RDB snapshots...

$ uptime
 10:42:01 up 87 days,  load average: 7.91, 7.40, 6.95   # 4 vCPU
```

## İpuçları

1. İki farklı hata aynı nedene işaret ediyor olabilir mi?
2. Docker çalışan bir makinede diski en çok ne doldurur?
3. Hâlâ açık tutulan bir log dosyasını silersen yer gerçekten boşalır mı?
4. Hangi temizlik komutu veritabanı verisini de silebilir?

## Kısa cevap

Kök neden dolu disk: uygulama yazamıyor, Redis de snapshot alamadığı için yazmayı reddediyor. Önce yerin nereye gittiğini salt okunur komutlarla bulur, kullanılmayan image’ları temizler, açık log’u `truncate` ederim. ==Kalıcı çözüm log rotasyonu ve disk alarmıdır.==

## Cevap

### Belirtileri bağla

```text
disk %100 -> uygulama yazamaz       -> ENOSPC
          -> Redis RDB kaydedemez   -> MISCONF, yazmaları reddeder
          -> yeniden deneme ve I/O bekleme -> 4 çekirdekte load ≈ 8
```

Load average Linux’ta çalışmayı bekleyen süreçlerle birlikte diski bekleyenleri de sayar. Yüksek olması tek başına CPU sorunu demek değildir.

### Önce bak, sonra dokun

```bash
sudo du -xh --max-depth=1 / | sort -h | tail        # yer nerede?
docker system df                                    # image, container, volume, build cache
sudo find /var/lib/docker/containers -name '*-json.log' -size +500M -exec ls -lh {} \;
sudo journalctl --disk-usage
sudo lsof +L1                                       # silinmiş ama hâlâ açık dosyalar
df -i /                                             # inode bitti mi?
```

Olağan şüpheliler: sınırsız büyüyen Docker JSON log’ları, her dağıtımdan kalan eski image’lar, build cache, core dump. `df -i` yüzde 100 ise yer vardır ama yeni dosya açılamaz; milyonlarca küçük dosya ara.

### Şimdi düzelt

```bash
docker image prune -a                   # hiçbir container'ın kullanmadığı image'lar
docker builder prune                    # build cache
sudo truncate -s 0 /var/lib/docker/containers/<id>/<id>-json.log
sudo journalctl --vacuum-size=500M
```

==Açık tutulan dosyayı `rm` ile silmek yer açmaz, süreç kapanana kadar blok serbest kalmaz.== Bu yüzden log’u `truncate` ile boşalt. Log’un son bölümü olay incelemesinde gerekecekse önce başka makineye kopyala. `image prune -a` eski sürümlerin image’ını da siler, geri dönüş için registry’de durduğundan emin ol.

`docker system prune --volumes` ve `docker volume prune` komutlarından uzak dur, veri volume’da.

### Doğrula

- `df -h` düşmüş olmalı.
- Redis yeni bir snapshot başarıyla alınca yazmaya kendiliğinden döner: `redis-cli BGSAVE`, sonra `redis-cli INFO persistence`.
- Health check ve hata oranı normale dönmeli.

`stop-writes-on-bgsave-error no` ayarı belirtiyi susturur, ama o sırada Redis çökerse son snapshot’tan sonrası kaybolur.

### Bir daha olmasın

Docker’ın varsayılan `json-file` log sürücüsü rotasyon yapmaz. `/etc/docker/daemon.json`:

```json
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" }
}
```

Ayar Docker yeniden başlayınca ve yalnız **yeni oluşturulan** container’larda geçerli olur. `local` sürücüsü rotasyonu kendiliğinden yapar.

- Dağıtımın sonuna eski image temizliği ekle.
- Disk ve inode için yüzde 80’de uyarı, yüzde 90’da çağrı.
- Veritabanı verisini ayrı diske al, log veritabanını durduramasın.
- Kısa postmortem yaz: zaman çizelgesi, kök neden, etki, aksiyonlar.

## Aklında kalsın

- Farklı hatalar, tek kök neden.
- Önce salt okunur komutlar.
- Açık log’u `truncate` et, silme.
- Volume’a dokunma.
- Rotasyon, temizlik, alarm.

## Tuzaklar

- Yer açıp olayı kapatmak. Aynı hızla yine dolar.
- Panikle sunucuyu yeniden başlatmak. Kanıt gider, disk dolu kalır.

## Devamı sorulabilir

- Bir OOM kill’in nedenini nasıl bulursun?
- Sunucu runbook’una neler yazarsın?
