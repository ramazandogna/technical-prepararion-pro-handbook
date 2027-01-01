---
id: jp-remote-takehome-norms
baslik: Ev ödevine nasıl yaklaşır, hibrit çalışma koşullarını nasıl netleştirirsin?
soru_en: A Tokyo startup sends a take-home assignment of about 4 hours and mentions a flexible hybrid policy. How do you approach it, and what do you clarify before accepting an offer?
konu: japonya
zorluk: zor
onem: ek
tur: karsilastirma
dakika: 4
etiketler: ["japonya","uzaktan-calisma","hibrit","ev-odevi"]
kaynaklar: ["ios:jp-remote-takehome-norms"]
ilgili: ["jp-salary-expectations","ai-interview-ai-policy","ip-company-type-loops"]
sahip: w7
---
## Soru

Bir Tokyo startup’ı ev ödevi gönderdi (“yaklaşık 4 saat, bir hafta içinde”) ve “esnek hibrit” çalıştıklarını söyledi.

Ödeve **nasıl yaklaşırsın**? Teklifi kabul etmeden önce uzaktan çalışma hakkında **neyi netleştirirsin**?

## İpuçları

1. Ödev yalnızca çalışıp çalışmadığına göre puanlanmaz.
2. “Hibrit” haftada bir gün de olabilir, dört gün de.
3. Çalışma biçimi de diğer koşullar gibi yazılı olmalı.

## Kısa cevap

Ödevi incelenecek küçük bir üretim işi gibi yapar, süreye uyar, kararlarımı ve eksikleri README’ye yazarım. Hibrit için gün sayısını, saatleri ve konumu sorarım. ==Teklifte yazmayan esneklik, söz değil niyettir.==

## Cevap

### Ödeve başlamadan sor

Beklenen süre, izinli kütüphaneler, test beklentisi, AI araçlarının serbest olup olmadığı, değerlendirme ölçütü, sonrasında inceleme görüşmesi var mı?

### Süreye uy

Dört saat dendiyse temiz bir dört saatlik çözüm ver. ==Zaman olsa ne eklerdin, onu yaz.== Hafta sonunu harcadığın bir ödev hem beklentiyi hem karşılaştırmayı bozar.

### İnceleyen neye bakar?

Çalışan temel işlev, okunur yapı, birkaç anlamlı test, hata yönetimi ve README:

```text
# Çalıştırma
docker compose up   → http://localhost:3000

# Kararlar
- Arama sunucuda: liste büyüyünce de çalışsın diye
- State kütüphanesi yok: bu ölçekte gerekmiyor

# Zamanım olsa
- Sayfalama, e2e test

# AI kullanımı
- Test iskeletini ürettim, beklentileri kendim yazdım
```

### İnceleme görüşmesi

“Neden bu yapı?” ve “Şunu nasıl eklerdin?” sorularına hazır ol. Her satırı açıklayabilmelisin.

### Sınır koymak

Ödev ücretsiz üretim işine benziyorsa ya da günler sürecekse, kısaltılmış bir sürüm ya da canlı bir çalışma isteyebilirsin.

### Hibrit koşulları

- Haftada ya da ayda kaç gün ofis? Ekip mi belirliyor?
- Çekirdek saat ya da フレックスタイム (furekkusu taimu, esnek çalışma saati) var mı?
- Tokyo dışından ya da Japonya dışından çalışmaya izin var mı, ne kadar süre?
- Ekipman ve yol ödeneği?
- Politika sözleşmede ya da 就業規則 (shūgyō kisoku, işyeri çalışma kuralları) içinde mi, yoksa gayriresmi mi?

Bunları teknik turda değil, İK ya da işe alım uzmanıyla konuş ve önemli olanları yazılı teklifte gör.

## Aklında kalsın

- Kapsam ve değerlendirmeyi önce sor.
- Süre sınırına uy, eksikleri yaz.
- README, test ve okunurluk puanlanır.
- Hibrit koşulları yazılı iste.

## Tuzaklar

- 4 saatlik ödeve günler harcamak.
- README ya da test olmadan göndermek.
- “Hibrit”i çoğunlukla uzaktan sanmak.

## Devamı sorulabilir

- Ev ödevinin README’sine ne yazarsın?
