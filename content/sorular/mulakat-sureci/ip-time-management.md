---
id: ip-time-management
baslik: Turun 25. dakikası geçti ve hâlâ kod yok: ne yaparsın?
soru_en: You are 25 minutes into a 45-minute round and still refining the optimal approach, with no code written. What do you do?
konu: mulakat-sureci
zorluk: orta
onem: iyi
tur: kavram
dakika: 3
etiketler: ["zaman-yonetimi","kodlama-mulakati"]
kaynaklar: ["ios:ip-time-management"]
ilgili: ["ip-problem-solving-framework","ip-being-stuck","beh-prioritisation-deadline"]
sahip: w7
---
## Soru

45 dakikalık turun 25. dakikasındasın. Hâlâ en iyi yaklaşımı arıyorsun ve hiç kod yazmadın. **Ne yaparsın?**

## İpuçları

1. Çalışan orta bir çözüm mü, kodu olmayan kusursuz bir fikir mi?
2. Zaman kararını içinden mi verirsin, sesli mi?
3. Kalan 20 dakikayı geriye doğru böl: teste ne kadar kalmalı?

## Kısa cevap

Şu an tam olarak yazabileceğim en iyi yaklaşıma geçer ve bunu sesli söylerim. ==Çalışan kod, kodu olmayan kusursuz fikirden iyidir.== Son beş dakikayı teste ayırır, daha iyi çözümü sonda anlatırım.

## Cevap

### Söyleyeceğin cümle

```text
"I'll implement the O(n log n) sort-based version so we have working code,
 then discuss how to reach O(n) if time allows."
```

### Kalan 20 dakika

- 12 dakika: çalışan çözüm.
- 5 dakika: örnek yürütme ve düzeltme.
- 3 dakika: daha iyi çözümün fikri ve karmaşıklığı.

### Baştan bir bütçen olsun

| Aşama | Dakika |
| --- | --- |
| Netleştirme ve örnek | 5 |
| Yaklaşım ve karmaşıklık | 5–8 |
| Kod | 15–20 |
| Test ve düzeltme | 5–7 |
| Takip soruları ve senin soruların | 5 |

### Taktikler

- **Kontrol noktası koy.** 12–15. dakikada anlaşılmış bir yaklaşım yoksa kaba kuvveti ya da bildiğin en iyisini al.
- **Yardımcıyı ertele.** Ana mantığı önce yaz, ayrıntıyı çağrı olarak bırak:

```ts
for (const [r, c] of neighbours(row, col)) {
  if (isValid(r, c)) queue.push([r, c]) // isValid'i sonra yazacağım
}
```

- **Hazırlık kodunu atla.** “Girdi ayrıştırılmış geliyor diyebilir miyim?” diye sor.
- **İki soru varsa baştan öğren.** İlkine yaklaşık 20 dakika ayır.

==Test edilmemiş hatalı kod, doğrulanmış biraz yavaş koddan çoğu zaman düşük puan alır.==

## Aklında kalsın

- Önce çalışan kod.
- 12–15. dakikada karar noktası.
- Ana mantık önce, yardımcılar sonra.
- Teste zaman ayır.

## Tuzaklar

- Süre bitene kadar sessizce iyileştirme aramak.

## Devamı sorulabilir

- Süre bitti ve kod yarım kaldı. Son bir dakikada ne söylersin?
