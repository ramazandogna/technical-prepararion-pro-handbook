---
id: beh-prioritisation-deadline
baslik: Zamanından fazla işin varken neyi yapacağına nasıl karar verdin?
soru_en: Describe a time you had more work than time before a deadline. How did you decide what to do?
konu: davranis
zorluk: orta
onem: iyi
tur: davranis
dakika: 4
etiketler: ["onceliklendirme","teslim-tarihi","kapsam","davranis"]
kaynaklar: ["ios:beh-prioritisation-deadline"]
ilgili: ["beh-ownership-ambiguity","beh-star-story-bank","ip-time-management"]
sahip: w7
---
## Soru

*“Teslim tarihinden önce zamanından fazla işin olduğu bir durumu anlat. Ne yapacağına nasıl karar verdin?”*

## İpuçları

1. Kapsam, süre, kalite. Hangisinden verdin ve kim onayladı?
2. İşleri hangi soruyla sıraladın?
3. Kime, ne zaman haber verdin? Haber verirken elinde seçenek var mıydı?

## Kısa cevap

İşleri hedefe etkisine ve riskine göre sıralar, sığmayacağını erkenden ve seçeneklerle söyler, birlikte kapsam daraltırız. ==Puanlanan kahramanlık değil, erken verilen karardır.== Ertelenen işin sonra ne olduğunu da eklerim.

## Cevap

### Yapı

1. **Tarih ve önemi:** müşteri canlıya geçişi, beta, toplantı.
2. **Açık:** planlanan ile gerçekçi olan arasındaki fark.
3. **Sıralama:** hedefe etki ve risk.
4. **Haber verme:** kime, ne kadar önce, hangi seçeneklerle.
5. **Sonuç:** ne çıktı, ne ertelendi, ertelenen sonra yapıldı mı?
6. **Öğrendiğin.**

### Her işe iki soru

- Müşterinin buna ilk gün ihtiyacı var mı?
- Bu kayarsa ne bozulur?

Üç grup çıkar:

| Grup | Örnek |
| --- | --- |
| Zorunlu | Giriş, temel akış, veri kaybını önleyen kontrol |
| Basitleştirilebilir | Otomasyon yerine bir süre elle yapılan adım |
| Bekleyebilir | İkinci rapor türü |

### Erken ve seçenekli haber

```text
"We can't finish everything by Friday at the quality we want.
 Option A: ship login and the main flow, move reports to next week.
 Option B: keep everything and move the date by five days.
 I recommend A, because no customer needs reports on day one."
```

==Sorunu seçenek ve öneriyle getirmek, kararı kolaylaştırır.==

### Neyi kesmezsin?

Testi sessizce kesme. Kesmen gerekiyorsa riski söyle ve birlikte karar ver.

## Aklında kalsın

- Açık bir sıralama ölçütü.
- Erken haber, seçenek ve öneri.
- Kapsam değişikliğini ilgililer onaylasın.
- Ertelenen işin takibi.

## Tuzaklar

- Çözüm olarak “her gece çalıştım” demek. Planlama hatası gibi duyulur.
- Testi kimseye söylemeden atlamak.
- Tarihi haber vermeden kaçırmak.

## Devamı sorulabilir

- Neyi çıkardın, kimse şikâyet etti mi?
- Artık işi nasıl tahmin ediyorsun?
