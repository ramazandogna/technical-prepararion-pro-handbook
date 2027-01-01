---
id: beh-dd-scrape-compare
baslik: AI ile eşleştirme yapan projende eşleşmelerin iyi olduğunu nereden biliyorsun?
soru_en: Tell me about Scrape & Compare. How does the AI matching work, and how do you know whether the matches are any good?
konu: davranis
zorluk: orta
onem: ek
tur: proje
dakika: 8
etiketler: ["proje-anlatimi","ai","eslestirme","evals","yan-proje"]
kaynaklar: ["ios:beh-dd-scrape-compare"]
ilgili: ["beh-dd-scraping-system","ai-evals-testing","ai-structured-output-zod"]
sahip: w7
---
## Soru

*“Scrape & Compare’i anlat. AI eşleştirmesi nasıl çalışıyor ve eşleşmelerin iyi olduğunu nereden biliyorsun?”*

## İpuçları

1. Model çıktısına güvenilen bir kaynak gibi mi davranıyorsun?
2. Etiketli veri setin yoksa kaliteyi nasıl ölçersin?
3. Hangi kurallar modelin dışında, düz kodla kalmalı?
4. Her çağrının bedeli var. Kaç ilan modele hiç gitmeden elenebilir?

## Kısa cevap

Projeyi içinde AI adımı olan bir pipeline olarak anlatır, zamanın çoğunu ölçüm, maliyet ve hata yönetimine ayırırım. ==Demoyu mühendislikten ayıran şey, eşleşmenin iyi olduğunu nasıl bildiğindir.== Olgunluğunu da olduğu gibi söylerim.

## Cevap

### 1. Sorun

Anahtar kelime araması neden yetmiyor? Eş anlamlılar, farklı kıdem ifadeleri, karışık diller.

### 2. Pipeline

```text
[ilanları topla] → [normalleştir, sakla] → [kesin filtreler] → [AI puanı] → [sıralı sonuç + neden]
```

==Kesin filtreleri modelin önüne koy.== Konum, dil ve vize desteği düz kodla elenir. Hem ucuzdur hem her seferinde aynı sonucu verir.

### 3. Model güvenilmezdir

- Çıktıyı şemayla doğrula, uymazsa sınırlı sayıda dene ya da yedeğe düş.
- Aynı ilanı iki kez puanlama, sonucu sakla.

### 4. Kaliteyi ölç

Büyük bir etiketli set şart değil:

1. Küçük bir ilan setini elle “uygun” ya da “uygun değil” diye işaretle.
2. Sistemin ilk k sonucunda kaç uygun olduğuna bak:

```ts
const precisionAtK = (ranked: string[], good: Set<string>, k: number) =>
  ranked.slice(0, k).filter((id) => good.has(id)).length / k
```

3. Aynı ölçüyü düz anahtar kelime aramasında hesapla. AI bunu geçmiyorsa maliyeti boşunadır.

### 5. Maliyet ve gecikme

Çalıştırma başına çağrı sayısı, toplu işleme, ilk elemede küçük model.

### 6. Olgunluğu dürüst söyle

“It's a working prototype. Here is what I'd need before trusting it” demek, abartmaktan güçlü bir cevaptır.

## Aklında kalsın

- AI, pipeline’ın yalnız bir adımı.
- Kesin kural modelin dışında.
- Küçük etiketli set ve basit bir baseline.
- Maliyet ve olgunluk dürüstçe.

## Tuzaklar

- “AI hallediyor.”
- Hiç ölçüm yapmamak.
- Prototipi ürün gibi sunmak.

## Devamı sorulabilir

- Model değişince kalitenin düştüğünü nasıl anlarsın?
