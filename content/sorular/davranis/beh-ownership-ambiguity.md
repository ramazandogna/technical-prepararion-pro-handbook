---
id: beh-ownership-ambiguity
baslik: Gereksinimleri belirsiz bir hedef verildiğinde nasıl ilerledin?
soru_en: Tell me about a time you were given a goal with unclear requirements. How did you move forward?
konu: davranis
zorluk: orta
onem: sart
tur: davranis
dakika: 4
etiketler: ["sahiplenme","belirsizlik","planlama","davranis"]
kaynaklar: ["ios:beh-ownership-ambiguity"]
ilgili: ["beh-dd-accessibility-platform","beh-prioritisation-deadline","ip-clarifying-requirements"]
sahip: w7
---
## Soru

*“Sana gereksinimleri net olmayan bir hedef verildiği bir zamanı anlat. Nasıl ilerledin?”*

## İpuçları

1. İlk hafta, çok kod yazmadan önce ne yaptın?
2. Kafandaki varsayım ile yazılı varsayım arasında ne fark var?
3. Riski küçük ve teslim edilebilir bir parçayla nasıl azalttın?
4. Kimleri, nasıl haberdar tuttun?

## Kısa cevap

Açık soruları listeler, varsayımları yazıya döker ve ilk sürüm için “bitti” tanımını ilgililerle netleştiririm. Sonra en riskli parçadan küçük bir dilimle başlarım. ==Netliği beklemem, üretirim.==

## Cevap

### Ne puanlanıyor?

Belirsizlikte durup beklemen mi, yoksa netlik üretmen mi? Görevlerin değil sonucun sorumluluğunu alıyor musun?

### Yapı

1. **Hedef ve bilinmeyenler:** kullanıcı, kapsam, teknoloji, tarih.
2. **Netlik üretme:** kime ne sordun, hangi varsayımları yazdın, ilk sürümde “bitti” ne demekti?
3. **Riski azaltma:** küçük ilk dilim, prototip ya da en riskli yere kısa bir deneme.
4. **Hizalama:** kısa yazılı güncellemeler ve karar kayıtları.
5. **Sonuç ve öğrendiğin.**

### İşe yarayan küçük belge

Yarım sayfalık bir not çoğu belirsizliği çözer:

```text
Hedef:          Beta'da bir müşteri ürünü kendi sitesine kurabilsin.
Kapsam dışı:    Faturalama, çoklu dil.
Varsayımlar:    Müşteri script ekleyebiliyor. (Onay bekliyor)
Açık sorular:   Hangi tarayıcılar destekleniyor? -> ürün sahibi, cuma
En büyük risk:  Kurulum müşterinin sitesinde çalışmayabilir -> önce bunu dene
```

Bu örnek biçimi gösterir, kendi projene göre yaz.

### En riskli parçadan başla

Kolay işle başlamak ilerliyormuş hissi verir ama sürprizi sona bırakır. ==Erken bulunan sorun ucuzdur.==

### Görünmeyen işleri de anlat

Sunucu kurulumu, pipeline, deploy. Parlak değiller, ama uçtan uca sorumluluğun kanıtıdırlar.

## Aklında kalsın

- Belirsizliği yazılı soru ve varsayıma çevir.
- Küçük bir ilk kapsam tanımla.
- En riskli parçayı önce dene.
- Kararları yazılı tut.

## Tuzaklar

- Gereksinimi birinin getirmesini beklemek.
- Hiçbir şeyi doğrulamadan her şeyi yapmak.

## Devamı sorulabilir

- Beta için neyi yapmamaya karar verdin?
- Kapsamın doğru olduğunu nereden bildin?
