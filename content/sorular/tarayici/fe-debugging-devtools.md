---
id: fe-debugging-devtools
baslik: “Ödeme butonu bazen çalışmıyor”: tekrar üretemediğin hatayı nasıl bulursun?
soru_en: A customer reports that the checkout button sometimes does nothing. You cannot reproduce it locally. Walk me through how you debug it.
konu: tarayici
zorluk: orta
onem: ek
tur: hata-bul
dakika: 5
etiketler: ["debugging","devtools","observability","hydration"]
kaynaklar: ["ios:fe-debugging-devtools"]
ilgili: ["next-hydration-mismatch","test-flaky-playwright","fe-inp-debugging"]
sahip: w3
---
## Soru

Müşteri diyor ki: “Ödeme butonu bazen hiçbir şey yapmıyor.” Lokalde tekrar üretemiyorsun. Adım adım nasıl ilerlersin?

## İpuçları

1. “Bazen” çoğu zaman neyi işaret eder: zamanlama mı, ortam mı, veri mi?
2. Koda dokunmadan önce hangi production kanıtları elinde olmalı?
3. CPU ve ağı yavaşlatınca hydration bitmeden tıklamak mümkün olur mu?
4. Butonun üstünde görünmez bir element olabilir mi? Bunu konsoldan nasıl anlarsın?

## Kısa cevap

Kanıt topla, koşulları değiştirerek tekrar üret, sebebi ayır, kökünü düzelt, testle kilitle. ==Tekrar üretmeden kod değiştirmem; yavaş CPU, yavaş ağ ve temiz profil “bazen”i çoğu zaman “her zaman”a çevirir.== Olağan şüpheliler hydration’dan önce tıklama ve butonu örten bir katmandır.

## Cevap

### 1. Kanıt topla

- Tarayıcı, sürüm, cihaz, eklenti, URL, saat, ekran kaydı.
- Hata izleme (örneğin Sentry): o sayfada, o saatte, hangi sürümde ne olmuş?
- Şikâyetler bir deploy ile mi başladı?

Hiç hata kaydı yoksa bu da bilgidir: handler büyük ihtimalle hiç çalışmamıştır.

### 2. Tekrar üret

| Değiştir | Ortaya çıkardığı |
|---|---|
| CPU 6 kat yavaş, Slow 4G | Hydration’dan önce tıklama, yarış durumu |
| Gizli pencere, boş cache | Eski Service Worker, eski chunk |
| Reklam engelleyici açık | Engellenen script’e bağımlı kod |
| Dar ekran, %200 zoom | Butonu örten banner |
| Hızlı çift tıklama | Yarım kalan istek, kilitlenen state |

### 3. Ayır

```js
// Butonun ortasında gerçekten hangi element var?
const btn = document.querySelector('#checkout')
const r = btn.getBoundingClientRect()
document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
// buton ya da içindeki bir element değilse tıklamayı başka şey alıyor
```

- **Elements, Event Listeners:** Handler bağlı mı?
- **Sources:** `click` event breakpoint’i koy, bas. Duruyorsa tıklama geliyor demektir.
- **Network:** “Preserve log” açık. İstek gitti mi, askıda mı, hata mı döndü?
- **Console:** “Pause on caught exceptions”. Yutulan hatayı gösterir.
- **Performance:** Tıklama anında long task var mı?

==Her adım olasılıkları ikiye bölmeli: tıklama geldi mi, handler çalıştı mı, istek gitti mi, cevap işlendi mi?==

### 4. Kökünü düzelt

- **Hydration öncesi tıklama:** Ödeme butonunu gerçek bir `<form action>` içine koy, JavaScript hazır değilken de çalışsın.
- **Örten katman:** Katmanı kaldır ya da boyutunu içeriğine indir.
- **Yutulan hata:** `catch {}` yerine kullanıcıya mesaj ve hata kaydı.

### 5. Tekrarını önle

Yavaşlatılmış ağla çalışan bir Playwright testi ekle. “Ödeme tıklandı ama istek gitmedi” için bir metrik ve alarm koy.

## Aklında kalsın

- Kanıt, tekrar üretme, ayırma, düzeltme, önleme.
- “Bazen” = zamanlama ya da ortam.
- `elementFromPoint` örten katmanı gösterir.
- Hata kaydının olmaması da ipucudur.

## Tuzaklar

- Tekrar üretmeden “şurayı değiştirdim, düzelmiştir” demek.
- “Bende çalışıyor” deyip kapatmak.

## Devamı sorulabilir

- Hata yalnızca müşterinin kendi sitesinde oluyorsa ne istersin?
- Kullanıcı verisini açığa çıkarmadan nasıl log toplarsın?
