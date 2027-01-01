---
id: fe-cs-agile
baslik: Agile, Scrum ve Kanban: ekibin nasıl çalıştığını nasıl anlatırsın?
soru_en: What are Agile and Scrum? Which accountabilities and events does Scrum have, and how is Kanban different?
konu: devops
zorluk: kolay
onem: ek
tur: karsilastirma
dakika: 5
etiketler: ["agile","scrum","kanban","teamwork"]
kaynaklar: ["sbe:fe-cs-agile"]
ilgili: ["be-test-agile","fe-cs-behavioral","beh-prioritisation-deadline"]
sahip: w6
---
## Soru

Agile ile Scrum arasındaki ilişki ne? Scrum’daki sorumlulukları ve etkinlikleri amaçlarıyla anlat. Kanban’dan farkı ne, hangi ekip hangisini seçmeli?

## İpuçları

1. Biri değerler seti, diğeri o değerleri uygulayan bir çerçeve. Hangisi hangisi?
2. Her toplantı için “bu olmasaydı ne bozulurdu?” diye sor.
3. Sürekli acil iş gelen destek ekibi iki haftalık plan yapabilir mi?

## Kısa cevap

Agile, küçük adımla teslim ve geri bildirimle yön değiştirme ilkeleridir; Scrum bunu sabit uzunlukta sprint’lerle uygulayan çerçevedir. Kanban’da sprint yoktur, iş sürekli akar ve aynı anda yapılan iş sınırlanır. ==Agile neden, Scrum ve Kanban nasıl sorusunun cevabıdır.==

## Cevap

### Scrum’da üç sorumluluk

Scrum Guide (2020) bunlara rol yerine “accountability” der:

- **Product Owner**: neyin, hangi sırayla yapılacağına karar verir.
- **Scrum Master**: ekibin Scrum’ı iyi uygulamasını sağlar, engeli kaldırır. Yönetici değildir.
- **Developers**: her sprint’te kullanılabilir bir parça (Increment) üretir, kalite ölçütüne uyar.

### Etkinlikler

Halk arasında “seremoni” denir, Scrum Guide “event” der. Sprint bir ay ya da daha kısadır, pratikte çoğunlukla iki haftadır.

| Etkinlik | Cevapladığı soru |
|---|---|
| Sprint Planning | Bu sprint’in amacı ne, nasıl yapacağız? |
| Daily Scrum (15 dk) | Amaca gidiyor muyuz, planı değiştirelim mi? |
| Sprint Review | Paydaşlar ne diyor, sırada ne olmalı? |
| Retrospective | Çalışma biçimimizde neyi iyileştireceğiz? |

Backlog refinement ayrı bir etkinlik değil, sürekli yapılan iştir. Daily, yöneticiye rapor toplantısı değildir.

### Kanban

```text
Yapılacak | Geliştirme (WIP 3) | Review (WIP 2) | Bitti
   #7     |   #4  #5  #6       |   #2  #3       |  #1
                                    ^ dolu: yeni iş çekme, review yap
```

WIP (work in progress) sınırı darboğazı görünür yapar. Ölçülen şey akıştır: bir iş başladıktan kaç gün sonra bitiyor (cycle time)?

| | Scrum | Kanban |
|---|---|---|
| Ritim | Sabit sprint | Sürekli akış |
| Değişiklik | Sprint hedefini bozmadan | Kapasite açılınca |
| Uygun | Ürün geliştirme | Destek, operasyon, platform |

Birçok ekip ikisini karıştırır: sprint planı yapar, panoda WIP sınırı uygular.

### Mülakatta nasıl anlatılır?

Tanımdan sonra kendi ekibine geç. Kalıp: “Retro’da X’in bizi yavaşlattığını gördük, Y’yi denedik, sonuç Z oldu.” ==Story point’i ekipleri ya da kişileri karşılaştırmak için kullanma; plan aracıdır, performans ölçüsü değil.==

## Aklında kalsın

- Agile ilke, Scrum çerçeve, Kanban akış.
- Üç sorumluluk, her etkinlikte bir soru.
- WIP sınırı işi bitirmeye zorlar.
- Gerçek bir retro örneği hazırla.

## Tuzaklar

- Toplantı adlarını sayıp amacını söyleyememek.
- “Agile’da dokümantasyon ve plan yok” demek.

## Devamı sorulabilir

- Sprint ortasında acil iş gelince ne yaparsınız?
- Sprint hedefi yetişmeyecekse bunu ne zaman, kime söylersin?
