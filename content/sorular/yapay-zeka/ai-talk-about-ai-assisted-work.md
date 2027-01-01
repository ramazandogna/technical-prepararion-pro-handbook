---
id: ai-talk-about-ai-assisted-work
baslik: Günlük işinde AI araçlarını nasıl kullanıyorsun, AI’ın yanıldığı bir anı anlat
soru_en: How do you use AI tools in your day-to-day work? Give me a concrete example, including a time the AI was wrong.
konu: yapay-zeka
zorluk: orta
onem: sart
tur: davranis
dakika: 5
etiketler: ["ai","ai-araclari","davranis","ownership","code-review"]
kaynaklar: ["ios:ai-talk-about-ai-assisted-work"]
ilgili: ["ai-interview-ai-policy","ai-debug-generated-retry","beh-star-story-bank"]
sahip: w7
---
## Soru

*“Günlük işinde AI araçlarını nasıl kullanıyorsun? AI’ın yanıldığı bir durumu da içeren somut bir örnek ver.”*

## İpuçları

1. İki uçtan da kaçın: “Hiç kullanmam” ve “Kodumun çoğunu o yazıyor”.
2. İşlerini ikiye ayır: AI’ın güçlü olduğu işler ve ona güvenmediğin işler.
3. İyi hikâyede gerçek bir hata var: ne üretti, nasıl fark ettin, sonra neyi değiştirdin?
4. İskelet: “Şunlar için kullanırım. Şunu incelemeden almam, çünkü… Bir keresinde… üretti, testim yakaladı, o günden beri…”

## Kısa cevap

Tekrarlı işlerde ve tanımadığım kodu keşfederken kullanırım, güvenlik ve eşzamanlılık gibi alanlarda satır satır incelerim. Yanıldığı gerçek bir örneği ve sonrasında koyduğum kuralı anlatırım. ==Merge ettiysem o kod benimdir.==

## Cevap

### Soru aslında neyi ölçüyor?

Araç sorusu gibi görünür, ama muhakeme ve sahiplenme sorusudur. Mülakatçı ölçülü bir güven duymak ister: ne hayranlık ne ret.

### 90 saniyelik yapı

1. **İşe yaradığı yer:** DTO ve test iskeleti, net tarifli migration, yeni bir API’yi tanıma, eski kodu açıklatma, sonradan doğrulayacağın ilk regex ya da SQL taslağı.
2. **Dikkat ettiğin yer:** kimlik doğrulama ve girdi işleme, eşzamanlılık ve tekrar deneme, üretim verisine dokunan işler, eski sürümünü hatırlıyor ya da uyduruyor olabileceği kütüphane API’leri.
3. **Gerçek bir hata:** ne üretti, hangi belirti ya da test ortaya çıkardı, nasıl düzelttin.
4. **Koyduğun kural:** “Üretilen mantığı kabul etmeden önce test durumlarını kendim yazıyorum. Yeni bağımlılığın gerçekten var olduğunu ve bakımının sürdüğünü kontrol ediyorum.”
5. **Sahiplenme:** “Bir ekip arkadaşımın PR’ına uyguladığım çıtayı uygularım.”

### Teknik örnek nasıl anlatılır?

Aşağıdaki, hikâyenin ne kadar somut olması gerektiğini gösteren bir örnektir. Kendi yaşadığın olayı aynı netlikte anlat:

> Asistan bir retry yardımcısı yazdı, ama HTTP 503’te hiç tekrar denemiyordu. Çünkü `fetch` hata durum kodunda reject etmez, normal şekilde resolve eder. 503 döndüren sahte bir sunucuyla yazdığım test bunu yakaladı.

### Dürüstlük kuralları

- Ölçmediğin bir verim rakamı söyleme.
- Doğrudan sorulduğunda AI kullandığını saklama, katkısını da küçültme.
- Eski işyerin bu araçları kısıtladıysa söyle ve kişisel projelerinde ne yaptığını anlat.

## Aklında kalsın

- İki güçlü kullanım, iki temkinli alan, bir gerçek hata.
- Hatayı nasıl yakaladığın, hatanın kendisinden önemlidir.
- Hikâyeyi yeni bir kuralla bitir.

## Tuzaklar

- “Beni 5 kat hızlandırıyor” gibi ölçülmemiş iddialar.
- İçinde hata olmayan bir hikâye: inceleme yapmadığın izlenimi verir.
- Hikâye uydurmak. Takip soruları bunu ortaya çıkarır.

## Devamı sorulabilir

- AI’ın ürettiği büyük bir diff’i nasıl verimli incelersin?
- Testlerini AI’a yazdırır mısın?
