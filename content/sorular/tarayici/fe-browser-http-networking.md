---
id: fe-browser-http-networking
baslik: URL yazınca ne olur, HTTP/2 ve HTTP/3 frontend’de neyi değiştirir?
soru_en: What happens when you type a URL, and what do HTTP/2 and HTTP/3 change for the way you ship a frontend?
konu: tarayici
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["http","dns","tls","http2","http3"]
kaynaklar: ["sbe:fe-browser-http-networking"]
ilgili: ["net-what-happens-url","net-http-versions","fe-critical-rendering-path","net-dns-resolution"]
sahip: w3
---
## Soru

Adres çubuğuna URL yazıp Enter’a bastın. Ağ tarafında sırayla ne olur? HTTP/1.1, HTTP/2 ve HTTP/3 farkı, bundle ve görsel yükleme kararlarını nasıl etkiler?

## İpuçları

1. İlk HTML baytından önce kaç gidiş dönüş var: isim çözme, bağlantı, şifreleme, istek?
2. HTTP/1.1’de bir bağlantıda cevaplar sıra bekler. Tarayıcı bunu nasıl dolanıyordu?
3. HTTP/2 tek bağlantıda çok istek taşır. Tek bir TCP paketi kaybolursa hepsine ne olur?

## Kısa cevap

Sıra: DNS, bağlantı ve TLS, HTTP isteği, HTML, alt kaynaklar, render. ==HTTP/2 tek bağlantıda paralel istek sağlar, HTTP/3 bunu QUIC üstüne taşıyarak bir paket kaybının bütün istekleri bekletmesini önler.== Dosyaları tek dev pakette birleştirme ihtiyacı azalır.

## Cevap

### Yol

```text
1 Cache ve Service Worker : cevap zaten burada olabilir
2 DNS                     : example.com -> IP
3 Bağlantı                : TCP + TLS 1.3 (2 gidiş dönüş) ya da QUIC (1 gidiş dönüş)
4 İstek                   : GET / -> HTML (ilk bayta kadar geçen süre: TTFB)
5 Alt kaynaklar           : CSS, JS, font, görsel
6 Render
```

Mobil ağda her gidiş dönüş 100 ms’yi bulabilir. CDN kullanıcıya yakın olduğu için 3. ve 4. adımı kısaltır.

### Sürümler

| | HTTP/1.1 | HTTP/2 | HTTP/3 |
|---|---|---|---|
| Taşıma | TCP | TCP | QUIC (UDP üstünde) |
| Paralellik | Bağlantı başına sırayla, ~6 bağlantı | Tek bağlantıda çok stream | Aynı |
| Header | Düz metin, tekrarlı | HPACK sıkıştırma | QPACK |
| Paket kaybı | O bağlantı bekler | **Bütün** stream’ler bekler | Yalnızca ilgili stream bekler |
| Ağ değişimi | Yeniden bağlan | Yeniden bağlan | Bağlantı sürebilir |

Birinin gecikmesinin arkadakileri bekletmesine head-of-line blocking denir. HTTP/2 bunu HTTP katmanında çözdü, TCP katmanında bıraktı. ==HTTP/3’ün varlık sebebi budur.==

### Frontend kararları

- **Domain sharding’i bırak.** Kaynakları birçok alt domain’e bölmek artık ek bağlantı maliyetidir.
- **Tek dev bundle yerine route chunk’ları.** Değişen parça dışındakiler cache’te kalır. Yüzlerce minik dosya da iyi değildir: sıkıştırma kötüleşir, import zinciri waterfall üretir.
- **Erken bağlan, kritik olanı öne al:**

```html
<link rel="preconnect" href="https://cdn.example.com">
<link rel="dns-prefetch" href="https://analytics.example.com">
<link rel="preload" as="font" type="font/woff2" href="/inter.woff2" crossorigin>
```

`preconnect`’i yalnızca hemen kullanacağın bir iki origin için yaz. Kullanılmayan `preload` bant genişliğini gerçek ihtiyaçtan çalar.

### Kontrol et

DevTools Network sekmesinde Protocol sütununu aç: `h2` ya da `h3` görmelisin. HTTP/3’e ilk ziyarette genellikle `Alt-Svc` header’ı ile geçilir, bu yüzden ilk istek `h2` olabilir.

## Aklında kalsın

- Cache, DNS, bağlantı, TLS, istek, render.
- HTTP/2 paralel, HTTP/3 kayıpta da paralel.
- Multiplexing istek maliyetini düşürür, istek sayısını düşürmez.
- Resource hint’leri az ve yerinde kullan.

## Tuzaklar

- “HTTP/2 geldi, bundle gerekmez” demek.
- HTTP/2 Server Push önermek. Chrome desteği kaldırdı, yerine `preload` ve 103 Early Hints kullanılır.

## Devamı sorulabilir

- DNS hangi cache katmanlarından geçer?
- TTFB 1,5 saniye ise sebebi nasıl ayırırsın?
