---
id: fe-accessible-dialog-review
baslik: Bu silme penceresi klavye ve ekran okuyucuyla neden kullanılamıyor?
soru_en: Review this "delete project" modal for accessibility. List the problems, then describe the fixed version.
konu: frontend
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 8
etiketler: ["accessibility","dialog","focus-management","code-review"]
kaynaklar: ["ios:fe-accessible-dialog-review"]
ilgili: ["fe-semantic-html-a11y","fe-accessible-combobox","fe-event-propagation-delegation"]
sahip: w3
---
## Soru

Aşağıdaki silme penceresini erişilebilirlik açısından incele. Sorunları say, sonra düzeltilmiş hâlini yaz. İçinde fareyle bile görülen bir hata da var.

```html
<div class="overlay" onclick="closeModal()">
  <div class="modal">
    <div class="title">Proje silinsin mi?</div>
    <img src="warning.svg">
    <input placeholder="Proje adını yaz">
    <div class="btn danger" onclick="confirmDelete()">Sil</div>
    <span class="x" onclick="closeModal()">×</span>
  </div>
</div>
```

## İpuçları

1. Fareyi bırak. Tab ile “Sil” ve “×” öğelerine ulaşabiliyor musun?
2. Pencere açılınca ekran okuyucu ne söyler? Input’un, görselin ve “×”in adı ne?
3. Odak açılışta nerede, kapanışta nereye gidiyor? Escape çalışıyor mu?
4. Input’a tıkla. Click olayı hangi elemente kadar yükselir?

## Kısa cevap

Pencerenin dialog anlamı, butonların klavye desteği, input’un etiketi ve odak yönetimi yok. Ayrıca içerideki her tıklama overlay’e yükselip pencereyi kapatıyor. ==Yerli `<dialog>` ile `showModal()` arka planı etkisizleştirir, Escape’i ve ilk odağı kendisi halleder.==

## Cevap

### Dört mercekle bak

| Mercek | Sorun |
|---|---|
| **Anlam** | Dialog rolü ve adı yok. Başlık bir `div` |
| **Klavye** | `div` ve `span` odak almaz, Enter ve Space ile çalışmaz. Escape yok |
| **Ad** | Input’ta `label` yok, görselde `alt` yok, “×” anlamsız okunur |
| **Odak** | Pencereye taşınmıyor, Tab arkadaki sayfaya kaçıyor, kapanınca geri dönmüyor |

Fareyle görülen hata: ==`.modal` içindeki tıklama overlay’e yükselir, input’a tıklayınca pencere kapanır.==

### Düzeltilmiş hâli

```html
<button type="button" id="open-delete">Projeyi sil</button>

<dialog id="delete-dialog" closedby="any" aria-labelledby="del-title" aria-describedby="del-desc">
  <h2 id="del-title">Proje silinsin mi?</h2>
  <p id="del-desc"><img src="warning.svg" alt=""> Bu işlem geri alınamaz.</p>

  <form id="del-form">
    <label for="confirm-name">Onaylamak için proje adını yaz</label>
    <input id="confirm-name" name="name" autocomplete="off" required>
    <p id="del-error" role="alert"></p>
    <button type="button" data-close>Vazgeç</button>
    <button type="submit" class="danger">Projeyi kalıcı olarak sil</button>
  </form>
</dialog>
```

```js
const dialog = document.querySelector('#delete-dialog')
const error = document.querySelector('#del-error')

document.querySelector('#open-delete').addEventListener('click', () => dialog.showModal())
dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close())

document.querySelector('#del-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const name = new FormData(e.target).get('name')
  if (name !== project.name) {
    error.textContent = 'Yazdığın ad proje adıyla aynı değil.'
    return
  }
  await deleteProject(project.id)
  dialog.close()
})
```

### Ne kendiliğinden geldi?

- `showModal()` pencereyi en üst katmana koyar, sayfanın kalanını `inert` yapar, odağı içeri taşır ve Escape’i dinler.
- Kapanınca tarayıcı odağı önceki elemente geri verir. Açan buton silindiyse odağı anlamlı bir yere sen taşırsın, örneğin liste başlığına.
- `closedby="any"` dışarı tıklayınca kapatır. 2026’da bütün büyük tarayıcılara geldi. Eski sürümler için `e.target === dialog` kontrolü yaz.

### Ayrıntılar

- Süs görselinde `alt=""` boş durur, ekran okuyucu atlar.
- “Tamam” yerine işi söyleyen buton yaz.
- Tehlikeyi yalnızca kırmızıyla anlatma, metin de söylesin.
- “Sil” butonunu kilitlemek yerine basınca nedenini yazmak daha anlaşılırdır. Kilitli butonun sebebi çoğu zaman duyulmaz.

`<dialog>` kullanamıyorsan `role="dialog"`, `aria-modal`, arka plana `inert`, Escape ve odak dönüşünü elle yazman gerekir.

## Aklında kalsın

- Anlam, klavye, ad, odak: dört geçişte incele.
- Placeholder etiket değildir.
- `showModal()` işin çoğunu yapar, `show()` yapmaz.
- Önce yerli element, sonra ARIA.

## Tuzaklar

- `div`’e `role="button"` ekleyip klavye desteğini unutmak.
- Arka plana yalnızca `aria-hidden` koymak. Tab oraya hâlâ gider.

## Devamı sorulabilir

- Bu pencereyi otomatik testle nasıl denetlersin, testin göremediği ne kalır?
- Pencere içinde ikinci bir pencere açılırsa?
