# Kapı 03 — Linux'u üretim gözüyle okumak

> Durum: ☐ açık · Kanıt: [`evidence/RUNBOOK.md`](../evidence/RUNBOOK.md) · Faz: Bildiklerinin içini aç

## Amaç

Sysadmin olmak değil: bir kutunun içinde ne olduğunu DevOps'a sormadan görebilmek.

## Neden bu kapı

Üretimde bir şey yavaşladığında ilk 15 dakika en değerli dakikalardır. O 15 dakikayı
"birine soralım" diye geçiren ile terminale girip bakan arasındaki fark, seniority
olarak okunur. Ayrıca Kapı 02'de ölçtüğün her şeyin (bellek, CPU, socket) altında
bu araçlar var.

## Konu anlatımı

<!-- Sıra bu kapıya geldiğinde doldurulacak. Format: Kapı 00-01-02'deki gibi —
     zihinsel model + kritik ayrımlar + çalıştırılabilir örnekler. -->

İşlenecek başlıklar:

- **Process ve thread** — `fork`/`exec`, PID/PPID, process state'leri (R, S, D, Z),
  zombie ve orphan process. Container'da PID 1 olmanın anlamı ve signal handling sorunu.
- **File descriptor** — her şeyin dosya olması; soket, pipe, dosya hepsi bir FD.
  `ulimit -n` ve "too many open files" hatasının gerçek sebebi.
- **Signal** — SIGTERM vs SIGKILL, graceful shutdown, `docker stop`'un gerçekte ne gönderdiği.
- **Permission** — kullanıcı/grup/diğer, container'da root çalıştırmanın riski.
- **Bellek** — RSS vs VSZ vs shared; `free` çıktısındaki `available` neden `free`'den önemli.
  Page cache. OOM killer'ın kimi seçtiği (`oom_score`).
- **CPU** — load average'ın gerçekte ne saydığı (Linux'ta D state dahil), `%us` / `%sy` / `%wa` ayrımı.
- **/proc** — çekirdeğin dosya sistemi arayüzü; `/proc/<pid>/status`, `fd/`, `limits`, `cmdline`.
- **System call** — kullanıcı alanı ile çekirdek arasındaki tek kapı; `strace` ile görmek.
- **cgroups** — container limitlerinin gerçekte nasıl uygulandığı; CPU throttling ve OOM kill.

## Araç kutusu

| Soru | Araç |
| --- | --- |
| Hangi process çalışıyor? | `ps aux`, `ps -eLf` (thread'lerle) |
| Ne kadar CPU/bellek? | `top`, `htop`, `docker stats` |
| Hangi dosya/socket açık? | `lsof -p <pid>`, `ls -l /proc/<pid>/fd` |
| Hangi port dinleniyor? | `ss -tulpn` |
| Hangi syscall'lar yapılıyor? | `strace -c -p <pid>`, `strace -f -e trace=network` |
| DNS ne çözüyor? | `dig`, `getent hosts` |
| Paket düzeyinde ne gidiyor? | `tcpdump -i any -nn port 5432` |
| Limitler ne? | `cat /proc/<pid>/limits`, `ulimit -a` |
| Log'dan ne çıkarırım? | `grep`, `awk`, `sed`, `sort`, `uniq -c` |

## Görevler

- [ ] Process, thread, file descriptor, signal, permission, `/proc` kavramlarını çalış.
- [ ] Docker içinde Node API'ni çalıştır. `ps`/`top` ile hangi process ve kaç thread var, bul.
- [ ] `ss` ile açık portları, `lsof` ile açık dosya ve socket'leri listele.
- [ ] `strace` ile bir isteğin ürettiği system call'ları izle; hangi syscall'lar ne işe yarıyor yaz.
- [ ] Bilerek file descriptor limitini tükettir (`ulimit`), hatayı gör, limiti düzelt.
- [ ] Container'a CPU ve memory limiti koy; limit aşılınca ne olduğunu (OOM kill) gözlemle.
- [ ] `grep`/`awk`/`sed` ile log'lardan en yavaş 10 isteği çıkaran tek satırlık bir komut yaz.

## Deneyler

<!-- Doldurulacak. Çekirdek fikirler: -->

1. **Thread sayımı** — `ps -eLf | grep node | wc -l`. Node "tek thread" ama kaç çıktı?
   Farkı açıkla (libuv thread pool + V8 yardımcı thread'leri). `UV_THREADPOOL_SIZE`
   değiştirip tekrar say.
2. **FD tükenmesi** — `ulimit -n 64` ile başlat, bağlantı aç, `EMFILE` hatasını gör.
   `ls /proc/<pid>/fd | wc -l` ile sayıyı izle.
3. **OOM kill** — `docker run -m 128m`, bellek şişiren endpoint'i çağır. Container ne oldu?
   `dmesg | tail` ve `docker inspect --format '{{.State.OOMKilled}}'` ile doğrula.
4. **CPU throttling** — `--cpus=0.5` ile çalıştır, CPU-heavy endpoint'i ölç.
   `/sys/fs/cgroup/cpu.stat` içindeki `throttled_usec` artıyor mu?
5. **Graceful shutdown** — `docker stop` SIGTERM gönderir, 10 sn sonra SIGKILL.
   Node'da SIGTERM yakalayıp işlenen isteği bitirmeden kapatırsan ne kaybediyorsun? Ölç.
6. **strace** — bir HTTP isteği boyunca `strace -f -p <pid>` çıktısını yakala.
   `accept4`, `epoll_wait`, `recvfrom`, `sendto`, `openat` satırlarını işaretle ve ne yaptıklarını yaz.

## Kanıt dosyası

`evidence/RUNBOOK.md` — bu kapının kanıtı bir deney raporu değil, **kendi acil durum
kılavuzun**. "Servis yavaş" dendiğinde sırayla çalıştıracağın komutlar ve her komutun
neyi söylediği.

Önerilen yapı:

```markdown
## 1. Ayakta mı?
komut → ne görürsem iyi, ne görürsem kötü

## 2. CPU mu, bellek mi, I/O mu?
## 3. Hangi process/thread tutuyor?
## 4. Ağ tarafı: bağlantı kuruluyor mu, bekliyor mu?
## 5. Limitlere mi takıldık? (FD, bellek, CPU quota)
## 6. Log'da ne var?
```

Her adımda gerçek komut ve gerçek örnek çıktı olsun — ezberden değil, senin
container'ından kopyalanmış.

## Kapıyı geçme ölçütü

Bir üretim sorununda ilk 15 dakikayı kimseye sormadan, komut çalıştırarak
geçirebiliyorsun.

## Kaynaklar

- [Brendan Gregg — Linux Performance](https://www.brendangregg.com/linuxperf.html) — özellikle *USE Method* ve 60-saniye checklist.
- [Julia Evans — zine'ler ve blog](https://jvns.ca/) — `strace`, `/proc`, networking konularında en anlaşılır kaynak.
- [The Linux Programming Interface](https://man7.org/tlpi/) (Kerrisk) — referans kitap; baştan sona okunmaz, bakılır.
- [`man 7 signal`](https://man7.org/linux/man-pages/man7/signal.7.html), [`man 5 proc`](https://man7.org/linux/man-pages/man5/proc.5.html)
- [Docker — Runtime metrics / cgroups](https://docs.docker.com/engine/containers/runmetrics/)
- [Node.js — graceful shutdown](https://nodejs.org/api/process.html#signal-events)
