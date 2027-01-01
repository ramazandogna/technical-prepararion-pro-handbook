---
id: adr-mimari-karar
baslik: “Neden Kafka kullanmadın?” Mimari kararı nasıl savunur, nasıl yazarsın?
soru_en: Why did you not use Kafka? How do you make, document and defend an architecture decision?
konu: sistem-tasarimi
zorluk: orta
onem: iyi
tur: proje
dakika: 6
etiketler: ["adr","kafka","bullmq","decision","documentation"]
kaynaklar: ["repo:software-engineering-roadmap/gates/10-main-project.md"]
ilgili: ["ip-explaining-tradeoffs","sd-queues-async","ops-infra-deep-dive"]
sahip: w6
---
## Soru

Projende arka plan işleri BullMQ ile çalışıyor. Mülakatçı soruyor: “Neden Kafka değil?” Kararı nasıl savunursun? Bu kararı ekip için bir ADR (Architecture Decision Record) olarak yaz.

## İpuçları

1. “Daha basit” bir neden mi, yoksa hangi kısıtta basitliğin önemli olduğunu mu söylemelisin?
2. Kafka’nın çözüp BullMQ’nun çözemediği somut sorun sende var mı?
3. Kararı hangi koşul değişirse yeniden açarsın?

## Kısa cevap

Kararı kısıtla başlatırım: tek tüketici, günde birkaç yüz bin iş, küçük ekip, Redis zaten var. Kafka’nın gücü olan yeniden oynatma ve çok tüketicili akışa ihtiyaç yoktu. ==İyi bir karar, seçileni değil elenenleri ve ne zaman yanlış olacağını da yazar.==

## Cevap

### Savunma kalıbı

```text
problem -> kısıtlar -> seçenekler -> karar -> neden -> bedel -> ne olursa değiştiririm
```

Bir dakikalık örnek cevap: “İşlerimiz bağımsız görevlerdi: bir job’ı bir worker işliyor ve bitiyor. Gecikmeli iş, retry ve öncelik lazımdı, BullMQ’da hazır. Kafka’da bunları kendimiz kuracaktık. Bedeli, geçmiş olayları yeniden oynatamamamız. İkinci bir ekip aynı olayları bağımsız tüketmek isterse Kafka’yı yeniden değerlendiririz.”

### ADR

Repoda `docs/adr/0003-arka-plan-isleri.md` gibi kısa bir dosya:

```text
# 3. Arka plan işleri için BullMQ

Durum: kabul edildi, 2027-01-01
Bağlam:
  - Tepe 50 job/sn, tek tüketici uygulama
  - Gecikmeli iş, retry, öncelik gerekli
  - Redis üretimde zaten var, altyapıya bakan bir kişi
Karar: BullMQ
Elenenler:
  - Kafka: yeniden oynatma güçlü, ihtiyaç yok. Gecikmeli iş ve tekil retry ek kod ister
  - PostgreSQL + SKIP LOCKED: aynı transaction artısı. Panel ve zamanlayıcıyı biz yazardık
  - SQS: işletmesi kolay, yerelde çalıştırmak ve tek buluta bağlanmak istemedik
Sonuçlar:
  + Bir günde kuruldu, hazır panel var
  - Redis kalıcılık ayarı artık kritik
  - Olay geçmişi tutulmuyor
Yeniden bak:
  - Aynı olayı ikinci bir sistem tüketmek isterse
  - Tepe 1.000 job/sn'yi geçerse
```

Sayılar örnektir, kendi ölçtüğünü yaz.

### İyi ADR’nin özellikleri

- **Kısa**: bir sayfa. Uzun belge okunmaz.
- **Değişmez**: karar değişirse eskisini silme, “0009 ile değiştirildi” diye işaretle. Geçmişteki mantık kaybolmaz.
- **Elenme nedeni somut**: “Kafka karmaşık” değil, “gecikmeli iş için ek topic ve zamanlayıcı gerekir”.
- **Yeri**: kodun yanında, PR ile gözden geçirilir.

### Neye ADR yazılır?

Geri dönüşü pahalı kararlara: veritabanı, kimlik doğrulama yöntemi, kuyruk, servis sınırı, multi-tenant modeli. Kütüphane adı gibi bir günde değişecek şeye gerek yok. ==Geri alması kolay kararı hızlı ver, zor olanı yaz.==

### Karara itiraz gelirse

Savunmaya geçme, kısıtı sor: “Trafiğin bunun on katı olsaydı seçimim değişirdi, sizde ölçek ne?” Karar bugün yanlış görünüyorsa söyle: “O günkü bilgiyle doğruydu, bugün şunu yapardım.”

## Aklında kalsın

- Önce kısıt, sonra araç.
- Elenen seçenek ve nedeni.
- Bedeli açıkça söyle.
- Yeniden açma koşulu yaz.

## Tuzaklar

- “Herkes kullanıyor” ya da “öğrenmek istedim” gerekçesi.
- Kararı aldıktan aylar sonra, sonucu bilerek ADR yazıp öyle göstermek.

## Devamı sorulabilir

- Ekipte iki kişi farklı seçenek savunursa nasıl karar verirsiniz?
- Yanlış çıkan bir mimari kararını anlat.
