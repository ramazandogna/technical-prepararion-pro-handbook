# Kapı 09 — System design

> Durum: ☐ açık · Kanıt: [`evidence/design/*.md`](../evidence/) · Faz: Sistem nasıl büyür

## Amaç

Kod yazabilmekten sistem tasarlayabilmeye geçiş. Seniority'nin mülakatta ölçüldüğü yer burası.

## Neden bu kapı

Kapı 01–08 sana malzemeyi verdi: tip, runtime, işletim sistemi, ağ, veritabanı,
mesajlaşma. Bu kapı onları birleştirme becerisi. Ve bu birleştirme, senior
mülakatlarının merkezinde duruyor.

Önemli: bu kapıyı önceki kapılar olmadan yapmak mümkün, ama sonucu ezber olur.
"Cache koyalım" diyen ile "cache hit oranı %80 olursa DB yükü şu kadar düşer,
ölçmüştüm" diyen arasındaki fark önceki kapılardan gelir.

## Konu anlatımı

<!-- Sıra bu kapıya geldiğinde doldurulacak. -->

### Her tasarımda uygulanacak 10 adım

1. **Gereksinimler** — fonksiyonel ve fonksiyonel olmayan. Kapsamı daralt.
   "Bunu kapsam dışı bırakıyorum" demek bir mühendislik hamlesidir.
2. **Ölçek** — kaç kullanıcı (DAU), kaç istek/sn (ortalama ve tepe), kaç GB/TB,
   okuma/yazma oranı, veri saklama süresi. Sayılar kabaca olsun ama **olsun**.
3. **API** — birkaç endpoint imzası. Idempotency ve sayfalama burada belli olur.
4. **Veri modeli** — tablolar/koleksiyonlar, birincil anahtar, erişim desenleri.
   SQL mi NoSQL mi sorusunun cevabı erişim deseninden çıkar, modadan değil.
5. **Cache** — gerekli mi, nerede (client / CDN / uygulama / DB), ne kadar stale tolere edilir.
6. **Asenkron işleme** — hangi iş kullanıcıyı bekletmemeli? Orası kuyruktur.
7. **Mesajlaşma** — birden çok tüketici veya yeniden işleme ihtiyacı var mı?
   Yoksa Kafka'ya gerek yok; bunu söyleyebilmek artı puandır.
8. **Ölçekleme** — yatay ölçekleme nasıl, durum nerede duruyor (stateless servis),
   sharding/partitioning anahtarı ne, hot partition riski var mı.
9. **Hata senaryoları** — her kutu için: düşerse ne olur, veri kaybı olur mu,
   kısmi başarısızlık nasıl telafi edilir (retry, outbox, saga, idempotency).
10. **Gözlemlenebilirlik** — bu sistem bozulduğunda hangi üç grafiğe bakarım?

### Kapasite hesabı refleksi

Ezberlenecek birkaç büyüklük:
- 1 milyon DAU, kullanıcı başına 10 istek/gün ≈ 115 istek/sn ortalama, tepe ~3-5x.
- 1 KB'lık kayıt × 100 milyon = ~100 GB.
- Tek bir PostgreSQL örneği, iyi index'lenmiş basit query'lerde binlerce RPS taşır —
  "ölçek" diye erken dağıtık sisteme kaçma.

Bu hesapları yapmak seni "her şeye mikroservis" refleksinden korur.

### Sık geçen kavramlar

CAP ve gerçek hayattaki karşılığı (PACELC), eventual consistency, read replica ve
replikasyon gecikmesi, sharding stratejileri (hash / range / directory), consistent
hashing, outbox pattern, saga, CQRS, idempotent tüketici, dead letter, graceful
degradation, bulkhead, circuit breaker, rate limiting, tekilleştirme (dedup),
fan-out on write vs fan-out on read.

## Tasarlanacak sistemler

