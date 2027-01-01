---
id: ip-thinking-out-loud
baslik: Canlı kodlarken yavaşlamadan düşünceni nasıl anlatırsın?
soru_en: How do you communicate effectively during a live coding round without slowing yourself down?
konu: mulakat-sureci
zorluk: orta
onem: sart
tur: kavram
dakika: 4
etiketler: ["iletisim","kodlama-mulakati","sesli-dusunme"]
kaynaklar: ["ios:ip-thinking-out-loud"]
ilgili: ["ip-problem-solving-framework","ip-being-stuck","ip-explaining-tradeoffs"]
sahip: w7
---
## Soru

Mülakatçı notlarında sık görülen iki cümle: “aday sessizdi” ve “takip etmek zordu”. **Kendini yavaşlatmadan** canlı kodlamada nasıl iletişim kurarsın?

## İpuçları

1. Tuşları değil, kararları anlat.
2. Planının neresinde olduğunu söyle. Dinleyen kişi haritada yerini bilsin.
3. Sessizlik ne zaman sorun olur, ne zaman olmaz?
4. Mülakatçı ipucu verirse nasıl karşılarsın?

## Kısa cevap

Her bloktan önce ne yapacağımı ve nedenini söyler, karar noktalarında alternatifi kısaca belirtirim. ==Kararı ve niyeti anlatırım, yazdığım karakterleri değil.== Düşünmem gerekince bunu söyleyip susarım.

## Cevap

### Ne söylersin?

İngilizce bir turda işine yarayacak hazır cümleler:

| An | Cümle |
| --- | --- |
| Blok öncesi | “Now I'll build the frequency map. One pass, O(n).” |
| Karar | “Sorting is O(n log n). A hash set is O(n) but uses O(n) memory. I think that trade is fine here.” |
| Emin değilken | “I'm not sure whether this method mutates the array. I'll assume it does and verify when I test.” |
| Duraklama | “Give me 30 seconds to think about the termination condition.” |
| Kontrol noktası | “Does this approach make sense before I implement it?” |

==Haber verilmiş sessizlik sorun değildir, açıklanmamış sessizlik sorundur.==

### Ne söylemezsin?

Kodu harf harf okuma: “const map eşittir new Map…”. Mülakatçı zaten görüyor. Uzun ve açıklanmamış suskunluk da onu tahmine zorlar.

### Mülakatçıyı çalışma arkadaşı say

İpucu sürecin parçasıdır, ceza değildir. “Good point, a heap would avoid re-sorting” deyip kullanmak olumlu sinyaldir. Savunmaya geçmek olumsuz sinyaldir.

### Mülakatçı hiç tepki vermezse

Bazıları bilerek nötr durur. Açık uçlu değil, seçenekli sor: “I can handle duplicates now or after the main logic. Any preference?”

### Nasıl çalışırsın?

Bir soruyu çözerken sesini kaydet ve dinle. Çoğu kişi fark etmediği uzun sessizlikler duyar, ikinci dilde bu daha da artar. Hazır cümleleri önceden ezberlemek, dilin dikkatini problemden çalmasını önler.

## Aklında kalsın

- Karar ve ödünleşim anlat, tuş değil.
- Planın neresinde olduğunu işaretle.
- Duraklamayı haber ver.
- İpucunu zarifçe al ve kullan.

## Tuzaklar

- Hata ayıklarken susmak. Anlatımın en çok işe yaradığı an odur.

## Devamı sorulabilir

- Hiç tepki vermeyen bir mülakatçıyla nasıl ilerlersin?
