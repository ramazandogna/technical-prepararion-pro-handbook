---
id: ip-being-stuck
baslik: Kodlama turunda tıkandığında ne yapar, ne söylersin?
soru_en: Ten minutes in, you have no idea how to beat the O(n²) brute force. What do you actually do and say?
konu: mulakat-sureci
zorluk: orta
onem: sart
tur: kavram
dakika: 4
etiketler: ["tikanma","problem-cozme","ipucu","kodlama-mulakati"]
kaynaklar: ["ios:ip-being-stuck"]
ilgili: ["ip-problem-solving-framework","ip-thinking-out-loud","ip-time-management"]
sahip: w7
---
## Soru

On dakika geçti ve O(n²) kaba kuvvetten iyisini nasıl bulacağını bilmiyorsun. **Gerçekte ne yapar, ne söylersin?**

## İpuçları

1. Kaba kuvveti yazmak başarısızlık değil, ilerlemedir.
2. İç döngü neyi tekrar tekrar hesaplıyor?
3. Kendini açmak için kısa bir hamle listen olsun: kalıpları tara, soruyu küçült, yeni örnek çöz.
4. Hâlâ bulamadıysan hangi noktada kaba kuvveti kodlarsın?

## Kısa cevap

Nerede olduğumu söyler, kaba kuvvetteki tekrarlanan işi ararım ve kalıp listemi gözden geçiririm. Bulamazsam kaba kuvveti temiz ve test edilmiş halde yazarım. ==Çalışan O(n²), yarım kalmış O(n)’den iyidir.==

## Cevap

### Sırayla yedi hamle

1. **Yerini söyle.** “I have O(n²) from comparing every pair. I'm looking for the repeated work.”
2. **Darboğazı bul.** İç döngü neyi yeniden hesaplıyor?
   - Tekrarlanan arama: hash map.
   - Tekrarlanan aralık toplamı: prefix sum.
   - “Şimdiye kadarki en iyi”: greedy ya da heap.
3. **Kalıpları tara.** Girdi sıralı mı, sıralamak işe yarar mı? Bitişik alt dizi mi? Graph ya da grid mi? Alt problemler örtüşüyor mu?
4. **Küçült.** n = 3, tekrar yok ya da iki boyut yerine tek boyut. Çözünce genelle.
5. **Elle yeni örnek çöz.** Kaba kuvvetin en çok boşa çalıştığı bir örnek seç.
6. **Kaba kuvveti kodla.** “Let me get a correct version down, then optimise.”
7. **İpucunu al.** İpucunu iyi kullanmak da bir sinyaldir.

### Tekrarlanan işi bulmaya örnek

Soru: “Toplamı `k` olan kaç bitişik alt dizi var?” Kaba kuvvet her başlangıç için toplamı yeniden hesaplar. O toplam iki prefix sum’ın farkıdır, yani aradığım şey “daha önce `sum - k` gördüm mü?” sorusuna döner:

```ts
function countSubarrays(nums: number[], k: number): number {
  const seen = new Map<number, number>([[0, 1]]) // prefix sum -> kaç kez
  let sum = 0, count = 0
  for (const n of nums) {
    sum += n
    count += seen.get(sum - k) ?? 0
    seen.set(sum, (seen.get(sum) ?? 0) + 1)
  }
  return count
}
```

O(n²), “neyi tekrar hesaplıyorum?” sorusuyla O(n)’e indi.

### İpucunu anlamazsan

Anlamış gibi yapma. Kendi cümlenle geri söyle: “Do you mean I should keep the window sorted, or only its maximum?” ==Soruya çevrilmiş bir ipucu, sessizce geçiştirilmiş bir ipucundan iyidir.==

## Aklında kalsın

- Nerede olduğunu ve ne aradığını söyle.
- Kaba kuvvetteki tekrarı bul.
- Kalıp listesini tara, soruyu küçült.
- Olmazsa temiz bir kaba kuvvet yaz.

## Tuzaklar

- Dakikalarca susmak.
- Kaba kuvveti hiç yazmadan bırakmak.
- Yarım bir fikri tutar umuduyla kodlamaya başlamak.

## Devamı sorulabilir

- Mülakatçının ipucu sana mantıklı gelmezse ne yaparsın?
