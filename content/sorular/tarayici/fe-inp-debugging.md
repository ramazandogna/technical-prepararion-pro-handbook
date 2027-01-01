---
id: fe-inp-debugging
baslik: Filtreye tıklamada INP 650 ms: sebebi nasıl bulur, nasıl düzeltirsin?
soru_en: Field data shows a p75 INP of 650 ms on the filter chips. How do you confirm the cause, and how do you bring it under 200 ms?
konu: tarayici
zorluk: zor
onem: sart
tur: hata-bul
dakika: 12
etiketler: ["inp","performance","long-tasks","scheduler"]
kaynaklar: ["ios:fe-inp-debugging"]
ilgili: ["fe-core-web-vitals","fe-layout-thrashing","fe-browser-web-workers","react-performance-transitions"]
sahip: w3
---
## Soru

Ürün listesi sayfasında saha verisi **p75 INP = 650 ms** gösteriyor. Kayıtlar kategori filtresine işaret ediyor. Handler bu. Sebebi nasıl doğrular, INP’yi 200 ms altına nasıl indirirsin?

```js
chips.addEventListener('click', (e) => {
  const category = e.target.closest('[data-cat]').dataset.cat
  chips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c.dataset.cat === category))

  const visible = allProducts.filter((p) => matches(p, category)) // 20.000 ürün, regex
  grid.innerHTML = visible.map(renderCard).join('') // binlerce kart

  grid.querySelectorAll('.card').forEach((card) => {
    card.style.minHeight = card.offsetHeight + 'px' // her kartta oku + yaz
  })

  analytics.track('filter', { category, count: visible.length }) // senkron
  localStorage.setItem('lastFilter', JSON.stringify({ category, visible }))
})
```

## İpuçları

1. INP tıklamadan sonraki ilk kareye kadar geçen süredir. Hangi üç parçadan oluşur, bu handler hangisini şişirir?
2. Satır satır git: kullanıcı tepkiyi görmeden önce hangisi şart, hangisi bekleyebilir?
3. Kodda bir layout thrashing döngüsü, dev bir `innerHTML` ve iki senkron yan iş var.
4. Önce chip’i güncelle, ana thread’i bırak, sonra az kart çiz. Analytics ve storage en sona kalsın.

## Kısa cevap

INP = input delay + processing + presentation delay. Handler bütün işi tek parça yaptığı için tarayıcı çizemiyor. ==Önce görsel tepkiyi çizdir, sonra ana thread’i bırakıp kalan işi küçült.==

## Cevap

### 1. Sebebi doğrula

Saha verisinde parçaları ayır:

```js
import { onINP } from 'web-vitals/attribution'

onINP((m) => send({
  value: m.value,
  target: m.attribution.interactionTarget,
  input: m.attribution.inputDelay,
  processing: m.attribution.processingDuration,
  presentation: m.attribution.presentationDelay,
}))
```

- **Input delay:** Tıklama geldiğinde ana thread başka işle meşguldü.
- **Processing:** Event handler’ların süresi.
- **Presentation delay:** Sonraki karenin style, layout ve paint süresi.

Ardından Performance panelinde CPU throttling ile (4 kat) tıkla. Tek bir uzun task, içinde büyük Layout blokları ve “Forced reflow” uyarıları görmeyi beklersin.

### 2. Maliyetleri listele

1. 20.000 ürün her tıklamada regex ile taranıyor.
2. Binlerce kart parse ediliyor, stil ve layout alıyor.
3. Kart başına oku ve yaz: layout thrashing.
4. Analytics ve dev JSON’un `localStorage` yazımı senkron.

### 3. Düzelt

```js
const yieldToMain = () =>
  globalThis.scheduler?.yield ? scheduler.yield() : new Promise((r) => setTimeout(r, 0))

let run = 0

chips.addEventListener('click', async (e) => {
  const chip = e.target.closest('[data-cat]')
  if (!chip) return
  const current = ++run
  const category = chip.dataset.cat
  for (const c of chips.querySelectorAll('.chip')) c.setAttribute('aria-pressed', String(c === chip))

  await yieldToMain() // tarayıcı basılı chip'i çizebilir
  if (current !== run) return // bu arada başka filtre seçildi

  const visible = productsByCategory.get(category) ?? [] // önceden kurulmuş index
  renderPage(grid, visible.slice(0, 48)) // ilk sayfa, kalanı sanallaştır

  const idle = globalThis.requestIdleCallback ?? ((cb) => setTimeout(cb, 200))
  idle(() => {
    analytics.track('filter', { category, count: visible.length })
    localStorage.setItem('lastFilter', category) // sonucu değil anahtarı sakla
  })
})
```

- Ölçüp `minHeight` yazan döngüyü sil, yüksekliği CSS ile ver.
- Filtre hâlâ ağırsa Web Worker’a taşı.
- React’te listeyi `startTransition` ya da `useDeferredValue` ile acil olmayan güncellemeye çevir.

`scheduler.yield()` devamı kuyruğun önüne koyar, `setTimeout` sona atar. Her tarayıcıda yok, bu yüzden yedek şart.

### 4. Doğrula

Throttling açık kayıtta ilk çizimden önce 50 ms’yi aşan task kalmamalı. Sonra günlerce sahadaki p75 değerini izle. ==Düzeltmeyi laboratuvar değil saha verisi onaylar.==

## Aklında kalsın

- INP = input delay + processing + presentation delay.
- Önce tepki, sonra yield, sonra az iş.
- Çizilen kart sayısını azaltmak çoğu mikro optimizasyondan etkilidir.
- Yan işleri (analytics, storage) boş zamana bırak.

## Tuzaklar

- Tıklamayı debounce etmek. Tepkiyi geciktirir, INP’yi kötüleştirir.
- Hepsini tek `setTimeout` içine atmak. Uzun task yine durur, sonraki tıklamayı bekletir.
- Güçlü bir bilgisayarda throttling olmadan ölçüp “sorun yok” demek.

## Devamı sorulabilir

- SSR sayfasında hydration INP’yi nasıl etkiler?
- Veriyi Worker’a kopyalamanın maliyeti ne zaman kazancı geçer?
