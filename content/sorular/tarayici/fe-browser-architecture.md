---
id: fe-browser-architecture
baslik: Chrome hangi process ve thread’lerden oluşur, main thread neden boş kalmalı?
soru_en: Describe the architecture of a modern browser such as Chrome. Which processes and threads exist, and why does keeping the main thread free matter?
konu: tarayici
zorluk: orta
onem: iyi
tur: kavram
dakika: 5
etiketler: ["browser","main-thread","compositor","process"]
kaynaklar: ["ios:fe-browser-architecture"]
ilgili: ["fe-browser-web-workers","fe-inp-debugging","os-process-vs-thread","fe-critical-rendering-path"]
sahip: w3
---
## Soru

Bir sekme çökünce neden bütün tarayıcı kapanmaz? Chrome’daki process’leri ve bir sayfanın içindeki thread’leri anlat. “Main thread’i boş tut” tavsiyesi nereden geliyor?

## İpuçları

1. Çöken sekmenin öbürlerini etkilememesi için aralarında nasıl bir sınır olmalı?
2. Bir sayfada JavaScript, style, layout ve event handler’ları hangi thread çalıştırır?
3. O thread meşgulken bile kaydırma akıcı kalabiliyor. İşi kim yapıyor, hangi CSS özellikleri bundan yararlanır?

## Kısa cevap

Chrome çok process’lidir: tarayıcı, GPU, ağ gibi servisler ve siteler için ayrı, sandbox’lı renderer’lar. ==Renderer içinde JavaScript, style, layout ve paint aynı main thread’i paylaşır.== 200 ms süren bir fonksiyon bu yüzden tıklamayı da çizimi de 200 ms bekletir.

## Cevap

### Process’ler

```text
Browser process      adres çubuğu, gezinme, izinler
GPU process          ekrana çizim
Network / storage    ayrı servisler
Renderer (site A)    sandbox içinde
Renderer (site B)    sandbox içinde
```

**Site isolation:** Farklı siteler farklı renderer’da çalışır, sayfadaki başka siteden gelen iframe de buna dahildir. Kazancı iki tanedir: bir sayfa çökerse öbürü ayakta kalır, Spectre gibi bellek okuyan saldırılar başka sitenin verisine ulaşamaz. Bedeli ek bellektir.

### Renderer içindeki thread’ler

| Thread | İşi |
|---|---|
| **Main** | JavaScript, DOM, style, layout, paint kaydı, event handler |
| **Compositor + raster** | Katmanları piksele çevirir, kareyi birleştirir, kaydırır |
| **Worker** | Senin açtığın ayrı JavaScript thread’i, DOM’a erişemez |

Compositor main thread’e sormadan kaydırabilir, `transform` ve `opacity` animasyonunu sürdürebilir. Bunu kendin gör:

```html
<style>
  @keyframes kay { to { transform: translateX(200px) } }
  @keyframes it  { to { left: 200px } }
  .kutu { position: relative; width: 50px; height: 50px; background: teal }
  #a { animation: kay 1s infinite alternate }
  #b { animation: it 1s infinite alternate }
</style>
<div id="a" class="kutu"></div>
<div id="b" class="kutu"></div>
<button onclick="const t = performance.now(); while (performance.now() - t < 2000) {}">
  2 saniye kilitle
</button>
```

Butona basınca `left` ile giden kutu donar, `transform` ile giden devam eder.

### Neden boş kalmalı?

60 Hz ekranda kare başına yaklaşık 16,7 ms var. ==50 ms’yi aşan işe long task denir; bu sırada gelen tıklama sırada bekler ve INP kötüleşir.==

- Uzun işi böl, aralarda `scheduler.yield()` ya da `setTimeout` ile thread’i bırak.
- Ağır hesabı Worker’a taşı.
- Animasyonda `transform` ve `opacity` kullan.
- Üçüncü parti script’leri bütçeye bağla. Hepsi senin main thread’ini kullanır.

## Aklında kalsın

- Process yalıtım, thread iş bölümüdür.
- JavaScript ile layout aynı thread’i paylaşır.
- Compositor `transform` ve `opacity`’yi tek başına yürütür.
- 50 ms üstü = long task.

## Tuzaklar

- “JavaScript ayrı, çizim ayrı thread’de” demek.
- `async` fonksiyonun işi başka thread’e taşıdığını sanmak. Hesap yine main thread’dedir.

## Devamı sorulabilir

- Worker’ın sınırları neler?
- `will-change` ne zaman yardım eder, ne zaman zarar verir?
