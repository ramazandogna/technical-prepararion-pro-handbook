---
id: fe-embeddable-widget-design
baslik: Binlerce sitenin tek script ile gömdüğü bir widget’ı nasıl tasarlarsın?
soru_en: Design a widget, such as a consent banner, that thousands of customer websites embed with one script tag. Cover loading, isolation, configuration, compatibility, performance and accessibility.
konu: frontend
zorluk: zor
onem: iyi
tur: tasarim
dakika: 30
etiketler: ["third-party-scripts","shadow-dom","frontend-system-design","performance"]
kaynaklar: ["ios:fe-embeddable-widget-design"]
ilgili: ["fe-accessible-dialog-review","sec-xss-csp","react-ssr-hydration-mismatch","fe-core-web-vitals"]
sahip: w3
---
## Soru

Çerez onayı ya da erişilebilirlik araç çubuğu gibi bir widget tasarla. Binlerce müşteri sitesi tek bir `<script>` ile gömecek. Yükleme, yalıtım, ayar, SSR ve SPA uyumu, performans ve erişilebilirliği ele al.

## İpuçları

1. Ev sahibi sayfada neyi kontrol edemiyorsun? CSS, global değişkenler, CSP, DOM, hydration. Her biri bir tasarım kısıtı.
2. Müşterinin gömdüğü en küçük parça ne olmalı? Ağır arayüz ne zaman inmeli?
3. Ev sahibinin CSS’i sana, seninki ona bulaşmasın. Hangi tarayıcı özelliği bunu sağlar?
4. Hatalı sürüm binlerce siteye aynı anda giderse ne yaparsın?

## Kısa cevap

Küçük bir async loader site kimliğini okur, CDN’den ayarı alır, ana paketi gerekince indirir. ==Arayüz, `<body>`’ye eklediğim kendi kabımda ve Shadow DOM içinde çalışır; ev sahibinin DOM’una dokunmam.== Kademeli yayın ve uzaktan kapatma anahtarı en baştan tasarıma girer.

## Cevap

### 1. Önce sor

- Yalnızca arayüz mü, yoksa başka script’leri de engelleyecek mi? Onay aracında ikincisi gerekir ve yükleme sırasını değiştirir.
- Trafik, müşteri başına ayar, tarayıcı desteği, WCAG düzeyi?

### 2. Mimari

```text
Müşteri sayfası
  <script async src="https://cdn.example.com/v1/loader.js" data-site-id="abc">
        |
   loader (birkaç KB) --> config/abc.json   kısa TTL + stale-while-revalidate
        |                                   { enabled, version, theme }
        +--> widget.4f2a.js                 hash'li ad, uzun cache
                 |
           <div id="acme-widget"> #shadow-root
```

Loader kısa, ana paket uzun cache’lenir. Yeni sürüm yayınlamak ayardaki adı değiştirmektir.

### 3. Loader

```js
(() => {
  if (window.__acmeWidget) return            // iki kez gömülmüş
  window.__acmeWidget = true

  const siteId = document.currentScript?.dataset.siteId
  if (!siteId) return

  const start = async () => {
    try {
      const res = await fetch(`https://cdn.example.com/config/${encodeURIComponent(siteId)}.json`)
      if (!res.ok) return
      const config = await res.json()
      if (!config.enabled) return            // uzaktan kapatma anahtarı

      const { mount } = await import(`https://cdn.example.com/widget.${config.version}.js`)
      const host = document.createElement('div')
      host.id = 'acme-widget'
      document.body.append(host)
      mount(host.attachShadow({ mode: 'open' }), config)
    } catch {
      // widget açılmazsa müşterinin sayfası bundan etkilenmesin
    }
  }

  if (document.body) start()
  else document.addEventListener('DOMContentLoaded', start, { once: true })
})()
```

### 4. Yalıtım

- **Shadow DOM:** Ev sahibinin seçicileri içeri giremez. Kalıtılan özellikler ve custom property’ler girer, köke `all: initial` yazıp temayı custom property ile ver.
- **iframe:** Daha güçlü yalıtım. Ödeme alanı gibi durumda seç, boyutlandırma ve odak zorlaşır.
- Bağımlılıkları pakete koy. `window.jQuery` ya da `window.React`’e güvenme.

### 5. SSR ve SPA uyumu

- ==Ev sahibinin hydrate edeceği DOM’u değiştirirsen onun uygulaması bozulur.== Yalnızca kendi kabını ekle.
- SPA gezinmesinde sayfa yenilenmez. `popstate`’i ve destekleyen tarayıcıda Navigation API’yi dinle.
- Framework `<body>` içeriğini değiştirirse kabın kaybolabilir, yoksa yeniden ekle.

### 6. Açık API

```js
window.acmeWidget = window.acmeWidget || []
acmeWidget.push(['on', 'consent', (choice) => { /* ... */ }])
```

Script gelmeden yapılan çağrılar dizide bekler, loader açılınca çalıştırır. Bu API’yi bozarsan binlerce site bozulur, geriye uyumlu tut.

### 7. Performans, güvenlik, erişilebilirlik

- Script `async`, render’ı engellemez. Arayüz üstte açılır, CLS üretmez. Boyut bütçesini CI denetler.
- CSP isteyen müşteri için gereken `script-src` ve `connect-src` adreslerini belgele. `eval` kullanma.
- CDN’in ele geçirilmesi bütün müşterileri etkiler. Yayın yetkisini daralt.
- Dialog kalıbı: odak, Escape, adlandırılmış butonlar. Müşterinin seçtiği renklerin kontrastını denetle.

### 8. İşletme

Önce %1, sonra %10, sonra hepsi. Hataları site kimliği ve sürümle etiketle. Sorunda ayardaki `enabled` ya da `version` değişir, müşterinin bir şey yapması gerekmez.

## Aklında kalsın

- Loader, config, ana paket.
- Shadow DOM + kendi kabın.
- Ev sahibinin DOM’una dokunma.
- Kapatma anahtarı ve kademeli yayın.
- Ödünleşim: loader’ı ne kadar küçültürsen o kadar çok gidiş dönüş eklersin.

## Tuzaklar

- Global CSS enjekte etmek.
- Senkron script ile müşterinin sayfasını bekletmek.
- Widget hatasının ev sahibinin konsolunu ve akışını bozması.

## Devamı sorulabilir

- Onay verilene kadar analitik script’lerini nasıl engellersin?
- API’de geriye uyumsuz bir değişikliği nasıl yayınlarsın?
