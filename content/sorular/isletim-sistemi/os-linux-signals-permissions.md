---
id: os-linux-signals-permissions
baslik: API yavaş, deploy “permission denied” veriyor. Sunucuda ne yaparsın?
soru_en: You SSH into a production server: the API is slow and deploys fail with "permission denied". Walk me through your triage. And why does docker stop take 10 seconds?
konu: isletim-sistemi
zorluk: zor
onem: iyi
tur: proje
dakika: 10
etiketler: ["linux","docker","signal","permission","incident"]
kaynaklar: ["ios:os-linux-signals-permissions"]
ilgili: ["os-process-states-zombie","os-load-average","ops-linux-incident-ssh","be-ops-linux"]
sahip: w4
---
## Soru

Production sunucusuna bağlandın. API yavaş, bazı deploy’lar `permission denied` ile düşüyor. Hangi komutları hangi sırayla çalıştırırsın, neye bakarsın? Ayrıca `docker stop` neden tam 10 saniye sürüyor?

## İpuçları

1. Genelden özele in: makine, sonra process, sonra uygulama.
2. CPU, bellek, disk, ağ, log: her biri için bir komut seç.
3. Deploy’u kim çalıştırıyor, dosya kimin?
4. 10 saniye rastgele bir sayı değil. Docker önce hangi sinyali yollar?

## Kısa cevap

Önce makinenin yüküne, belleğine ve diskine, sonra en çok tüketen process’e, sonra log’lara bakarım. İzin hatasında dosyanın sahibi ile deploy kullanıcısını karşılaştırırım, `chmod 777` yapmam. ==10 saniye, `SIGTERM`’in cevapsız kalıp Docker’ın `SIGKILL`’e geçmesi demektir.==

## Cevap

### 1. İlk dakika

```bash
uptime                          # load, çekirdek sayısıyla karşılaştır
free -h                         # available
df -h; df -i                    # alan ve inode
top                             # en çok tüketen, %wa
vmstat 1 5                      # swap (si/so), context switch (cs)
ss -tulpn                       # hangi port, hangi process
docker ps; docker stats --no-stream
docker logs --tail 200 api
dmesg -T | tail                 # OOM kaydı
```

Komuttan önce şunu sor: **ne zaman başladı, son ne değişti?** Yavaşlıkların çoğu son deploy’a, veri artışına ya da dış servise çıkar.

### 2. Process’e in

```bash
ps aux --sort=-%cpu | head
pidstat -p <pid> 1
ls /proc/<pid>/fd | wc -l       # fd sızıntısı
curl -w '%{time_total}\n' -o /dev/null -s localhost:3000/health
```

`localhost` hızlı, dışarısı yavaşsa sorun proxy ya da ağdadır. En yavaş istekleri log’dan çıkar:

```bash
# son sütunu süre olan erişim log’u
awk '{print $NF, $7}' access.log | sort -rn | head
```

### 3. Permission denied

```bash
id deploy                       # kullanıcı ve grupları
namei -l /srv/app/current       # yoldaki her dizinin izni
```

`chmod 640`: sahip okur ve yazar, grup okur, diğerleri hiçbir şey. Dizinde `x`, içinden geçebilmek demektir. Yoldaki tek bir dizinde `x` yoksa dosyaya ulaşılamaz.

Sık nedenler: biri `sudo` ile elle düzeltip dosyayı root’a bıraktı, CI kullanıcısı dizinin sahibi değil, SSH anahtarı fazla açık (`~/.ssh` 700, anahtar 600 olmalı). Düzeltme `chown -R deploy:deploy /srv/app`.

`docker` grubuna eklenen kullanıcının fiilen root yetkisi olur, bunu hafif bir çözüm gibi görme.

### 4. Sinyaller

| Sinyal | No | Yakalanır mı | Anlamı |
|---|---|---|---|
| `SIGTERM` | 15 | Evet | Düzgün kapan |
| `SIGINT` | 2 | Evet | Ctrl+C |
| `SIGHUP` | 1 | Evet | Çoğu serviste ayarı yeniden oku |
| `SIGKILL` | 9 | Hayır | Hemen öl |

### 5. docker stop neden 10 saniye?

Docker container’ın PID 1’ine `SIGTERM` yollar, 10 saniye bekler, sonra `SIGKILL` atar. Sinyalin boşa gitmesinin iki nedeni vardır:

- `CMD npm start` shell biçimidir. PID 1 shell olur ve sinyali Node’a iletmeyebilir.
- Kernel, PID 1 kendi handler’ını kurmadıysa `SIGTERM`’i yok sayar.

```dockerfile
CMD ["node", "dist/main.js"]
```

```js
process.on('SIGTERM', () => {
  server.close(async () => {     // yeni istek alma, süreni bitir
    await db.end()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 8_000).unref()
})
```

==Handler yoksa her deploy, süren istekleri yarıda keser.== `docker run --init` PID 1’e küçük bir init koyar, sinyali iletir ve zombie process’leri temizler.

### 6. Bitirirken

Nedeni, düzeltmeyi ve tekrarını önleyecek adımı yaz. Elle yapılan düzeltme koda ya da script’e girmezse bir sonraki deploy’da geri gelir.

## Aklında kalsın

- Makine, process, uygulama sırası.
- İzinde `chown`, `777` değil.
- `SIGTERM` rica, `SIGKILL` son çare.
- Exec biçimi `CMD` ve `SIGTERM` handler’ı birlikte.

## Tuzaklar

- İlk hamle olarak `kill -9` ya da yeniden başlatma. Kanıtı siler.

## Devamı sorulabilir

- Kubernetes’te kapanış sırası nasıl işler?
- SSH erişimin yoksa aynı bilgiyi nereden alırsın?
