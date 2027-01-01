---
id: ai-multi-agent-when
baslik: Tek agent ne zaman yetmez, çoklu agent mimarisine ne zaman geçersin?
soru_en: A colleague proposes a planner agent, a coder agent and a reviewer agent. When does a multi-agent design pay off, and when does it make things worse?
konu: yapay-zeka
zorluk: zor
onem: ek
tur: karsilastirma
dakika: 6
etiketler: ["ai","agents","multi-agent","mimari","maliyet"]
kaynaklar: []
ilgili: ["ai-agent-loop-workflow","ai-context-management","ai-cost-latency-rate-limits"]
sahip: w7
---
## Soru

Bir arkadaşın “planlayıcı, kodlayıcı ve inceleyici” olarak üç agent öneriyor. **Çoklu agent ne zaman işe yarar, ne zaman işi kötüleştirir?**

## İpuçları

1. Alt agent ana agent’ın gördüklerinin ne kadarını görür?
2. İş birbirinden bağımsız parçalara ayrılıyor mu, yoksa her parça diğerini etkiliyor mu?
3. Toplam token ne olur?
4. Hangi alt iş çok okuyup az şey döndürür?

## Kısa cevap

Çoklu agent, paralel yürüyebilen ve çok okuma isteyen işlerde kazandırır: geniş araştırma, birden çok kaynağı tarama. ==Parçalar birbirine bağlıysa kaybedilen bağlam, kazanılan paralellikten pahalıdır.== Önce tek agent’la ölçerim.

## Cevap

### Gerçekte ne kazandırır?

- **Temiz bağlam:** alt agent on binlerce token okur, ana agent’a kısa bir özet döner.
- **Paralellik:** bağımsız dallar aynı anda yürür.
- **Taze göz:** inceleyen agent, yazanın gerekçelerini görmeden koda bakar.

### Bedeli

Anthropic kendi araştırma sisteminde agent’ların sohbete göre yaklaşık 4 kat, çoklu agent’ın yaklaşık 15 kat token kullandığını yazdı. Aynı yazıda çoklu sistem, kendi araştırma değerlendirmelerinde tek agent’ı %90,2 geçti. Aynı yazı, tüm agent’ların aynı bağlamı paylaşması gereken ve çok bağımlılık içeren işlerin **kötü aday** olduğunu, kodlama işlerinin çoğunda paralel yürüyecek parçanın az olduğunu söylüyor.

### Arkadaşının önerisi

Planlayıcı “tarih UTC saklansın” kararını kodlayıcıya yazmayı unutursa kodlayıcı bunu bilmez. Her devir bir bilgi kaybıdır. Daha iyi bir başlangıç:

```text
Tek agent: planla → yaz → test et        (bağlam kesilmez)
   ├─ alt agent: "ödeme modülünü kim kullanıyor?"  → 10 satır özet
   └─ alt agent: bitmiş diff'i gereksinime göre incele → bulgu listesi
```

Yazma işi tek elde, okuma ve inceleme ayrılmış durumda.

### Karar tablosu

| Soru | Evetse |
| --- | --- |
| Parçalar birbirini beklemeden yürüyor mu? | Çoklu agent adayı |
| Alt iş çok okuyup az mı döndürüyor? | Alt agent kullan |
| İki agent aynı dosyaya mı yazacak? | Tek agent’ta kal |
| Adımlar önceden belli mi? | Workflow yaz |
| Görevin değeri 15 kat token’ı kaldırıyor mu? | Hayırsa tek agent |

### Devrederken ne yazarsın?

Hedef, sınır, beklenen çıktı biçimi, bilinmesi gereken kararlar. ==Alt agent senin aklındakini değil, yalnız yazdığını bilir.==

## Aklında kalsın

- Bağımsız ve okuma ağırlıklı iş: çoklu agent.
- Birbirine bağlı yazma işi: tek agent.
- Her devir bilgi kaybeder.
- Maliyeti görev değeriyle karşılaştır.

## Tuzaklar

- İnsan ekibinin ünvanlarını agent’lara kopyalamak.
- Tek agent’ı ölçmeden mimariyi büyütmek.
- Alt agent’ın çıktısını doğrulamadan kabul etmek.

## Devamı sorulabilir

- İki alt agent çelişen sonuç döndürürse ne yaparsın?

## Kaynaklar

- [Anthropic: How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)
- [Anthropic: Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
