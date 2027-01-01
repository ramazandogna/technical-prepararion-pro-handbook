---
id: be-ops-linux
baslik: “Servis cevap vermiyor”: Linux sunucusunda ilk 15 dakikada ne yaparsın?
soru_en: A service on a Linux server is not responding. Walk me through your first 15 minutes, and the commands you would use.
konu: devops
zorluk: orta
onem: iyi
tur: kavram
dakika: 7
etiketler: ["linux","ssh","systemd","debugging","java"]
kaynaklar: ["sbe:be-ops-linux","repo:software-engineering-roadmap/gates/03-linux.md"]
ilgili: ["ops-linux-incident-ssh","linux-load-average-okuma","linux-strace-takilan-surec","net-troubleshooting-tools"]
sahip: w6
---
## Soru

“API cevap vermiyor” diye mesaj geldi. Sunucuya SSH ile girdin. İlk 15 dakikada hangi sırayla, hangi komutlarla bakarsın? Her komut sana neyi söyler?

## İpuçları

1. En dıştan başla: süreç ayakta mı, port dinleniyor mu?
2. Dört kaynak var: CPU, bellek, disk, ağ. Her biri için kullanım, doygunluk ve hata sor.
3. Son bir saatte ne değişti?
4. Uygulama ayakta ama bekliyorsa neyi bekliyor?

## Kısa cevap

Sırayla süreç, port, log, kaynaklar ve bağımlılıklara bakarım, başta da son değişikliği sorarım. ==Her komuttan önce “bunun cevabı neyi eler?” diye sorarım.== Önce hizmeti geri getirir, kök nedeni kanıt topladıktan sonra ararım.

## Cevap

### Karar yolu

```text
süreç ayakta mı? --hayır--> log'da neden öldü? OOM mu, hata mı?
   | evet
port dinleniyor mu? --hayır--> yanlış port/adres ya da açılış bitmedi
   | evet
yerelden cevap veriyor mu? --evet--> sorun proxy, DNS, firewall tarafında
   | hayır
kaynak bitmiş mi? --evet--> CPU / bellek / disk / dosya sınırı
   | hayır
bir bağımlılığı bekliyor: veritabanı, kilit, dış API
```

### 1. Ayakta mı?

```bash
systemctl status api
journalctl -u api --since "15 min ago" --no-pager | tail -50
sudo dmesg -T | grep -iE 'oom|killed process'
docker ps -a --filter name=api            # container ise: çıkış kodu ve yeniden başlama
```

### 2. Dinliyor mu, cevap veriyor mu?

```bash
sudo ss -tulpn | grep 8080
curl -sv -m 5 http://localhost:8080/actuator/health
```

`127.0.0.1:8080` görüyorsan servis yalnız yerelden erişilebilir. Dışarıdan erişim için `0.0.0.0` ya da önünde proxy gerekir. Yerelde cevap var, dışarıda yoksa uygulamayı bırak, proxy ve ağa bak.

### 3. Kaynaklar

```bash
uptime                # load, çekirdek sayısıyla (nproc) karşılaştır
top                   # us: kod, sy: çekirdek, wa: disk bekleme
free -m               # available sütununa bak
df -h && df -i        # disk ve inode
vmstat 1 5            # r: CPU bekleyen, b: I/O bekleyen, si/so: swap
```

USE yöntemi bu listeyi akılda tutar: her kaynak için **U**tilization (kullanım), **S**aturation (kuyruk), **E**rrors (hata).

### 4. Uygulamanın içi

```bash
PID=$(pgrep -f app.jar)
jcmd $PID Thread.print > threads.txt      # Java: thread'ler neyi bekliyor?
ls /proc/$PID/fd | wc -l                  # açık dosya ve soket sayısı
grep 'open files' /proc/$PID/limits
ss -tnp state close-wait | head           # karşı taraf kapattı, uygulama kapatmadı
```

Thread dump’ta 200 thread’in hepsi bağlantı havuzunda bekliyorsa sorun CPU değil, veritabanı ya da havuz sızıntısıdır.

### 5. Ne değişti?

Son dağıtım, ayar değişikliği, sertifika süresi, trafik artışı. ==Sorun dağıtımla başladıysa önce geri al, sonra incele.==

### İzinler

`Permission denied` görürsen:

```bash
ls -l /app/uploads            # -rw-r----- 1 app app
namei -l /app/uploads/a.png   # yol üstündeki her klasörün izni
sudo chown -R app:app /app/uploads
```

`rwx` üçlüsü sırayla sahip, grup ve diğerleri içindir. Klasörde `x`, içine girebilmek demektir. Çözüm olarak `chmod 777` verme, herkes yazabilir hale gelir.

### SSH’ı güvenli kullan

- Yalnız anahtarla giriş, parola ve root girişi kapalı (`PasswordAuthentication no`, `PermitRootLogin no`).
- `~/.ssh/config` ile sunuculara kısa ad ver.
- Veritabanını internete açma, tünel kullan:

```bash
ssh -L 5433:localhost:5432 deploy@server   # yerelde 5433 -> sunucudaki PostgreSQL
```

### Kendi runbook’un

Bu adımları kendi sunucunda bir kez çalıştır, her komutun **iyi** ve **kötü** çıktısını yan yana yaz. Gece üçte komut hatırlamak zorunda kalmazsın.

## Aklında kalsın

- Süreç, port, log, kaynak, bağımlılık.
- `free` yerine `available`, `load` yanında çekirdek sayısı.
- Yerelden `curl`, sorunu ikiye böler.
- Önce hizmet, sonra kök neden.

## Tuzaklar

- İlk iş yeniden başlatmak. Thread dump ve log almadan yaparsan neden kaybolur.
- Tek bir yüksek sayıyı görüp kök neden sanmak.

## Devamı sorulabilir

- Servis ayakta, CPU boş, istekler zaman aşımına uğruyor. Sıradaki üç adımın ne?
- Java dışında bir süreçte aynı bilgiyi nasıl alırsın?
