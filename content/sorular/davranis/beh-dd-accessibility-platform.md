---
id: beh-dd-accessibility-platform
baslik: Liderlik ettiğin bir platformu baştan sona anlat: mimari, kararlar, pişmanlıklar
soru_en: You mentioned leading backend and infrastructure for an accessibility platform. Walk me through it: what it does, how it's built, the key decisions, and what you would change.
konu: davranis
zorluk: zor
onem: sart
tur: proje
dakika: 15
etiketler: ["proje-anlatimi","mimari","altyapi","docker","ci-cd","erisilebilirlik"]
kaynaklar: ["ios:beh-dd-accessibility-platform"]
ilgili: ["beh-dd-scraping-system","beh-ownership-ambiguity","ip-explaining-tradeoffs"]
sahip: w7
---
## Soru

*“Bir erişilebilirlik platformunda backend ve altyapıya liderlik ettiğini söyledin. Ne yaptığını, nasıl kurulduğunu, verdiğin önemli kararları ve bugün olsa neyi değiştireceğini anlat.”*

## İpuçları

1. Teknolojiden önce sorunu ve kullanıcıyı anlat.
2. Mimariyi çiz: istemciler, API, veri, arka plan işleri, deploy.
3. İki ya da üç karar hazırla. Her birinde elediğin alternatif olsun.
4. “Neyi değiştirirdin?” sorusuna tek ve dürüst bir cevabın olsun.

## Kısa cevap

Önce sorunu, sonra rolümü, ardından mimariyi çizerek anlatırım. İki üç kararı seçenek, tercih, gerekçe ve bedeliyle açıklar, sonucu ve bugün değiştireceğim bir şeyi söylerim. ==Puan, büyük resmin netliğine ve kararların sana ait olmasına verilir.==

## Cevap

### Altı adımlık anlatım

1. **Sorun ve kullanıcı (30 saniye).** Kim satın alıyor, kim kullanıyor, neyi çözüyor?
2. **Rolün.** Neye sen karar verdin, neye başkası? Sınırı net çiz.
3. **Mimari.** Konuşurken çiz. Neyin senkron, neyin arka planda çalıştığını işaretle.
4. **Kararlar.** Her biri için: seçenekler, tercih, neden, bedel.
5. **Sonuç.** Ölçebildiğini söyle, ölçemediğini tahmin olarak sunma.
6. **Bugün neyi değiştirirdin?** Bu cevabın ağırlığı yüksektir.

### Çizim iskeleti

```text
[istemci / embed] ──> [API servisi] ──> [veritabanı]
                           │
                           └──> [kuyruk / cache varsa] ──> [arka plan işi]

git push ──> [CI: build + test] ──> [Docker image] ──> [sunucular]
```

### Bir kararı nasıl anlatırsın?

Örnek kalıp, yönetilen platform yerine kendi sunucunda Docker:

- **Seçenekler:** yönetilen platform ya da kendi yapılandırdığın sunucu.
- **Neden:** kontrol ve maliyet.
- **Bedel:** güncelleme, izleme ve kesinti artık senin işin.

Bedelini söylemediğin karar, düşünülmemiş görünür.

### Gelecek sorulara iki cümlelik cevap yaz

- Kesintisiz nasıl deploy ettin? Nasıl geri aldın?
- Sunucu düşerse ne olur?
- Gizli anahtarları nerede tuttun?
- 100 müşteriye nasıl ölçeklenir, önce ne kırılır?
- Erişilebilirliği nasıl test ettin?

==Cevabını bilmediğin bir soru gelirse uydurma, nasıl öğreneceğini söyle.==

## Aklında kalsın

- Sorun, rol, mimari, kararlar, sonuç, pişmanlık.
- Her kararda bir alternatif ve bir bedel.
- Başkasının yaptığı işi kendine yazma.
- Çizimi iki dakikada yapacak kadar prova et.

## Tuzaklar

- Nedenini söylemeden teknoloji saymak.
- Arkadaşının yaptığı frontend’i sahiplenmek.
- “Hiçbir şeyi değiştirmezdim” demek.
- Ölçek rakamı uydurmak.

## Devamı sorulabilir

- Deploy ve geri alma sürecin nasıldı?
- Trafik on katına çıksa önce ne kırılırdı?
- Ürünün kendisinin erişilebilir olduğundan nasıl emin oldun?
