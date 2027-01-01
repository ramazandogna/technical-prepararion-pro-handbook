---
id: ai-interview-ai-policy
baslik: Mülakatta AI kullanabilir misin, izin varsa ve yoksa nasıl davranırsın?
soru_en: The second round is a 60-minute pairing exercise in your own editor. How do you find out whether AI assistants are allowed, and how would you behave in each case?
konu: yapay-zeka
zorluk: kolay
onem: sart
tur: kavram
dakika: 4
etiketler: ["ai","mulakat-sureci","ai-araclari","live-coding"]
kaynaklar: ["ios:ai-interview-ai-policy"]
ilgili: ["ai-assisted-coding-round","ai-talk-about-ai-assisted-work","ip-interview-types"]
sahip: w7
---
## Soru

İşe alım uzmanı şöyle yazdı: *“İkinci tur, kendi editöründe yapacağın 60 dakikalık bir eşli kodlama çalışması.”*

AI asistanının serbest olup olmadığını **nasıl öğrenirsin**? Serbest olan turda ve yasak olan turda **nasıl davranırsın**?

## İpuçları

1. Kural şirkete göre, hatta tura göre değişir. Belirsizliği kaldırmanın en ucuz yolu ne?
2. Kodu asistan yazabiliyorsa mülakatçı sende neyi puanlıyor?
3. Sırayla düşün: önce yazılı sor. Serbestse ne yaptığını sesli anlat ve her öneriyi incele. Yasaksa aracı kapat.
4. Başlangıç cümlesi: “Başlamadan sorayım, AI asistanı kullanabilir miyim? Kullanırsam ne istediğimi ve neden istediğimi söyleyeceğim, çıkan kodu da test edeceğim.”

## Kısa cevap

Turdan önce yazılı sorarım, turun başında mülakatçıya bir kez daha doğrulatırım ve kurala uyarım. ==AI serbestse puanlanan şey yazma hızım değil, muhakememdir.== Yasaksa otomatik tamamlamayı ekran paylaşmadan önce kapatırım.

## Cevap

### Neden varsayım yapmazsın?

Sektörde tek bir kural yok. İki resmi örnek bunu gösteriyor:

- **Canva**, backend, frontend ve makine öğrenmesi adaylarından teknik mülakatta Copilot, Cursor, Claude gibi araçları kullanmalarını bekliyor.
- **Anthropic**, canlı mülakatlarda ve evde yapılan ödevlerde aksi söylenmedikçe AI kullanılmamasını istiyor.

Yasaklı aracı kullanmak, ya da kural belirsizken sessizce kullanmak dürüstlük sorunu sayılır. ==Zayıf bir çözüm seni zorlar, gizli araç kullanımı süreci bitirir.==

### Nasıl sorarsın?

İşe alım uzmanına yazılı cevap ver:

```text
Are AI coding assistants allowed in the pairing round?
Are there any restrictions, for example autocomplete only?
```

Tur başında mülakatçıya aynı şeyi tek cümleyle doğrulat.

### AI serbestse

1. **Önce parçala.** İlk prompt’tan önce planı sesli söyle.
2. **Ne istediğini anlat.** “Parser iskeletini ona yazdıracağım, sınır durumlarını kendim yazacağım.”
3. **Her öneriyi incele.** Neye baktığını söyle: hata yönetimi, sınır durumları, karmaşıklık. Yanlışı reddet ya da düzelt.
4. **Çalıştırarak doğrula.** Kısa bir test, “doğru görünüyor” demekten güçlüdür.

### AI yasaksa

Ekran paylaşmadan önce satır içi tamamlamayı kapat. Ekranda beliren gri öneri, kullanmasan bile kötü görünür. Temelleri yardımsız yazmaya hazır ol: veri yapıları, async akış, HTTP, SQL.

### Evde yapılan ödevde

Yazılı kurala uy. AI serbestse README’de nerede kullandığını ve neyi kontrol ettiğini yaz. Sonraki görüşmede kodu canlı açıklaman ya da genişletmen istenir, bu yüzden her satırı anlaman gerekir.

## Aklında kalsın

- Evrensel kural yok. Her şirkette ve her turda sor.
- Yazılı sor, tur başında doğrulat.
- AI serbest turda parçalama, inceleme ve doğrulama puanlanır.
- Ödevde açıklayamadığın satır bırakma.

## Tuzaklar

- Otomatik tamamlamayı AI saymamak.
- Asistan yazarken sessiz kalmak.
- Açıklayamadığın AI kodunu ödev olarak teslim etmek.

## Devamı sorulabilir

- Bu AI önerisini kabul etmeden önce nasıl incelersin?
- Mülakatçı da kuralı bilmiyorsa ne yaparsın?

## Kaynaklar

- [Canva Engineering: Yes, You Can Use AI in Our Interviews](https://canva.dev/blog/engineering/yes-you-can-use-ai-in-our-interviews)
- [Anthropic: Candidate AI guidance](https://www.anthropic.com/candidate-ai-guidance)
