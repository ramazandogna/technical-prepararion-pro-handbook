---
id: fe-accessible-combobox
baslik: Klavye ve ekran okuyucuyla çalışan bir şehir autocomplete’i yaz
soru_en: Build a city autocomplete that works with a keyboard and a screen reader. Write the markup and key handling, and explain your focus strategy.
konu: frontend
zorluk: zor
onem: iyi
tur: kod
dakika: 25
etiketler: ["accessibility","combobox","aria","keyboard","focus-management"]
kaynaklar: ["ios:fe-accessible-combobox"]
ilgili: ["fe-semantic-html-a11y","fe-accessible-dialog-review","react-custom-hook-search","fe-event-propagation-delegation"]
sahip: w3
---
## Soru

Yazdıkça öneri süzen bir şehir kutusu yap. Oklar öneriler arasında gezer, Enter seçer, Escape kapatır. Ekran okuyucuyla da çalışmalı. Düz DOM yeterli. Odak stratejini açıkla.

## İpuçları

1. Kullanıcı oklarla gezerken yazmaya devam edebilmeli. Gerçek odak nerede kalmalı?
2. Odak input’taysa ekran okuyucu hangi önerinin seçili olduğunu nasıl bilir? Bir id’yi işaret eden ARIA attribute’u ara.
3. Input, liste ve öneri için hangi roller, hangi durumlar gerekir?
4. Öneriye tıklayınca input odağı kaybeder ve liste kapanır. Hangi olayda bunu önlersin?

## Kısa cevap

WAI-ARIA combobox kalıbını kullanırım. ==Odak hep input’ta kalır, `aria-activedescendant` vurgulanan önerinin id’sini gösterir.== Oklar indeksi değiştirir, sonuç sayısını kibar bir live region duyurur, IME ile yazarken tuşlara karışmam.

## Cevap

### Markup

```html
<label for="city">Şehir</label>
<input id="city" type="text" role="combobox" autocomplete="off"
       aria-autocomplete="list" aria-expanded="false" aria-controls="city-list">
<ul id="city-list" role="listbox" aria-label="Şehir önerileri" hidden></ul>
<div id="city-status" class="visually-hidden" role="status"></div>
```

### Davranış

```js
const CITIES = ['Ankara', 'Antalya', 'Isparta', 'İstanbul', 'İzmir', 'Osaka', 'Tokyo']
const input = document.querySelector('#city')
const list = document.querySelector('#city-list')
const status = document.querySelector('#city-status')
let items = []
let active = -1

const lower = (s) => s.toLocaleLowerCase('tr')

function render() {
  list.replaceChildren(...items.map((name, i) => {
    const li = document.createElement('li')
    li.id = `city-opt-${i}`
    li.textContent = name
    li.setAttribute('role', 'option')
    li.setAttribute('aria-selected', String(i === active))
    return li
  }))
  const open = items.length > 0
  list.hidden = !open
  input.setAttribute('aria-expanded', String(open))
  if (active >= 0) {
    input.setAttribute('aria-activedescendant', `city-opt-${active}`)
    list.children[active].scrollIntoView({ block: 'nearest' })
  } else {
    input.removeAttribute('aria-activedescendant')
  }
}

function close() { items = []; active = -1; render() }
function choose(i) { input.value = items[i]; close(); status.textContent = '' }
function move(step) {
  if (active === -1) active = step > 0 ? 0 : items.length - 1
  else active = (active + step + items.length) % items.length
  render()
}

input.addEventListener('input', () => {
  const q = lower(input.value.trim())
  items = q ? CITIES.filter((c) => lower(c).includes(q)).slice(0, 8) : []
  active = -1
  render()
  status.textContent = q ? (items.length ? `${items.length} öneri` : 'Sonuç yok') : ''
})

input.addEventListener('keydown', (e) => {
  if (e.isComposing || items.length === 0) return // IME yazımına karışma
  if (e.key === 'ArrowDown') { e.preventDefault(); move(1) }
  else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1) }
  else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); choose(active) }
  else if (e.key === 'Escape') { e.preventDefault(); close() }
})

// Liste baştan çizilse de çalışsın diye dinleyici listede
list.addEventListener('mousedown', (e) => e.preventDefault()) // odak input'ta kalsın
list.addEventListener('click', (e) => {
  const li = e.target.closest('[role="option"]')
  if (li) choose([...list.children].indexOf(li))
})
input.addEventListener('blur', close)
```

### İki odak stratejisi

| | `aria-activedescendant` | Roving `tabindex` |
|---|---|---|
| Gerçek odak | Input’ta | Öğeden öğeye taşınır |
| Uygun | Combobox | Menü, sekme, araç çubuğu |
| Sebep | Yazma ve imleç bozulmaz | Yazı yazılmayan yerde daha basit |

Öneriler Tab sırasında **yoktur**. Tab, bileşenden çıkar.

### İyi ile çok iyi arasındaki fark

- **IME:** Japonca yazarken Enter, kelimeyi onaylar. ==`isComposing` kontrolü olmazsa aynı Enter yanlışlıkla bir öneriyi seçer.==
- **Türkçe harf:** `toLowerCase()` `I` harfini `i` yapar, “ısp” yazınca “Isparta” bulunmaz. `toLocaleLowerCase('tr')` kullan.
- **Sunucudan öneri:** Debounce et, eski isteği iptal et, “Yükleniyor” durumunu duyur.
- **Görünüm:** Vurguyu yalnızca renkle verme.
- **Denetim:** axe rol hatalarını bulur, akışı bulmaz. VoiceOver ve NVDA ile dene.

Gerçek projede önce `<select>` ya da `<datalist>` yetiyor mu diye bak. Yetmiyorsa denenmiş bir kütüphane (React Aria, Reka UI gibi) elle yazmaktan güvenlidir.

## Aklında kalsın

- Odak input’ta, işaretçi `aria-activedescendant`’ta.
- `combobox` > `listbox` > `option`.
- Aşağı, yukarı, Enter, Escape.
- `mousedown` + `preventDefault` odağı korur.
- IME sırasında tuş yakalama.

## Tuzaklar

- Odağı listeye taşımak. Yazmaya devam edilemez.
- Her tuşta `assertive` duyuru yapmak.
- Her öneriyi Tab ile gezilir yapmak.

## Devamı sorulabilir

- Çoklu seçim eklersen roller nasıl değişir?
- Bu bileşeni Testing Library ile nasıl test edersin?
