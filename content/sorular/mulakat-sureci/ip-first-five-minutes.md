---
id: ip-first-five-minutes
baslik: Kodlama turunda soru geldi: ilk beş dakikada en doğru hamle hangisi?
soru_en: Given a list of meeting time ranges, return the minimum number of rooms needed. What is the best first move?
konu: mulakat-sureci
zorluk: kolay
onem: iyi
tur: kavram
dakika: 2
etiketler: ["netlestirme","kodlama-mulakati","araliklar","heap"]
kaynaklar: ["ios:ip-first-five-minutes"]
ilgili: ["ip-problem-solving-framework","ip-clarifying-requirements","ip-time-management"]
sahip: w7
---
## Soru

Mülakatçı soruyu yapıştırıyor: *“Toplantı saat aralıkları verildiğinde gereken **en az oda sayısını** döndür.”*

İlk hamlen ne olur?

- **a)** Zaman kazanmak için heap çözümünü hemen kodlamak.
- **b)** Soruyu kendi cümlenle söylemek, girdi biçimini ve sınır durumlarını sormak, küçük bir örnek çözmek.
- **c)** Mülakatçıya hangi algoritmayı beklediğini sormak.
- **d)** Yaklaşımı konuşmadan önce tam bir test paketi yazmak.

## İpuçları

1. Bir ürün yöneticisi sana bu işi verseydi ne yapardın?
2. Bir toplantı 10:00’da biterken diğeri 10:00’da başlıyor. Aynı odayı kullanabilirler mi?
3. Hangi seçenek hem yanlış soruyu çözmeni önler hem düşünceni gösterir?

## Kısa cevap

Doğru cevap **b**. Soruyu tekrar eder, sınırları sorar ve küçük bir örnek çözerim, bu iki ile dört dakika sürer. ==Sınır durumundaki tek bir cevap, koddaki karşılaştırma işaretini değiştirir.==

## Cevap

### Diğerleri neden zayıf?

- **a)** Yanlış soruyu çözebilirsin ve mülakatçı düşünceni görmez.
- **c)** Ölçmek istediği şeyi ondan istemiş olursun.
- **d)** Birkaç örnek yararlıdır. Yaklaşım yokken tam paket zaman kaybıdır.

### Bu soruda ne sorarsın?

- Aralık `[start, end)` mi? 10:00’da biten ile 10:00’da başlayan aynı odayı paylaşabilir mi?
- Girdi sıralı mı, boş olabilir mi, n en çok kaç?
- Sayı mı geliyor, timestamp mı?

### Örneği yürüt

`[[0,30],[5,10],[15,20]]`: 5’te iki toplantı çakışır. 15’te ikincisi bitmiştir, odası boşalır. Cevap **2**.

### Sonra yaklaşımı söyle

“Başlangıca göre sıralarım, bitişleri bir min-heap’te tutarım, O(n log n).” Onay alınca kodla. JavaScript’te hazır heap yok, aynı karmaşıklıkta iki sıralı diziyle de çözülür:

```ts
function minRooms(meetings: [number, number][]): number {
  const starts = meetings.map((m) => m[0]).sort((a, b) => a - b)
  const ends = meetings.map((m) => m[1]).sort((a, b) => a - b)
  let freed = 0, rooms = 0
  for (const start of starts) {
    if (ends[freed] <= start) freed++ // bir oda boşaldı, onu kullan
    else rooms++                      // boş oda yok, yenisini aç
  }
  return rooms
}
```

`<=` işareti, “10:00’da biten oda 10:00’da kullanılabilir” cevabından gelir. Paylaşamazlarsa `<` olur. ==İlk beş dakikada sorduğun soru kodda tek karakterdir.==

## Aklında kalsın

- Kendi cümlenle tekrar et.
- Sınırları ve boyutu sor.
- Somut bir örnek çöz.
- Yaklaşımı onaylat, sonra yaz.

## Tuzaklar

- Hiç başlamayacak kadar çok soru sormak. Hedef 2–4 dakika.

## Devamı sorulabilir

- Hangi toplantının hangi odada olacağını da döndürmen gerekse ne değişir?
