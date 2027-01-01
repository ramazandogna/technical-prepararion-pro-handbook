---
id: beh-failure-mistake
baslik: Sorumlusu olduğun bir hatayı anlat: ne oldu, ne yaptın?
soru_en: Tell me about a time something you built or decided went wrong. What did you do?
konu: davranis
zorluk: orta
onem: sart
tur: davranis
dakika: 4
etiketler: ["hata","sorumluluk","ogrenme","incident","davranis"]
kaynaklar: ["ios:beh-failure-mistake"]
ilgili: ["beh-star-story-bank","beh-dd-scraping-system","ip-handling-mistakes"]
sahip: w7
---
## Soru

*“Yaptığın ya da karar verdiğin bir şeyin ters gittiği bir zamanı anlat. Ne yaptın?”*

## İpuçları

1. Gerçek sonucu olan gerçek bir hata seç. Ama felaket olmasın.
2. İlk iki cümlede sahiplen.
3. “Dikkatsizdim” kök neden değildir. Hatayı mümkün kılan neydi?
4. Cevabın en güçlü yeri, aynı hatanın tekrarını engelleyen değişikliktir.

## Kısa cevap

Hatayı ilk cümlede sahiplenir, etkisini olduğu gibi söyler ve nasıl müdahale ettiğimi anlatırım. Sonra kök nedeni ve sistemde yaptığım kalıcı değişikliği açıklarım. ==Hata değil, hatadan sonra değişen sistem puanlanır.==

## Cevap

### Yapı

1. **Hata:** “X’i varsaydım ve yanıldım.” Yumuşatma yok, suçlama yok.
2. **Etki:** kim, ne kadar etkilendi? Büyütme, küçültme.
3. **İlk müdahale:** nasıl fark ettin, kime haber verdin, nasıl durdurdun?
4. **Kök neden:** bu hata neden mümkündü?
5. **Önlem:** test, alarm, kontrol listesi, inceleme adımı.
6. **Öğrendiğin:** tek cümle.

### Kök nedeni bir kat derine indir

```text
Hata:       "İş boş sonuç yazdı, kimse iki gün fark etmedi."
Yüzeysel:   "Seçici değişmiş, düzelttim."
Kök neden:  "Boş sonuç hata sayılmıyordu ve sonuç sayısını izleyen bir şey yoktu."
Önlem:      "Sonuç sayısı olağanın çok altına inince iş başarısız sayılıyor ve alarm gidiyor."
```

Yüzeysel düzeltme bir hatayı kapatır. Önlem bir hata **türünü** kapatır.

### İletişim de cevabın parçası

Hatayı kime, ne zaman söylediğini anlat. “Fark eder etmez söyledim, ne zaman düzeleceğini de ekledim” güven verir.

## Aklında kalsın

- İlk cümlede sahiplen.
- Etkiyi dürüst boyutta anlat.
- Kök neden sistemde, kişide değil.
- Kalıcı önlemle bitir.

## Tuzaklar

- “En büyük hatam çok çalışmak” gibi gizli övgü. Güveni anında düşürür.
- Aracı ya da arkadaşını suçlamak.
- Önlem adımını atlamak.

## Devamı sorulabilir

- Yöneticin nasıl tepki verdi?
- O zaman izlemediğin neyi bugün izlerdin?
