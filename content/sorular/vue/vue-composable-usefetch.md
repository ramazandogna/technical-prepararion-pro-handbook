---
id: vue-composable-usefetch
baslik: Sağlam bir useFetch composable’ı nasıl yazarsın?
soru_en: Write useFetch<T>(url) where url may be a string, ref or getter. It refetches on change, cancels stale requests and returns data, error, loading and refresh.
konu: vue
zorluk: orta
onem: sart
tur: kod
dakika: 12
etiketler: ["vue","composable","fetch","abortcontroller","typescript"]
kaynaklar: ["ios:vue-composable-usefetch"]
ilgili: ["vue-computed-watch-watcheffect","react-custom-hook-search","vue-ssr-nuxt-prerendering"]
sahip: w1
---
## Soru

`useFetch<T>(url)` yaz:

- `url` bir string, ref ya da getter olabilir.
- URL değişince yeniden istek atar, eski isteği iptal eder.
- `{ data, error, loading, refresh }` döndürür.

İyi tasarlanmış bir composable’ı ne belirler?

## İpuçları

1. Üç girdi türünü tek değere çeviren yardımcı `toValue()`, tipi `MaybeRefOrGetter<string>`.
2. Hem ilk çağrıda hem değişimde çalışması için `watch` ve `immediate: true` yeter.
3. URL aynıyken `refresh()` nasıl tetiklenir? Kaynak listesine bir sayaç ekle.
4. Watcher callback’inin üçüncü argümanı `onCleanup`. İsteği orada iptal et.

## Kısa cevap

Girdiyi `toValue` ile okur, URL getter’ını ve bir sayaç ref’ini `immediate` bir `watch` ile izlerim. ==Her çalışmada yeni bir `AbortController` açıp cleanup’ta iptal ederim, böylece geç gelen eski cevap ekrana yazılamaz.== Sonucu ref’lerden oluşan düz bir nesneyle döndürürüm.

## Cevap

### Kod

```ts
import { ref, shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue'

export function useFetch<T>(url: MaybeRefOrGetter<string>) {
  const data = shallowRef<T | null>(null)
  const error = shallowRef<Error | null>(null)
  const loading = ref(false)
  const version = ref(0)

  watch(
    [() => toValue(url), version],
    async ([currentUrl], _old, onCleanup) => {
      const controller = new AbortController()
      onCleanup(() => controller.abort())

      loading.value = true
      error.value = null
      try {
        const res = await fetch(currentUrl, { signal: controller.signal })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        data.value = (await res.json()) as T
      } catch (e) {
        if (!controller.signal.aborted) error.value = e as Error
      } finally {
        if (!controller.signal.aborted) loading.value = false
      }
    },
    { immediate: true },
  )

  const refresh = () => { version.value++ }
  return { data, error, loading, refresh }
}
```

### Kullanımı

```ts
const route = useRoute()
const { data: user, loading, refresh } = useFetch<User>(() => `/api/users/${route.params.id}`)
```

Getter verdiğimiz için `/users/1` adresinden `/users/2` adresine geçince istek kendiliğinden yenilenir. Düz string verseydik yalnızca ilk kullanıcı yüklenirdi.

### Gözden kaçan satırlar

- **`finally` içindeki `aborted` kontrolü:** yeni istek `loading` değerini `true` yaptıktan sonra eski isteğin `finally` bloğu onu `false` yapmasın diye.
- **`shallowRef`:** cevap tümden değişir, içi düzenlenmez. Binlerce nesneyi derin Proxy’ye sarmaya gerek yok.
- **`res.ok`:** `fetch` 404 ve 500’de hata fırlatmaz.
- **`as T`:** yalnızca derleyiciye verilen bir sözdür. Cevabı gerçekten denetlemek için Zod gibi bir şema kullan.

### İyi composable kuralları

1. Girdi esnek olsun: değer, ref ve getter.
2. ==Ref’lerden oluşan düz nesne döndür, çağıran parçalayınca reaktivite kaybolmasın.==
3. Açtığını kapat: istek, dinleyici, timer.
4. Tek iş yap ve `setup` içinde senkron çağrıl.

### SSR’da ne olur?

`immediate` watcher sunucuda da bir kez çalışır ama Vue sonucunu beklemez. HTML “yükleniyor” haliyle gider, istek tarayıcıda tekrarlanır. `/api/...` gibi göreli adres sunucuda ayrıca hata verir. Nuxt’ta hazır `useFetch` ya da `useAsyncData` kullan: veriyi sunucuda bekler ve hydration’da yeniden çekmez.

Bileşenler arasında cache ve istek birleştirme gerekiyorsa Pinia Colada ya da TanStack Query’ye geç.

## Aklında kalsın

- `MaybeRefOrGetter` ve `toValue` girdiyi esnek yapar.
- İptal, cleanup içinde yapılır.
- İptal edilen istek `loading` ve `error` değerine dokunmaz.
- Ref döndür, `reactive` döndürme.

## Tuzaklar

- Yalnızca `string` kabul etmek. Route değişince istek yenilenmez.
- `watchEffect` içinde URL’yi `await` sonrasında okumak. Bağımlılık kaydedilmez.

## Devamı sorulabilir

- İki bileşen aynı URL’yi istiyorsa tek istek nasıl atarsın?
- `refresh()` çağrısını beklenebilir (awaitable) yapmak için neyi değiştirirsin?
