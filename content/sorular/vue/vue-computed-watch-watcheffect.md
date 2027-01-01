---
id: vue-computed-watch-watcheffect
baslik: computed, watch ve watchEffect arasında nasıl seçersin?
soru_en: When do you use computed, watch and watchEffect? Explain cleanup and flush timing.
konu: vue
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 6
etiketler: ["vue","computed","watch","watcheffect"]
kaynaklar: ["ios:vue-computed-watch-watcheffect"]
ilgili: ["vue-reactivity-pitfalls","vue-composable-usefetch","fe-react-useeffect"]
sahip: w1
---
## Soru

`computed`, `watch` ve `watchEffect` için birer örnek ver. Async watcher’da eski isteği nasıl iptal edersin? Watcher DOM güncellenmeden önce mi, sonra mı çalışır?

## İpuçları

1. Üçünü ikiye ayır: biri değer üretir, ikisi yan etki çalıştırır.
2. `watch` kaynağı açıkça ister ve başlangıçta çalışmaz. `watchEffect` ikisinde de tersidir.
3. `watchEffect` içinde `await` sonrasında okunan değer izlenir mi?
4. Kaynak yeniden değişince önceki istek hâlâ sürüyor olabilir. Vue 3.5’te iptal için hangi fonksiyon geldi?

## Kısa cevap

Değer türetiyorsam `computed`, bir değişikliğe yan etkiyle tepki veriyorsam watcher kullanırım. `watch` açık kaynak ve eski değer verir, `watchEffect` hemen çalışır ve okuduğunu kendisi izler. ==Watcher yalnızca başka bir state’i eşitliyorsa onun yerine `computed` yazılmalıdır.==

## Cevap

### Karşılaştırma

| | `computed` | `watch` | `watchEffect` |
|---|---|---|---|
| Amaç | Değer türetmek | Yan etki | Yan etki |
| İlk çalışma | Okununca | Kaynak değişince | Hemen |
| Kaynak | Otomatik | Sen yazarsın | Otomatik |
| Eski değer | Yok | Var | Yok |

### computed: saf ve cache’li

```ts
const visible = computed(() => todos.value.filter((t) => !t.done))
```

Bağımlılık değişmeden on kez okusan bir kez hesaplanır. Template’te çağrılan bir metot ise her render’da çalışır. İçinde istek atma, state değiştirme.

### watch: açık kaynak

```ts
import { onWatcherCleanup, watch } from 'vue'

watch(
  () => route.params.id,
  async (id) => {
    const controller = new AbortController()
    onWatcherCleanup(() => controller.abort())
    user.value = await fetchUser(String(id), controller.signal)
  },
  { immediate: true },
)
```

==`onWatcherCleanup` ilk `await`’ten önce çağrılmalıdır.== Vue 3.5 öncesinde ya da `await` sonrasında kaydetmek gerekirse callback’in üçüncü argümanı olan `onCleanup` kullanılır.

İptal edilen `fetch` `AbortError` fırlatır, gerçek kodda onu yakalayıp yok say.

Sık kullanılan seçenekler: `immediate`, `once` (3.4), `deep` (3.5’te derinlik sayısı da alır), `flush`.

### watchEffect: kendisi izler

```ts
watchEffect(() => {
  document.title = `${unread.value} okunmamış`
})
```

Kısa ve bağımlılığı belli yan etkiler için uygundur. Yalnızca **senkron** okunanları izler, `await` sonrası okunan değer değişince çalışmaz.

### Zamanlama: flush

| Değer | Ne zaman? | Kullanım |
|---|---|---|
| `'pre'` (varsayılan) | Bileşenin DOM’u güncellenmeden önce | Çoğu durum |
| `'post'` | DOM güncellendikten sonra | Ölçüm, kaydırma |
| `'sync'` | Her değişiklikte hemen | Çok nadir |

### Ömür

`setup` içinde senkron kurulan watcher, bileşen kalkınca durur. `await` sonrası ya da bileşen dışında kurulanı dönen fonksiyonla sen durdurursun. Vue 3.5 bu değere `pause()` ve `resume()` da ekledi.

## Aklında kalsın

- Değer için `computed`, yan etki için watcher.
- `watchEffect` yalnızca `await` öncesini izler.
- Async watcher iptal ister.
- DOM ölçümü için `flush: 'post'`.

## Tuzaklar

- `fullName` gibi türetilen değeri watcher ile güncellemek.
- `computed` içinde `sort()` ile kaynak diziyi değiştirmek. Kopyasını sırala.

## Devamı sorulabilir

- Yazılabilir `computed` ne zaman işe yarar?
- React’te bu üçünün karşılığı nedir?
