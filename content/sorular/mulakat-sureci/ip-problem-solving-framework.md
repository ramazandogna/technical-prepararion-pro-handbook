---
id: ip-problem-solving-framework
baslik: Hiç görmediğin bir kodlama sorusuna adım adım nasıl yaklaşırsın?
soru_en: Walk me through how you approach a coding problem you have never seen before, from the moment I paste it until you say done.
konu: mulakat-sureci
zorluk: kolay
onem: sart
tur: kavram
dakika: 4
etiketler: ["kodlama-mulakati","problem-cozme","iletisim"]
kaynaklar: ["ios:ip-problem-solving-framework"]
ilgili: ["ip-first-five-minutes","ip-being-stuck","ip-testing-your-solution","ip-time-management"]
sahip: w7
---
## Soru

*“Daha önce hiç görmediğin bir kodlama sorusuna nasıl yaklaştığını anlat. Ben soruyu yapıştırdığım andan sen ‘bitti’ diyene kadar.”*

## İpuçları

1. Yaklaşık altı adım var. İnsanlar en çok ilkini ve sonuncusunu atlar.
2. Karmaşıklık analizi kodlamadan önce mi gelir, sonra mı?
3. Kaba kuvvet çözümü söylemek zayıflık mı, ilerleme mi?
4. Tekrarlanan işi bulursan hangi veri yapısı onu ortadan kaldırır?

## Kısa cevap

Her seferinde aynı altı adımı izlerim: netleştir, örnek çöz, yaklaşımı seç, kodla, test et, karmaşıklığı söyle. ==Sabit bir sıra, dikkatimi sürece değil probleme bırakır== ve düşüncemi mülakatçıya görünür kılar.

## Cevap

### Altı adım

1. **Netleştir (2–4 dk).** Soruyu kendi cümlenle söyle. Girdi tipi, boyut, boş girdi, tekrar, negatif sayı ve çıktı biçimini sor.
2. **Örnek çöz (2 dk).** Bir normal, bir sınır durumu. Kalıp çoğu zaman burada görünür.
3. **Yaklaşım (5 dk).** Kaba kuvveti ve karmaşıklığını söyle, darboğazı bul, yaklaşımda anlaş.
4. **Kodla (15 dk).** İyi adlar, yardımcı fonksiyonlar. Satırı değil **nedeni** anlat.
5. **Test et (5 dk).** Kendi örneğini satır satır yürüt, sonra sınır durumlarını. Hatayı sesli düzelt.
6. **Analiz ve genişletme.** Son zaman ve alan karmaşıklığı, daha büyük girdide neyi değiştirirdin?

### Küçük bir örnek

Soru: “Toplamı `target` olan iki sayının index’ini döndür.”

- **Kaba kuvvet:** her çifti dene, O(n²).
- **Darboğaz:** her `x` için `target - x` var mı diye tekrar tekrar arıyorum.
- **Çözüm:** tekrarlanan arama bana hash map’i söylüyor.

```ts
function twoSum(nums: number[], target: number): [number, number] | null {
  const seen = new Map<number, number>() // değer -> index
  for (let i = 0; i < nums.length; i++) {
    const j = seen.get(target - nums[i])
    if (j !== undefined) return [j, i]
    seen.set(nums[i], i)
  }
  return null
}
// O(n) zaman, O(n) alan
```

- **Test:** `[3, 3]`, hedef 6. İkinci 3’te birincinin index’i bulunur, `[0, 1]`. Kendisiyle eşleşmez, çünkü önce arayıp sonra ekliyorum.

### İpucu veren kelimeler

| Soruda gördüğün | İlk aday |
| --- | --- |
| Tekrarlanan arama | Hash map |
| Bitişik alt dizi | Sliding window |
| Sıralı girdi | Two pointers, binary search |
| En kısa yol (ağırlıksız) | BFS |
| “En büyük k tane” | Heap |

## Aklında kalsın

- Kodlamadan önce netleştir ve örnek çöz.
- Kaba kuvvetten başla, darboğazı bul.
- Yaklaşımda anlaşmadan kod yazma.
- Bakarak değil, yürüterek test et.
- Son karmaşıklığı söyle.

## Tuzaklar

- Kaba kuvveti söylemeden “bulamadım” demek. Geçerli bir başlangıçtır ve ilerleme gösterir.

## Devamı sorulabilir

- Kaba kuvvetten iyisini bulamazsan ne yaparsın?

## Kaynaklar

- [Tech Interview Handbook](https://www.techinterviewhandbook.org/)
