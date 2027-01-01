---
id: be-test-agile
baslik: Waterfall, Agile ve Scrum farkı nedir, Scrum’da kim ne yapar?
soru_en: What is the difference between Waterfall, Agile and Scrum? What are the Scrum accountabilities, events and artifacts?
konu: test
zorluk: kolay
onem: ek
tur: karsilastirma
dakika: 4
etiketler: ["agile","scrum","waterfall"]
kaynaklar: ["sbe:be-test-agile"]
ilgili: ["be-test-git","beh-prioritisation-deadline","jp-international-vs-traditional"]
sahip: w3
---
## Soru

Waterfall, Agile ve Scrum farkını anlat. Scrum’daki sorumlulukları, toplantıları ve çıktıları say. Waterfall hangi durumda hâlâ mantıklı?

## İpuçları

1. Üçü aynı türden şey mi? Biri değerler, biri çerçeve, biri sıralı süreç.
2. Gereksinim değişirse hangisinde bedel geç ve büyük ödenir?
3. Scrum’da her çıktının bir taahhüdü vardır. Sprint Backlog’unki ne?

## Kısa cevap

Waterfall aşamaları sırayla bitirir, Agile kısa döngü ve geri bildirimi öne alan değerler setidir, Scrum bunun çerçevelerinden biridir. ==Asıl fark geri bildirimin ne zaman geldiğidir: aylar sonra mı, her sprint’te mi?==

## Cevap

### Waterfall ve Agile

| | Waterfall | Agile |
|---|---|---|
| Akış | Analiz, tasarım, geliştirme, test, teslim | Kısa döngüler, her birinde çalışan parça |
| Değişiklik | Geç gelir, pahalıdır | Beklenir, sıraya alınır |
| Uygun olduğu yer | Kapsamı sabit, sözleşmesi ya da mevzuatı katı iş | Belirsizliği yüksek ürün |

Gerçekte karışık modeller çoktur: dışarıya sabit teslim planı, içeride iki haftalık sprint.

### Scrum

**Sorumluluklar**
- **Product Owner:** Değeri ve Product Backlog’un sırasını yönetir.
- **Scrum Master:** Scrum’ın işlemesini sağlar, engelleri kaldırır. Proje yöneticisi değildir.
- **Developers:** Increment’ı üretir, Sprint planını yapar.

**Etkinlikler**
- **Sprint:** En çok bir ay, öbürlerini kapsar.
- **Sprint Planning:** Hedef ve seçilen iş.
- **Daily Scrum:** 15 dakika, hedefe göre planı düzeltme. Yöneticiye durum raporu değildir.
- **Sprint Review:** Ürünü paydaşlarla inceleme.
- **Sprint Retrospective:** Çalışma biçimini iyileştirme.

**Çıktılar ve taahhütleri**

| Çıktı | Taahhüt |
|---|---|
| Product Backlog | Product Goal |
| Sprint Backlog | Sprint Goal |
| Increment | Definition of Done |

Burndown chart ve story point Scrum Guide’ın zorunlu parçası değildir, yardımcı pratiklerdir.

### Kanban

Sprint yoktur. İş akar, aynı anda yapılan iş sayısı sınırlanır. Destek ve bakım ekiplerine çoğu zaman daha iyi uyar.

### Mülakatta

Tanımı kısa kes, kendi ekibini anlat: döngü kaç haftaydı, iş nasıl bölünüyordu, retrospektiften çıkan hangi değişiklik gerçekten yapıldı? ==Somut bir iyileştirme, ezber tanımdan değerlidir.==

## Aklında kalsın

- Agile değer, Scrum çerçeve.
- Üç sorumluluk, beş etkinlik, üç çıktı.
- Daily rapor değil, plan düzeltmesidir.
- Waterfall yanlış değil, geç geri bildirimlidir.

## Tuzaklar

- “Waterfall eskidi, hep Agile” demek.
- Scrum Master’ı ekip lideri sanmak.

## Devamı sorulabilir

- Sprint ortasında acil iş gelirse ne yaparsın?
- Scrum hangi ekipte işe yaramaz?
