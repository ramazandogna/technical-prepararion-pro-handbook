---
id: ip-frontend-to-fullstack-story
baslik: Frontend ağırlıklı geçmişinle neden full stack role uygunsun?
soru_en: Your background is mostly frontend. Why should we hire you for a full-stack role, and how deep does your backend knowledge go?
konu: mulakat-sureci
zorluk: orta
onem: ek
tur: davranis
dakika: 4
etiketler: ["kariyer","frontend","full-stack","konumlandirma"]
kaynaklar: ["repo:software-engineering-roadmap/gates/11-interview-loop.md"]
ilgili: ["beh-tell-me-about-yourself","ip-interview-feedback-loop","ip-explaining-tradeoffs"]
sahip: w7
---
## Soru

*“Geçmişin frontend ağırlıklı görünüyor. Full stack rol için neden seni seçelim? Backend bilgin ne kadar derin?”*

## İpuçları

1. Frontend’i küçümsemek seni güçlendirir mi?
2. Arayüzdeki bir sorunu sistemin altına kadar takip ettiğin bir örneğin var mı?
3. Derinliğini iddia etme, bir isteğin yolunu anlatarak göster.
4. Bilmediğin sınırı nasıl söylersin?

## Kısa cevap

Frontend’den kaçmıyorum, arkasındaki sistemi anlayacak kadar derine indim derim ve bunu tek bir örnekle gösteririm. ==Nadir olan, arayüzdeki belirtiyi sistemdeki nedenine kadar izleyebilen mühendistir.== Bilgimin sınırını da açıkça söylerim.

## Cevap

### Konumunu kur

Zayıf: “Artık frontend yapmak istemiyorum.” Bu cümle yarı deneyimini siler.

Güçlü: “Frontend’de güçlüyüm. Rendering’i, performansı ve erişilebilirliği biliyorum. Üstüne API’yi, veritabanını ve deploy’u sahiplendim.”

### Derinliği bir örnekle göster

Tek bir belirtiyi katman katman indir. Aşağıdaki kurgusal bir örnektir, kendi yaşadığınla değiştir:

```text
Belirti:      Liste sayfası yavaş açılıyor
Tarayıcı:     LCP geç, ama bundle küçük → beklenen şey API cevabı
Ağ:           TTFB yüksek → sorun sunucuda
Sunucu:       Tek istek için satır başına bir sorgu (N+1)
Veritabanı:   Filtre kolonunda index yok
Düzeltme:     Tek sorgu + index, arayüzde skeleton
Sonuç:        [ölçtüğün önce ve sonra değeri]
```

Bu anlatım “backend biliyorum” demekten güçlüdür, çünkü mülakatçı her satırda durup soru sorabilir.

### Sınırını söyle

```text
"I've owned APIs, PostgreSQL schemas and deployments for a product at our scale.
 I haven't operated a sharded database. I know why you would shard,
 and here is how I'd approach learning it."
```

==Net bir sınır, belirsiz bir “biliyorum”dan daha güvenilirdir.==

### İki tarafı da canlı tut

Frontend: rendering modelleri, Core Web Vitals, erişilebilirlik. Altı: Node, ağ, eşzamanlılık, veritabanı, kuyruk. Değerini artıran ikisinin birleşimidir.

## Aklında kalsın

- Frontend’i küçümseme, üstüne ekle.
- Derinliği iddia etme, bir belirtiyi izleyerek göster.
- Sınırını açık söyle.
- Son satırda ölçülmüş bir sonuç olsun.

## Tuzaklar

- Kullandığın her backend aracını saymak.
- Takip sorusunu kaldıramayacağın bir uzmanlık iddia etmek.

## Devamı sorulabilir

- Son çözdüğün backend sorununu anlatır mısın?
- Ekipte yalnız frontend işi çıkarsa ne hissedersin?
