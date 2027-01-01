---
id: fe-cs-behavioral
baslik: Davranışsal sorulara STAR ile nasıl hazırlanırsın?
soru_en: How do you prepare for behavioural questions about a hard bug, a disagreement, a failure or ownership? What is the STAR method?
konu: sistem-tasarimi
zorluk: kolay
onem: iyi
tur: davranis
dakika: 6
etiketler: ["star","behavioral","interview","communication"]
kaynaklar: ["sbe:fe-cs-behavioral"]
ilgili: ["beh-star-story-bank","beh-conflict-disagreement","beh-failure-mistake","beh-ownership-ambiguity"]
sahip: w6
---
## Soru

“Zor bir hatayı anlat”, “ekip arkadaşınla anlaşamadığın bir an”, “başarısız olduğun bir iş.” Bu sorulara nasıl hazırlanırsın, cevabı nasıl kurarsın?

## İpuçları

1. Her soru için ayrı hikâye mi gerekir, yoksa birkaç hikâye birçok soruya uyar mı?
2. İki dakikalık cevapta en uzun bölüm hangisi olmalı?
3. “Biz yaptık” dediğinde mülakatçı senin payını anlar mı?

## Kısa cevap

STAR sırasıyla bağlamı, sorumluluğumu, yaptıklarımı ve sonucu anlatırım. 5-6 gerçek hikâye hazırlar, soruya göre vurguyu değiştiririm. ==Cevabın yarısından fazlası Action olmalı ve “ben” diye kurulmalıdır.==

## Cevap

### STAR

| Bölüm | Süre | İçerik |
|---|---|---|
| Situation | 15 sn | Ürün, ekip, sorun |
| Task | 10 sn | Senin sorumluluğun |
| Action | 70 sn | Ne yaptın, neden öyle yaptın |
| Result | 25 sn | Sonuç ve öğrendiğin |

### Hikâye bankası

Altı başlık çoğu soruyu karşılar:

1. Zor bir üretim hatası.
2. Teknik anlaşmazlık ve nasıl çözüldüğü.
3. Bir hata ya da başarısızlık ve ondan sonra değiştirdiğin şey.
4. Kimse istemeden sahiplenip iyileştirdiğin bir şey (performans, erişilebilirlik, test).
5. Sıkışık tarih ve kapsamdan neyi çıkardığın.
6. Birine öğrettiğin ya da geri bildirim aldığın bir an.

Her birini şu tabloyla yaz:

```text
başlık:       tek satır
bağlam:       2 cümle
benim payım:  hangi karar benimdi?
seçenekler:   neyi eledim, neden?
sonuç:        ölçtüğüm şey; ölçmediysem gözlediğim değişim
ders:         bugün neyi farklı yapıyorum?
uyduğu sorular: hata / sahiplik / baskı ...
```

### Zayıf ve güçlü cümle

- Zayıf: “Biz performansı iyileştirdik.”
- Güçlü: “Profiler’da listenin her tuşta yeniden çizildiğini gördüm. Süzmeyi ayırdım ve listeyi sanallaştırdım. Takılma bitti, aynı kontrolü PR listemize ekledim.”

Sonucu sayıyla ver, **gerçekten ölçtüysen**. ==Ölçmediğin yüzdeyi uydurma; takip sorusu nasıl ölçtüğünü sorar.== Sayı yoksa gözlenebilir sonuç söyle: “O hata bir daha açılmadı.”

### Anlaşmazlık ve başarısızlık

- Anlaşmazlıkta karşı tarafın gerekçesini adil anlat. Kararı ne ile verdiniz: ölçüm, küçük deneme, kullanıcı verisi? Kararın aleyhine çıktıysa nasıl destek verdin?
- Başarısızlıkta gerçek bir hata seç. “Çok mükemmeliyetçiyim” hikâye değildir. Suçu başkasına atma, süreçte neyi değiştirdiğini söyle.

### Prova

Sesli anlat, kaydet, iki dakikayı geçen kısmı kes. Metni ezberleme, beş anahtar kelimeyi hatırla. İngilizce görüşme için aynı hikâyeyi İngilizce de prova et.

## Aklında kalsın

- 5-6 gerçek hikâye, çok soru.
- Action en uzun bölüm, özne “ben”.
- Sayı yalnız ölçüldüyse.
- Ders, bugün değişen bir davranış olmalı.

## Tuzaklar

- Situation bölümünde bir dakika harcamak.
- Eski ekibi ya da yöneticiyi kötülemek.

## Devamı sorulabilir

- “O kararı bugün verseydin ne yapardın?”
- “Ekip arkadaşın aynı olayı nasıl anlatırdı?”
