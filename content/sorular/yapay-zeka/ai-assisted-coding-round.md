---
id: ai-assisted-coding-round
baslik: AI’ın serbest olduğu kodlama turunda 60 dakikayı nasıl kullanırsın?
soru_en: You have 60 minutes, an AI assistant and a realistic, ambiguous feature request. How do you run the session, and what is being evaluated?
konu: yapay-zeka
zorluk: orta
onem: sart
tur: kavram
dakika: 8
etiketler: ["ai","ai-araclari","live-coding","mulakat-sureci","code-review"]
kaynaklar: []
ilgili: ["ai-interview-ai-policy","ip-clarifying-requirements","ip-testing-your-solution"]
sahip: w7
---
## Soru

Mülakatçı açık uçlu bir iş veriyor: *“Bir havalimanında kalkış ve inişleri yöneten bir kontrol sistemi yap.”* AI asistanı serbest, 60 dakikan var.

**Oturumu nasıl yürütürsün? Ne puanlanıyor?**

## İpuçları

1. Tek prompt’la çözülecek bir soru olsaydı sorarlar mıydı?
2. İlk beş dakikada asistana mı, mülakatçıya mı soru sorarsın?
3. Hangi parçayı asistana verirsin, hangisini kendin yazarsın?
4. Her parçada aynı küçük döngü: iste, oku, çalıştır, düzelt.

## Kısa cevap

Önce gereksinimi netleştirir ve veri modelini kendim kurarım. Sonra işi küçük, sınırları belli parçalar halinde asistana verir, her parçayı okuyup testle doğrularım. ==Tasarım kararı bende kalır, asistan hızlı yazan bir yardımcıdır.==

## Cevap

### Soru türü neden değişti?

AI klasik algoritma sorusunu tek seferde çözebiliyor. Canva bu yüzden AI serbest turlarında karmaşık, belirsiz ve gerçekçi ürün problemlerine geçtiğini yazdı. Yukarıdaki havalimanı örneği onların yazısından.

### Ne puanlanıyor?

Canva’nın paylaştığı ölçütlerden:

- Belirsiz bir işi nasıl parçaladığın.
- AI’ı ne zaman ve nasıl kullandığın.
- Üretilen koddaki hatayı bulup düzeltebilmen.
- Sonucun üretim standardına yakınlığı.

Zayıf görülen davranış, AI ne verirse incelemeden almak.

### Dakika dakika plan

| Süre | Ne yaparsın |
| --- | --- |
| 0–8 | Soru sor, kapsamı ve varsayımları yaz |
| 8–15 | Veri modeli, kurallar ve arayüzler. Kendin karar ver |
| 15–45 | Küçük dilimler: iste, oku, test et, sonraki |
| 45–55 | Sınır durumları ve bir inceleme turu |
| 55–60 | Eksikleri ve sonraki adımları anlat |

### İyi bir istek nasıl görünür?

Kötü: “Havalimanı sistemi yaz.”

İyi:

```text
Write assignRunway(flight, runways, now) in TypeScript.
Rules: emergency landings first, then landings by fuel left, then departures.
A runway is free 120 seconds after its last use.
Return null if none is free. No new dependencies. Types are in types.ts.
```

Kurallar senden geliyor, asistan yazıyor. Testin beklentilerini de kendin belirle: “Acil iniş, daha önce sıraya girmiş kalkışın önüne geçer.”

### İncelerken sesli söyle

- “Pist boşalma süresini `>` ile karşılaştırmış, tam 120. saniyede de boş sayılmalı. `>=` yapıyorum.”
- “Burada gereksiz bir kütüphane eklemiş, çıkarıyorum.”

Bu cümleler puanlanan sinyalin kendisidir.

### Asistan takılırsa

Aynı isteği üçüncü kez yazma. Ya isteği küçült ya kodu kendin yaz. Temel bilgin burada görünür.

## Aklında kalsın

- Önce gereksinim ve veri modeli, sonra prompt.
- Küçük dilim, net kural, hemen test.
- İncelemeyi sesli yap.
- ==Açıklayamadığın satır projede kalmaz.==

## Tuzaklar

- İlk dakikada bütün işi tek prompt’la istemek.
- Beş dakika sessizce çıktı beklemek. O sırada planı anlat.
- 800 satırlık kodu okumadan kabul etmek.

## Devamı sorulabilir

- Asistanın ürettiği en riskli kısım hangisiydi, nasıl doğruladın?
- Bu kodu üretime almadan önce neyi değiştirirdin?

## Kaynaklar

- [Canva Engineering: Yes, You Can Use AI in Our Interviews](https://canva.dev/blog/engineering/yes-you-can-use-ai-in-our-interviews)
- [Claude Code: Best practices](https://code.claude.com/docs/en/best-practices)
