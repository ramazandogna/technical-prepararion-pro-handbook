---
id: fe-event-propagation-delegation
baslik: Butona tıklanınca bu dört listener hangi sırayla çalışır?
soru_en: The button is clicked. What is logged, in which order? Then explain event delegation and when you would use it.
konu: tarayici
zorluk: kolay
onem: sart
tur: cikti
dakika: 4
etiketler: ["events","dom","delegation"]
kaynaklar: ["ios:fe-event-propagation-delegation","sbe:fe-browser-dom-events"]
ilgili: ["js-mc-event-emitter","fe-semantic-html-a11y"]
sahip: w3
---
## Soru

Butona bir kez tıklanıyor. Konsola ne, hangi sırayla yazılır? Ardından event delegation’ı ve nerede kullanacağını anlat.

```html
<div id="outer"><button id="btn">Tıkla</button></div>
<script>
  const outer = document.getElementById('outer')
  const btn = document.getElementById('btn')
  outer.addEventListener('click', () => console.log('outer bubble'))
  outer.addEventListener('click', () => console.log('outer capture'), { capture: true })
  btn.addEventListener('click', () => console.log('btn'))
  document.addEventListener('click', () => console.log('document'))
</script>
```

## İpuçları

1. Event üç fazdan geçer. Her biri ağaçta hangi yöne gider?
2. `outer` üzerindeki capture listener’ı sonra kaydedildi. Kayıt sırası fazlar arasında etkili mi?
3. Listener’ları üçe ayır: inerken, hedefte, çıkarken.
4. Delegation için tek listener’ı listeye koy, tıklanan öğeyi `event.target.closest()` ile bul.

## Kısa cevap

Sıra: `outer capture`, `btn`, `outer bubble`, `document`. ==Event önce yukarıdan hedefe iner, sonra hedeften yukarı çıkar.== Delegation bu çıkıştan yararlanır: ortak parent’taki tek listener bütün çocukları dinler.

## Cevap

### Sıra neden böyle?

```text
window -> document -> outer -> btn      capture (inerken)
                               btn      target
window <- document <- outer <- btn      bubble (çıkarken)
```

`{ capture: true }` verilen listener inerken, varsayılan listener çıkarken çalışır. Kayıt sırası yalnızca aynı element ve aynı faz içinde önemlidir.

### Event delegation

```js
const list = document.querySelector('#todos')

list.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-id]')
  if (!btn || !list.contains(btn)) return
  removeTodo(btn.dataset.id)
})
```

Butonun içindeki ikona tıklanırsa `target` ikon olur. `closest()` bu yüzden gerekir: en yakın eşleşen atayı bulur.

Kazançları: 1000 satır için tek listener, sonradan eklenen satırda da çalışır, satır silinince temizlik gerekmez. React de event’leri kök container’a bağlar (React 17’den beri `document` yerine kök).

### Karışan kavramlar

- `target` event’i başlatan elementtir, `currentTarget` listener’ı çalışan elementtir.
- `stopPropagation()` yolculuğu durdurur. `stopImmediatePropagation()` aynı elementteki kalan listener’ları da atlar.
- `preventDefault()` form gönderme ya da link açma gibi varsayılan davranışı iptal eder. ==Yayılmayla ilgisi yoktur.==
- `focus`, `blur` ve `mouseenter` bubble etmez. Delegation için `focusin` ve `focusout` kullan.
- `{ passive: true }` tarayıcıya "`preventDefault` çağırmayacağım" der. Touch ve wheel listener’larında tarayıcı kaydırmayı bekletmez.

## Aklında kalsın

- Capture iner, target çalışır, bubble çıkar.
- Kayıt sırası fazı değiştirmez.
- Delegation = ortak parent + `closest()`.
- `stopPropagation` ile `preventDefault` ayrı işler yapar.

## Tuzaklar

- Bileşen içinde gelişigüzel `stopPropagation` çağırmak. Yukarıdaki delegation, analytics ve “dışarı tıklayınca kapan” kodu sessizce bozulur.
- `e.target.dataset.id` okumak. Butonun içindeki ikona tıklanınca `undefined` gelir.

## Devamı sorulabilir

- Shadow DOM içinden çıkan bir event’te `target` ne görünür?
- Bir dropdown’ı dışarı tıklayınca nasıl kapatırsın?
