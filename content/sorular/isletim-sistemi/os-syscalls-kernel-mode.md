---
id: os-syscalls-kernel-mode
baslik: System call nedir? Node dosya okurken işletim sisteminde ne olur?
soru_en: What are user mode and kernel mode? What happens step by step when your Node.js code reads a file?
konu: isletim-sistemi
zorluk: kolay
onem: iyi
tur: kavram
dakika: 5
etiketler: ["kernel","syscall","node","libuv","strace"]
kaynaklar: ["ios:os-syscalls-kernel-mode","repo:software-engineering-roadmap/gates/03-linux.md"]
ilgili: ["os-io-models-epoll","arch-ram-vs-storage-page-cache","be-libuv-threadpool-cpu-bound"]
sahip: w4
---
## Soru

User mode ile kernel mode arasındaki farkı anlat. Sonra `await readFile('a.txt')` satırının Node’dan diske ve geriye yolunu adım adım çiz.

## İpuçları

1. Uygulaman diske doğrudan emir verebilseydi izolasyon kalır mıydı?
2. Kernel’e giriş kapısı bellidir: system call.
3. Node’da dosya okumayı ana thread mi yapar?
4. Dosya daha önce okunduysa diske gitmek gerekir mi?

## Kısa cevap

User mode’daki kod donanıma ve başka process’in belleğine dokunamaz, kernel mode’daki kod dokunabilir. ==System call, uygulamanın kernel’den iş istemesinin denetimli yoludur.== Node dosya okumayı libuv’nin thread pool’una verir, oradaki thread `open`, `read`, `close` çağrılarını yapar.

## Cevap

### İki mod

CPU’nun ayrıcalık düzeyleri vardır. Uygulama düşük düzeyde çalışır. Dosya açmak, socket’e yazmak, process oluşturmak için kernel’den ister.

1. Argümanlar register’lara konur, özel bir CPU komutu çalışır.
2. CPU kernel mode’a geçer, kernel argümanları ve izinleri denetler.
3. İş yapılır, sonuç döner, CPU user mode’a geri geçer.

Kernel’e iki yol daha girer: **interrupt** (timer, ağ kartı, disk) ve **exception** (page fault, geçersiz komut).

### readFile’ın yolu

```text
await readFile()        JavaScript, ana thread
  └─ Node C++ katmanı ─► libuv thread pool
       └─ openat ► fstat/statx ► read ► close      system call’lar
            └─ page cache’te var mı?
                 evet: kopyala
                 hayır: diskten iste, thread uyur, disk interrupt’ı uyandırır
  ◄─ libuv ana döngüye haber verir, promise çözülür
```

Ana thread bu sırada başka istekleri işler. Thread pool varsayılan olarak 4 thread’dir, aynı anda çok sayıda dosya okuma sıraya girebilir. Ağ socket’leri bu havuzu kullanmaz, onlar `epoll` ile izlenir.

### Kendin gör

```bash
strace -f -e trace=openat,read,close node -e "require('fs').readFile('a.txt', () => {})"
strace -c -p <pid>        # hangi syscall, kaç kez, ne kadar süre
strace -f -e trace=network -p <pid>   # accept4, recvfrom, sendto
```

`strace` process’i belirgin yavaşlatır, production’da kısa süre ve dikkatle kullan.

### Neden önemli?

System call normal fonksiyon çağrısından pahalıdır. ==Çok sayıda küçük okuma yerine az sayıda büyük okuma yap.== Stream ve buffer’lı yazma bu yüzden hızlıdır.

## Aklında kalsın

- User mode sınırlı, kernel mode yetkilidir.
- Syscall tek denetimli kapıdır.
- Node’da dosya thread pool’a, socket `epoll`’a gider.

## Tuzaklar

- “Node’da hiçbir şey bloklanmaz” demek. Havuzdaki thread bloklanır, ana thread bloklanmaz.

## Devamı sorulabilir

- `UV_THREADPOOL_SIZE` ne zaman artırılır?
- Container syscall’ları kime yapar? (Host kernel’ine.)
