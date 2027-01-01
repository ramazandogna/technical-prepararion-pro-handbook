---
id: layout-thrashing-olcum
baslik: Layout thrashing’in maliyetini bir deneyle nasıl ölçersin?
soru_en: How would you build a small experiment that measures the cost of layout thrashing, and what would you expect to see as the list grows?
konu: tarayici
zorluk: orta
onem: iyi
tur: proje
dakika: 10
etiketler: ["layout","performance","benchmark","devtools"]
kaynaklar: ["repo:content/kaynak/repolar/layout-thrashing-experiment/README.md"]
ilgili: ["fe-layout-thrashing","fe-inp-debugging"]
sahip: w3
---
## Soru

“Okuma ile yazmayı ayır, hızlanır” demek kolay. 1000 kutuluk küçük bir sayfa hazırla, iki sürümü ölç ve farkı sayıyla göster. Liste iki katına çıkınca iki sürümün süresi nasıl değişir?

## İpuçları

1. İki sürüm aynı DOM üzerinde, aynı son durumu üretmeli. Değişen tek şey okuma ve yazma sırası olsun.
2. Yazmalar layout’u yalnızca eskitir. Süreyi durdurmadan önce son layout’u da hesaba katmalısın.
3. Tek ölçüme güvenme. Isınma turu at, birkaç kez çalıştır, ortancayı al.
4. 250, 500, 1000, 2000 kutuyla dene. Hangi sürüm doğrusal, hangisi karesel büyüyor?

## Kısa cevap

Aynı listeyi iki fonksiyonla güncelleyip `performance.now()` ile ölçerim: biri her turda okuyup yazar, öbürü önce hepsini okur. 1000 kutuda iç içe sürüm yaklaşık 150 ms, ayrılmış sürüm yaklaşık 2,5 ms sürdü. ==Asıl bulgu büyüme biçimi: iç içe sürüm karesel, ayrılmış sürüm doğrusal büyüyor.==

## Cevap

### Deney sayfası

```html
<!doctype html>
<div id="kutular"></div>
<script>
  const kap = document.getElementById('kutular')

  function kur(n) {
    kap.replaceChildren(...Array.from({ length: n }, () => {
      const d = document.createElement('div')
      d.textContent = 'Test'
      d.style.cssText = 'padding:10px;border:1px solid black'
      return d
    }))
    kap.offsetHeight // başlangıç layout'u ölçüme karışmasın
    return [...kap.children]
  }

  function icIce(kutular) {
    for (const k of kutular) {
      const w = k.offsetWidth         // oku: layout'u zorlar
      k.style.width = w + 1 + 'px'    // yaz: layout'u eskitir
    }
  }

  function ayrik(kutular) {
    const w = kutular.map((k) => k.offsetWidth)
    kutular.forEach((k, i) => { k.style.width = w[i] + 1 + 'px' })
  }

  function olc(fn, n, tekrar = 9) {
    const sureler = []
    for (let i = 0; i < tekrar; i++) {
      const kutular = kur(n)
      const t = performance.now()
      fn(kutular)
      kap.offsetHeight                // bekleyen son layout da süreye girsin
      sureler.push(performance.now() - t)
    }
    return sureler.sort((a, b) => a - b)[Math.floor(tekrar / 2)]
  }

  olc(icIce, 1000); olc(ayrik, 1000)  // ısınma
  for (const n of [250, 500, 1000, 2000])
    console.log(n, olc(icIce, n).toFixed(1), olc(ayrik, n).toFixed(1))
</script>
```

### Sonuç

Headless Chrome 161, Apple M2 Pro, dokuz tekrarın ortancası:

| Kutu | İç içe (ms) | Ayrık (ms) | Oran |
|---|---|---|---|
| 250 | 10,0 | 0,6 | 17 kat |
| 500 | 40,1 | 1,4 | 29 kat |
| 1000 | 149,9 | 2,5 | 60 kat |
| 2000 | 564,2 | 5,4 | 104 kat |

Kutu sayısı ikiye katlanınca iç içe sürüm yaklaşık dört katına çıkıyor: her tur layout istiyor, her layout’un maliyeti de listeyle büyüyor. Ayrık sürümde tek bir toplu layout var.

==Bu yüzden “60 kat hızlandı” tek başına eksik bir cümledir, oranı liste boyu belirler.== Senin makinende sayılar farklı çıkar, eğilim aynı kalır.

### DevTools’ta nasıl görünür?

1. Performance sekmesinde kaydı başlat, iç içe sürümü çalıştır, kaydı durdur.
2. Main satırında tek bir uzun task görürsün. Altında yüzlerce küçük mor Layout bloğu dizilidir.
3. Bloğa tıkla. “Forced reflow” bilgisi, okumayı yapan satırı gösterir.
4. Ayrık sürümde aynı yerde tek bir Layout bloğu kalır.

### Ölçümün sınırı

`performance.now()` toplam süreyi verir, sebebini söylemez. Sebep için profil gerekir. Headless, güçlü bir bilgisayarda alınan sayı da kullanıcının telefonunu anlatmaz. DevTools’ta CPU throttling açıp tekrar dene.

## Aklında kalsın

- Karşılaştırılan iki sürüm aynı sonucu üretmeli.
- Süreyi durdurmadan önce bekleyen layout’u da zorla.
- İç içe okuma yazma karesel, ayrık sürüm doğrusal büyür.
- Oranı verirken liste boyunu ve ortamı da söyle.

## Tuzaklar

- Son layout’u ölçmemek. Ayrık sürüm olduğundan da hızlı görünür.
- “1000 elementte 2000 layout olur” demek. Yazma layout’u çalıştırmaz, yalnızca eskitir. Zorlanan hesap okuma başına birdir.

## Devamı sorulabilir

- Kutular `position: absolute` olsaydı sonuç değişir miydi?
- Bu kontrolü CI’da bir performans bütçesine nasıl çevirirdin?
