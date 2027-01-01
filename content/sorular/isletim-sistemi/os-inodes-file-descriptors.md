---
id: os-inodes-file-descriptors
baslik: Sunucudan 20 GB log sildin ama disk hâlâ dolu. Neden?
soru_en: You delete a 20 GB log file but df still shows the disk as full. Why? Explain inodes, links and file descriptors.
konu: isletim-sistemi
zorluk: orta
onem: ek
tur: hata-bul
dakika: 5
etiketler: ["linux","inode","file-descriptor","disk","docker"]
kaynaklar: ["ios:os-inodes-file-descriptors"]
ilgili: ["os-fd-limit-emfile","os-linux-signals-permissions","ops-linux-incident-ssh"]
sahip: w4
---
## Soru

Disk %100 dolu. `rm app.log` ile 20 GB’lık dosyayı sildin, `df -h` hâlâ %100 gösteriyor. Nedenini bul ve servisi bozmadan yeri aç. Inode, hard link ve symlink’i de açıkla.

## İpuçları

1. Dosyanın adı ile verisi aynı yerde tutulmaz. `rm` hangisini siler?
2. Uygulama dosyayı hâlâ açık tutuyor.
3. Silinmiş ama açık dosyaları `lsof` listeler.

## Kısa cevap

`rm` yalnız dosya adını siler. ==Veri, ona bağlı isim ve açık file descriptor kalmayınca boşalır.== Uygulama log dosyasını açık tuttuğu için yer geri gelmez, process’i yeniden başlatmak ya da dosyayı descriptor üzerinden boşaltmak gerekir.

## Cevap

### Üç parça

```text
dizin kaydı "app.log" ──► inode 4711 ──► veri blokları
process fd 3 ────────────► inode 4711
```

- **Inode:** dosyanın sahibi, izinleri, boyutu, zamanları ve veri bloklarının yeri. Adı içermez.
- **Dizin:** ad ile inode numarasını eşleyen liste.
- **File descriptor (fd):** process’in açık dosyayı gösteren küçük sayısı. 0 stdin, 1 stdout, 2 stderr. Socket ve pipe da fd’dir.

`rm` dizin kaydını kaldırır, fd hâlâ inode’u tutar. Bu yüzden `du` dosyayı görmez ama `df` blokları dolu sayar. ==`df` ile `du` arasındaki büyük fark bu sorunun işaretidir.==

### Çözüm

```bash
sudo lsof +L1                      # silinmiş ama açık dosyalar, PID ve FD sütunu
sudo truncate -s 0 /proc/<pid>/fd/<fd>   # veriyi boşalt, servis çalışmaya devam eder
# ya da servisi kontrollü biçimde yeniden başlat
```

Baştan doğrusu, açık log’u silmek yerine boşaltmaktır: `truncate -s 0 app.log`.

### Link türleri

| | Hard link | Symlink |
|---|---|---|
| Nedir | Aynı inode’a ikinci ad | Yol yazan ayrı küçük dosya |
| Asıl ad silinince | Veri kalır | Kırılır |
| Başka disk bölümüne | Olmaz | Olur |
| Dizine | Genelde olmaz | Olur |

pnpm, paketleri tek depoda tutup projeye hard link ile bağlar, bu yüzden az yer kaplar.

### Bir daha olmasın

- `logrotate` kur. Uygulama dosyayı yeniden açabiliyorsa sinyal gönder, açamıyorsa `copytruncate`.
- Docker’ın `json-file` log’larına sınır koy: `max-size: "10m"`, `max-file: "3"`. Varsayılanda sınır yoktur.
- Disk %80’de alarm ver.

Yer var ama “No space left on device” alıyorsan `df -i` çalıştır. Milyonlarca küçük dosya inode’ları bitirmiş olabilir.

## Aklında kalsın

- `rm` adı siler, veriyi değil.
- Açık fd yeri tutar: `lsof +L1`.
- `df` blok sayar, `du` adları gezer.
- Inode da bitebilir: `df -i`.

## Tuzaklar

- Yer açmak için veritabanının WAL dosyalarını silmek. Veritabanı bozulur.

## Devamı sorulabilir

- Docker imaj ve build cache’i ne kadar yer tutuyor, nasıl görürsün?
- Atomik dosya güncelleme neden “geçiciye yaz, `rename` et” ile yapılır?
