---
id: ip-clarifying-requirements
baslik: Otomatik tamamlayan bir arama kutusu yap: kod yazmadan önce ne sorarsın?
soru_en: Build an autocomplete search box that calls /api/search?q=. You have 40 minutes. What do you ask before you write any code?
konu: mulakat-sureci
zorluk: orta
onem: sart
tur: kavram
dakika: 5
etiketler: ["gereksinim","frontend","erisilebilirlik","debounce","race-condition"]
kaynaklar: ["ios:ip-clarifying-requirements"]
ilgili: ["ip-first-five-minutes","ai-assisted-coding-round","beh-ownership-ambiguity"]
sahip: w7
---
## Soru

*“`/api/search?q=` adresini çağıran, otomatik tamamlayan bir **arama kutusu** yap. 40 dakikan var.”*

Tek satır kod yazmadan önce ne sorarsın?

## İpuçları

1. Soruları üç gruba ayır: işlev, sınır durumları, işlev dışı beklentiler.
2. Kullanıcı hızlı yazınca ağda ne olur? Cevaplar hangi sırayla döner?
3. Yalnız klavye kullanan biri listeden nasıl seçer?
4. Açık kalan her şey için varsayımını söyle ve başla.

## Kısa cevap

İşlev, sınır durumları ve işlev dışı beklentiler için birkaç hedefli soru sorar, kalanına varsayımımı söyler ve üç dakika içinde başlarım. ==Debounce, eskiyen cevap ve klavye erişimini sorulmadan gündeme getiririm.==

## Cevap

### İşlev

- API ne döndürüyor, en çok kaç sonuç? Eşleşen kısım vurgulanacak mı?
- Seçince ne olacak: sayfaya git, kutuyu doldur, olay yayınla?
- En az kaç karakterden sonra aranacak?

### Sınır durumları

- **Hızlı yazma:** son tuştan yaklaşık 250 ms sonra istek atayım mı? (debounce)
- **Sırasız cevap:** `re` isteği, `react` isteğinden sonra dönerse eski sonuç yenisinin üzerine yazılır. Eski isteği iptal ederim.
- Boş sonuç, hata ve yükleniyor durumunda ne görünecek?
- Aynı arama için sonucu saklayayım mı?

### İşlev dışı

- **Erişilebilirlik:** ok tuşları, Enter, Escape ve ARIA combobox kalıbı: `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, seçenekler için `listbox`.
- React mi Vue mu, hazır kütüphane serbest mi, test bekleniyor mu?

### Özetle ve başla

```text
"I'll build the input with a 250 ms debounce, abort stale requests,
 show loading, empty and error states, and support keyboard navigation.
 Caching is a stretch goal. Does that match what you want?"
```

Bu özet mülakatçıya seni yönlendirme şansı verir.

### Sorduğun şeyin koddaki karşılığı

```tsx
useEffect(() => {
  if (query.trim().length < 2) { setItems([]); return }
  const ac = new AbortController()
  const timer = setTimeout(async () => {
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: ac.signal })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setItems(await res.json())
    } catch {
      if (!ac.signal.aborted) setError('Arama yapılamadı')
    }
  }, 250)
  return () => { clearTimeout(timer); ac.abort() } // her yeni harfte eskisini iptal et
}, [query])
```

==Tek temizlik fonksiyonu hem debounce’u hem eskiyen cevabı çözer.==

## Aklında kalsın

- Üç grup: işlev, sınır durumu, işlev dışı.
- Debounce ve sırasız cevabı sen gündeme getir.
- Erişilebilirlik ek istek değil, gereksinimdir.
- Varsayımları ve kapsamı sesli söyle.

## Tuzaklar

- Varsayım söylemek yerine onlarca soru sormak.
- Yalnızca debounce yapıp eskiyen cevabı unutmak.

## Devamı sorulabilir

- Eskiyen istekleri nasıl iptal edersin?
- Bu bileşeni nasıl test ederdin?

## Kaynaklar

- [WAI-ARIA APG: Combobox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
