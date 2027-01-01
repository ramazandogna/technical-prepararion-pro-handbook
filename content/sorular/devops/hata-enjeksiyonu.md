---
id: hata-enjeksiyonu
baslik: Redis’i bilerek kapat: sistemin dayanıklı olduğunu nasıl kanıtlarsın?
soru_en: How do you prove your system survives failures? Describe failure injection for a worker crash, Redis down, a slow database and duplicate messages.
konu: devops
zorluk: zor
onem: iyi
tur: proje
dakika: 8
etiketler: ["chaos-engineering","docker","redis","postgresql","resilience","toxiproxy"]
kaynaklar: ["repo:software-engineering-roadmap/gates/10-main-project.md"]
ilgili: ["be-arch-resilience","job-queue-tasarimi","yuk-testi-kirilma-noktasi"]
sahip: w6
---
## Soru

“Sistemimiz dayanıklı” diyorsun. Bunu nasıl kanıtlarsın? API, PostgreSQL, Redis ve worker’lardan oluşan bir sistemde hangi hataları bilerek üretir, her birinde neye bakarsın?

## İpuçları

1. Hatayı üretmeden önce ne olacağını yazsan, sonuç sana ne öğretir?
2. “Kapalı” ile “çok yavaş” aynı hata mı? Hangisini üretmek daha öğreticidir?
3. Deney bitince veri kaybı olmadığını nasıl **doğrularsın**?

## Kısa cevap

Her senaryoda önce beklentimi yazar, hatayı yük altında üretir, sonra kullanıcının ne gördüğünü, veri kaybını ve toparlanma süresini ölçerim. Worker’ı öldürür, Redis’i durdurur, veritabanını yavaşlatır, mesajı iki kez gönderirim. ==Denenmemiş dayanıklılık bir varsayımdır.==

## Cevap

### Deney döngüsü

```text
1. normal hali ölç    (hata oranı, p95, kuyruk yaşı)
2. beklentiyi yaz     "Redis kapanınca ürün sayfası yavaşlar ama açılır"
3. yük ver, hatayı üret
4. gözle, geri getir, toparlanmayı ölç
5. beklenti tutmadıysa düzelt ve yinele
```

Yük olmadan yapılan deney yanıltır. Boş sistemde worker ölünce kaybolacak iş de yoktur.

### Senaryolar

| Hata | Nasıl üretilir | Aranan cevap |
|---|---|---|
| Worker çökmesi | `docker kill -s KILL worker-1` | Yarım iş yeniden başladı mı, iki kez mi yazdı? |
| Redis kapalı | `docker stop redis`, 60 sn, `start` | API çalışıyor mu, job’lar kayboldu mu? |
| PostgreSQL kapalı | `docker stop postgres` | Hata hızlı mı dönüyor? Havuz kendini toparladı mı? |
| Yavaş veritabanı | Toxiproxy ile gecikme | Havuz doldu mu, ilgisiz uçlar da düştü mü? |
| Tekrarlanan mesaj | Aynı job’ı iki kez ekle | Etki bir kez mi? |
| Yarıda kalma | Yan etkiden sonra, commit’ten önce hata fırlat | Telafi ya da tekrar doğru mu? |
| Dolu disk | Küçük bir volume bağla | Log mu, veri mi önce düştü? |

==Yavaşlık, kapalılıktan daha öğreticidir.== Kapalı servis hemen hata döner. Yavaş servis timeout’ların, havuzların ve retry’ların gerçekten ayarlı olup olmadığını gösterir.

```bash
# uygulama veritabanına toxiproxy:15432 üzerinden bağlanır
toxiproxy-cli create --listen 0.0.0.0:15432 --upstream postgres:5432 pg
toxiproxy-cli toxic add --type latency --attribute latency=2000 --attribute jitter=500 pg
toxiproxy-cli toxic remove --toxicName latency_downstream pg
```

### Veri kaybını kanıtla

“Kaybolmamış görünüyor” yetmez. Girişi ve çıkışı say:

```sql
-- 10.000 iş gönderildi; her birinin tam bir sonucu olmalı
SELECT count(*) AS toplam, count(DISTINCT job_key) AS benzersiz FROM results;
-- toplam < 10000 : kayıp      toplam > benzersiz : tekrar
```

### Kayıt biçimi

```text
Senaryo:        Redis 60 sn kapalı, 200 istek/sn altında
Beklenti:       sayfa açılır, yeni job eklenemez
Ne oldu:        istekler 30 sn asılı kaldı (client timeout'u yoktu)
Kullanıcı:      boş sayfa
Veri kaybı:     yok, 10.000/10.000
Toparlanma:     Redis döndükten 4 sn sonra, kendiliğinden
Düzeltme:       Redis komut timeout'u 200 ms, cache'siz devam
Yeniden deneme: p95 180 ms, hata yok
```

Bu örnek uydurma bir kayıttır, biçimi gösterir. Seninkinde gerçek çıktılar olmalı.

### Üretimde yapılır mı?

Önce yerelde ve staging’de. Üretimde yapacaksan etki alanını küçült (tek instance, küçük trafik payı), durdurma koşulunu önceden yaz, ekip hazırken ve mesai içinde yap. Alarmların çaldığını da bu sırada sınarsın: hata oldu ama alarm çalmadıysa asıl bulgu budur.

## Aklında kalsın

- Önce beklenti, sonra deney.
- Yük altında üret.
- Kapalı ve yavaş ayrı senaryo.
- Kaybı sayarak doğrula.
- Alarmın çaldığını da test et.

## Tuzaklar

- `docker stop` ile çökme sınadığını sanmak. O düzgün kapatır, çökme için `SIGKILL` gerekir.
- Redis’i kalıcılık ayarı olmadan yeniden başlatıp kaybı kuyruk kütüphanesine yüklemek.

## Devamı sorulabilir

- Veritabanı 5 dakika kapalı kalıp döndüğünde retry fırtınasını nasıl önlersin?
- Yedekten dönüşü hangi sıklıkta denersin?
