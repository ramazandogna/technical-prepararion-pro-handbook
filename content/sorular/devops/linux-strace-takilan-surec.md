---
id: linux-strace-takilan-surec
baslik: Süreç ayakta, log yok, cevap yok: strace ve /proc ile ne görürsün?
soru_en: A process is running but silent: no logs, no responses. How do you find out what it is waiting for using /proc and strace?
konu: devops
zorluk: zor
onem: ek
tur: hata-bul
dakika: 7
etiketler: ["linux","strace","syscall","proc","debugging","node"]
kaynaklar: ["repo:software-engineering-roadmap/gates/03-linux.md"]
ilgili: ["be-ops-linux","os-syscalls-kernel-mode","os-io-models-epoll","net-troubleshooting-tools"]
sahip: w6
---
## Soru

Worker süreci çalışıyor görünüyor ama yarım saattir log yazmıyor, iş de bitirmiyor. Kodu değiştiremiyorsun. `strace` şu çıktıyı verdi. Süreç ne yapıyor, sıradaki adımın ne?

```text
$ sudo strace -f -tt -p 2114
[pid  2114] 14:20:01.103 epoll_wait(13, [], 1024, 1000) = 0
[pid  2114] 14:20:02.105 epoll_wait(13, [], 1024, 1000) = 0
[pid  2114] 14:20:03.107 epoll_wait(13, [], 1024, 1000) = 0
```

## İpuçları

1. Syscall, programın çekirdekten bir şey istediği tek kapıdır. Program buradan ne istiyor?
2. Süreç CPU mu harcıyor, yoksa bekliyor mu? `top` bunu hemen söyler.
3. Açık soketlerine bakarsan kimden cevap beklediğini görür müsün?

## Kısa cevap

Süreç kilitli değil: event loop boşta ve büyük olasılıkla gelmeyen bir cevabı bekliyor. `/proc/<pid>/fd` ve `ss` ile hangi bağlantının açık kaldığına bakarım. ==`strace` ne yapıldığını değil, çekirdekten ne istendiğini gösterir; sessizlik de bir bulgudur.==

## Cevap

### Önce iki dala ayır

```text
CPU %100  -> kendi kodunda dönüyor (sonsuz döngü, ağır regex)   -> profiler
CPU ~%0   -> bir şey bekliyor                                   -> strace, ss, /proc
```

`strace`, CPU’da dönen JavaScript döngüsünde neredeyse hiçbir şey göstermez, çünkü döngü syscall yapmaz.

### Bekleyen neyi bekliyor?

```bash
cat /proc/2114/status | grep -E 'State|Threads'
sudo ls -l /proc/2114/fd                       # 21 -> socket:[88213]
sudo ss -tnpoi | grep -A1 'pid=2114'               # karşı adres, kuyruklar, zamanlayıcı
```

```text
ESTAB 0 0 10.0.0.5:51544 10.0.0.9:443 users:(("node",pid=2114,fd=21))
         cubic ... lastsnd:1805340 lastrcv:1805332
```

`lastrcv` milisaniyedir: bu bağlantıdan 30 dakikadır veri gelmemiş. Karşı taraf sessizce kaybolmuş, kodda timeout yok. Kalıcı düzeltme: dış çağrıya `AbortSignal.timeout(...)`.

### Sık görülen desenler

| `strace` çıktısı | Anlamı |
|---|---|
| `epoll_wait` tekrar tekrar, `= 0` | Event loop boşta, olay bekliyor |
| `futex(...)` içinde kalmış | Kilit bekliyor. Çok thread’li programda boşta bekleyen thread için de normal |
| `connect(...) = -1 EINPROGRESS`, sonrası yok | Bağlantı kurulamıyor, firewall ya da yanlış adres |
| `openat(...) = -1 ENOENT` | Dosya yok. Yanlış ayar yolu çoğu zaman böyle bulunur |
| `write(...) = -1 EAGAIN` | Karşı taraf okumuyor, tampon dolu |
| `recvfrom(...) = 0` | Karşı taraf bağlantıyı kapattı |

### Bir HTTP isteği nasıl görünür?

```text
accept4(18, ...)          = 24      yeni bağlantı, fd 24
read(24, "GET /orders/42 ...")      istek
write(21, "... SELECT ...")         PostgreSQL'e sorgu
epoll_wait(13, ...)                 cevap bekleniyor, başka işlere bakılabilir
read(21, ...)                       satırlar geldi
write(24, "HTTP/1.1 200 OK ...")    cevap
```

Node burada tek thread ile iki soketi sırayla kullanıyor. Event loop’un çekirdek tarafı budur.

### Yararlı seçenekler

```bash
sudo strace -c -p 2114                         # Ctrl+C'de syscall özeti: sayı ve süre
sudo strace -f -e trace=network -p 2114        # yalnız ağ
sudo strace -f -e trace=openat ./app 2>&1 | grep ENOENT
```

`-f` diğer thread’leri de izler. Node’un dosya işlemleri libuv thread’lerinde olduğu için `-f` olmadan görünmez.

### Dikkat

- ==`strace` süreci ciddi yavaşlatabilir.== Üretimde saniyelerle sınırla, yoğun serviste `perf trace` ya da eBPF araçlarını tercih et.
- Çıktıda parola ve token görünebilir. Paylaşmadan önce temizle.
- Container’da `ptrace` yetkisi gerekebilir. Host’tan gerçek PID ile bağlanmak genelde daha kolaydır: `docker top api`.

Java’da önce `jcmd <pid> Thread.print`, Node’da inspector ya da tanı raporu daha çok şey söyler. `strace` dil bilmediğin her süreçte çalışır.

## Aklında kalsın

- CPU harcıyor mu, bekliyor mu? İlk ayrım.
- `epoll_wait` boşta, `futex` kilit, `ENOENT` eksik dosya.
- `ss -o -i` bağlantının ne zamandır sustuğunu gösterir.
- Kısa süre çalıştır.

## Tuzaklar

- `futex` görünce hemen deadlock demek.
- Yoğun üretim sürecinde `strace`’i açık unutmak.

## Devamı sorulabilir

- Aynı belirtide süreç `D` durumunda olsaydı ne değişirdi?
- TCP keepalive bu sorunu çözer miydi, neden timeout yine de gerekir?