- URL shortener (hash çakışması ve okuma ağırlıklı yük).
- Chat sistemi (bağlantı yönetimi, mesaj sırası, teslim garantisi).
- Dosya yükleme sistemi (presigned URL, büyük dosya, retry).
- Bildirim sistemi (fan-out, öncelik, tekilleştirme).
- Job queue sistemi (**kendi projenin kalbi — en derin çalıştığın olsun**).
- Arama sistemi (indeksleme, sıralama, güncellik).
- E-ticaret sistemi (stok tutarlılığı, ödeme, tutarsızlık telafisi).
- Job matching sistemi (kendi ürününün gerçek ölçek hesabı).

## Görevler

- [ ] Her tasarımda şu sırayı uygula: gereksinimler → ölçek → API → veri modeli → cache → async işleme → ölçekleme → hata senaryoları → gözlemlenebilirlik.
- [ ] URL shortener tasarla (hash çakışması ve okuma ağırlıklı yük).
- [ ] Chat sistemi tasarla (bağlantı yönetimi, mesaj sırası, teslim garantisi).
- [ ] Dosya yükleme sistemi tasarla (presigned URL, büyük dosya, retry).
- [ ] Bildirim sistemi tasarla (fan-out, öncelik, tekilleştirme).
- [ ] Job queue sistemi tasarla (kendi projenin kalbi — en derin çalıştığın olsun).
- [ ] Arama sistemi tasarla (indeksleme, sıralama, güncellik).
- [ ] E-ticaret sistemi tasarla (stok tutarlılığı, ödeme, tutarsızlık telafisi).
- [ ] Job matching sistemi tasarla (kendi ürününün gerçek ölçek hesabı).
- [ ] Her tasarımda kapasite hesabı yap: kaç kullanıcı, kaç istek/sn, kaç GB, hangi darboğaz.

## Çalışma yöntemi

Her sistem için **45 dakika** ayır ve süreyi tut — mülakat süresi budur.
Önce kendi başına tasarla, **sonra** bir referans çözüme bak. Sırayı ters yaparsan
sadece okumuş olursun.

Tasarımı bitirince kendine üç soru sor:
- Hangi kutuyu "çünkü herkes koyuyor" diye koydum? Onu çıkarırsam ne bozulur?
- En büyük tek hata noktası (SPOF) nerede?
- Ölçek 10x artarsa ilk ne kırılır?

## Kanıt dosyası

`evidence/design/<sistem-adi>.md` — her sistem için tek dosya, sabit format:

```markdown
# <Sistem>
## 1. Gereksinimler (ve kapsam dışı bıraktıklarım)
## 2. Kapasite hesabı
## 3. API
## 4. Veri modeli ve erişim desenleri
## 5. Mimari şema
## 6. Cache / async / mesajlaşma kararları
## 7. Ölçekleme ve partitioning anahtarı
## 8. Hata senaryoları tablosu (kutu → düşerse → sistem ne yapar)
## 9. Gözlemlenebilirlik: bakacağım 3 grafik
## 10. Elenen alternatifler ve elenme sebepleri
```

10. bölüm en değerli olanı — seçmediklerini yazmayan tasarım, tasarım değil liste olur.

## Kapıyı geçme ölçütü

Bir tasarımı 45 dakikada, her kutu için "neden bu, alternatifi neydi" diyerek
anlatabiliyorsun.

## Kaynaklar

- [Designing Data-Intensive Applications](https://dataintensive.net/) (Kleppmann) — bu kapının tek zorunlu kitabı.
- [System Design Primer](https://github.com/donnemartin/system-design-primer) — ücretsiz, geniş kapsamlı.
- [ByteByteGo blog](https://blog.bytebytego.com/) — kısa, şemalı anlatımlar.
- [AWS Builders' Library](https://aws.amazon.com/builders-library/) — timeout, retry, iş yükü izolasyonu üzerine üretimden gelen yazılar.
- [High Scalability](http://highscalability.com/) — gerçek sistemlerin mimari yazıları.
- Şirket mühendislik blogları (Discord, Figma, Stripe, Shopify) — gerçek trade-off örnekleri.
