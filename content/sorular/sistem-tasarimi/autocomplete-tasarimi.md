---
id: autocomplete-tasarimi
baslik: Arama kutusuna autocomplete tasarla: istemciden sunucuya
soru_en: Design an autocomplete for a search box, from the input component to the backend.
konu: sistem-tasarimi
zorluk: orta
onem: iyi
tur: tasarim
dakika: 25
etiketler: ["frontend","autocomplete","debounce","abortcontroller","accessibility","search"]
kaynaklar: []
ilgili: ["fe-cs-system-design-fe","fe-accessible-combobox","cs-trie-autocomplete","arama-sistemi-tasarimi"]
sahip: w6
---
## Soru

Kullanıcı yazdıkça öneri gösteren bir arama kutusu tasarla. Gereksiz istekleri, geç gelen eski cevapları, klavye kullanımını ve sunucu tarafını anlat.

## İpuçları

1. “istanbul” yazan kullanıcı için sekiz istek gerekir mi?
2. “ist” cevabı “istanbul” cevabından **sonra** gelirse ekranda ne görünür?
3. Kullanıcı aynı harfi silip yeniden yazarsa sunucuya gitmek şart mı?
4. Sunucuda önek araması için hangi veri yapısı ya da index uygun?

## Kısa cevap

Girdiyi 150-300 ms debounce eder, yeni istekte öncekini iptal eder, sonuçları sorguya göre cache’lerim. Arayüz ARIA combobox desenine uyar. ==Ekrandaki sonuç her zaman kutudaki son metne ait olmalıdır.==

## Cevap

### Gereksinim ve hesap

En az 2 karakterde, en çok 10 öneri, algılanan gecikme 200 ms altında. 1 milyon günlük kullanıcı, günde 5 arama, arama başına 4 istek:

```text
1M x 5 x 4 = 20M istek/gün ≈ 230/sn, tepe ≈ 1.000/sn
```

Debounce istek sayısını doğrudan düşürür, yani hem arayüz hem maliyet kararıdır.

### İstemci

```tsx
function useSuggestions(text: string) {
  const [query, setQuery] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim().toLocaleLowerCase('tr')), 200)
    return () => clearTimeout(t)
  }, [text])

  return useQuery({
    queryKey: ['suggest', query],
    queryFn: async ({ signal }) => {
      const res = await fetch(`/api/suggest?q=${encodeURIComponent(query)}`, { signal })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return (await res.json()) as string[]
    },
    enabled: query.length >= 2,
    staleTime: 60_000,
    placeholderData: keepPreviousData, // yazarken liste yanıp sönmez
  })
}
```

Bu kod üç sorunu çözer:

- **Yarış**: her sorgunun kendi key’i var. Geç gelen “ist” cevabı “istanbul” ekranına yazılamaz.
- **İptal**: key değişince kullanılmayan isteğin `signal`’i iptal edilir.
- **Tekrar**: geri silinen sorgu cache’ten gelir.

`keepPreviousData` kullanırken eski listeyi soluk göster, kullanıcı yeni sonucun geldiğini sanmasın.

### Erişilebilirlik

- `role="combobox"`, `aria-expanded`, `aria-controls` ve `aria-activedescendant`. Odak input’ta kalır.
- Ok tuşları gezer, Enter seçer, Escape kapatır.
- Sonuç sayısını `aria-live="polite"` ile duyur.
- Japonca gibi IME kullanılan dillerde `isComposing` sürerken Enter’ı seçim sayma.

### Sunucu

```text
client -> CDN (popüler önekler, 60 sn) -> suggest API -> Redis -> arama index'i
                                                                     ^
                     arama log'ları -> saatlik toplama -> popülerlik puanı
```

| Veri boyutu | Seçim |
|---|---|
| Birkaç bin öğe | Hepsini client’a gönder, orada ara |
| Milyonlarca satır | PostgreSQL’de önek index’i ya da `pg_trgm` |
| Çok dil, yazım hatası, puanlama | Elasticsearch ya da OpenSearch |

PostgreSQL’de `LIKE 'ist%'` için index’i `text_pattern_ops` ile oluştur:

```sql
CREATE INDEX cities_name_prefix ON cities (lower(name) text_pattern_ops);
SELECT name FROM cities WHERE lower(name) LIKE 'ist%' ORDER BY population DESC LIMIT 10;
```

Trie, öneki harf harf izleyen ağaçtır. Her düğümde en iyi 10 sonucu hazır tutarsan okuma çok hızlı olur, güncelleme pahalılaşır.

### Hata ve güvenlik

- Öneri gelmezse kutu çalışmaya devam eder, Enter ile normal arama yapılır.
- Kullanıcı ve IP bazında hız sınırı koy, bu uç veri kazımaya açıktır.
- Eşleşen kısmı vurgularken HTML birleştirme, parçaları ayrı düğüm olarak render et.
- Arama metni kişisel veri olabilir, log’da saklama süresini sınırla.

## Aklında kalsın

- Debounce, iptal, cache üçlüsü.
- Cevap hangi sorguya aitse ona bağlansın.
- Combobox klavyeyle tam çalışsın.
- Küçük veri client’ta, büyük veri index’te.

## Tuzaklar

- Yalnız debounce koyup yarış durumunu çözdüğünü sanmak.
- Türkçe’de `toLowerCase()` ile `I` harfini yanlış çevirmek. Sunucu ve client aynı normalizasyonu kullanmalı.

## Devamı sorulabilir

- Kişiye özel önerileri CDN cache’ini bozmadan nasıl eklersin?
- Yazım hatasını nasıl tolere edersin?
