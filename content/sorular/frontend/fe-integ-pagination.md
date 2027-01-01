---
id: fe-integ-pagination
baslik: Offset mi cursor mı? Infinite scroll’u nasıl yazarsın?
soru_en: What is the difference between offset and cursor pagination, and how do you implement infinite scroll well?
konu: frontend
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["pagination","infinite-scroll","tanstack-query","cursor"]
kaynaklar: ["sbe:fe-integ-pagination"]
ilgili: ["be-int-cursor-pagination","fe-integ-data-fetching","fe-arch-performance","fe-integ-rest-contract"]
sahip: w3
---
## Soru

Kullanıcı akışı kaydırırken yeni gönderi ekleniyor ve aynı gönderiyi iki kez görüyor. Sebebi ne? Offset ve cursor farkını anlat, infinite scroll’u erişilebilir biçimde yaz.

## İpuçları

1. 20 kayıt gördün, başa bir kayıt eklendi. `offset=20` şimdi hangi kayıttan başlar?
2. “Kaçıncı sıradan” yerine “şu kayıttan sonra” dersen ne değişir?
3. İlk sayfa ekranı doldurmazsa ve gözcü hep görünürse yeni bir olay gelir mi?

## Kısa cevap

Offset sırayı sayar; başa kayıt eklenince her şey kayar ve tekrar görünür. ==Cursor “bu kayıttan sonrası” der, eklemelerden etkilenmez ve derin sayfada da hızlıdır.== Akışta cursor, sayfa numaralı tabloda offset seçerim.

## Cevap

### Fark

```text
offset:  [Y] A B C | D E F      20 yerine 3'lük sayfa
         Y eklendi, offset=3 artık C'den başlar -> C iki kez görünür

cursor:  after=C -> D E F       ekleme sonucu değiştirmez
```

| | Offset | Cursor |
|---|---|---|
| İstek | `?page=3&size=20` | `?after=eyJ...&limit=20` |
| Sayfaya atlama | Var | Yok |
| Derin sayfa | Yavaşlar, atlananlar da okunur | Index’ten devam eder |
| Araya ekleme | Kayar, tekrar eder | Tutarlı |
| Uygun | Yönetim tablosu | Akış, infinite scroll |

Sunucuda sıralama tekil olmalı. Yalnızca `created_at` ile sıralarsan aynı andaki iki kayıttan biri atlanabilir:

```sql
SELECT * FROM posts
WHERE (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

### Infinite scroll

```tsx
function Feed() {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } =
    useInfiniteQuery({
      queryKey: ['feed'],
      queryFn: ({ pageParam }) => getFeed({ after: pageParam }),
      initialPageParam: null as string | null,
      getNextPageParam: (last) => last.nextCursor, // null ise bitti
    })

  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !hasNextPage || isFetchingNextPage || isFetchNextPageError) return
    const io = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) fetchNextPage() },
      { rootMargin: '400px' }, // görünmeden önce başla
    )
    io.observe(el)
    return () => io.disconnect()
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage])

  return (
    <>
      <ul>{data?.pages.flatMap((p) => p.items).map((post) => <li key={post.id}>{post.title}</li>)}</ul>
      <div ref={ref} />
      {hasNextPage && (
        <button onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
          {isFetchingNextPage ? 'Yükleniyor…' : 'Daha fazla göster'}
        </button>
      )}
    </>
  )
}
```

İki ayrıntı:

- ==Observer yalnızca görünürlük **değişince** haber verir.== İlk sayfa kısaysa gözcü hep görünür kalır ve yükleme durur. `isFetchingNextPage` bağımlılıkta olduğu için observer her yüklemeden sonra yeniden kurulur ve ilk durumu yeniden bildirir.
- Hatada otomatik deneme durur, buton elle denemeyi sağlar. Yoksa çökmüş sunucuya sonsuz istek gider.

### Kullanıcı açısından

- Buton klavye ve ekran okuyucu için gerçek bir yoldur. Otomatik yükleme footer’a ulaşmayı da engeller.
- Yüzlerce satırda virtualization kullan.
- Detaydan geri dönünce konum korunsun: veri cache’te kalmalı.
- Filtre ve sayfa numarası URL’de dursun. Link paylaşılır, geri tuşu çalışır.

## Aklında kalsın

- Offset sıra, cursor konum.
- Cursor sıralaması tekil olmalı.
- Gözcü + buton + hata durumu.
- Arama ve tabloda sayfa numarası çoğu zaman daha iyidir.

## Tuzaklar

- Liste key’i olarak index kullanmak.
- Cursor’ın içini istemcide çözmek. O, sunucunun iç işidir.

## Devamı sorulabilir

- Toplam kayıt sayısını göstermek neden pahalıdır?
- Kullanıcı yukarıdayken gelen yeni gönderileri nasıl gösterirsin?
