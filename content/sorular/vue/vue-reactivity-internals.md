---
id: vue-reactivity-internals
baslik: Vue 3 bir değerin değiştiğini nasıl anlıyor?
soru_en: Explain how Vue 3's reactivity works under the hood. What is the difference between ref and reactive, and when is a ref unwrapped?
konu: vue
zorluk: zor
onem: sart
tur: kavram
dakika: 7
etiketler: ["vue","reaktivite","proxy","ref","reactive"]
kaynaklar: ["ios:vue-reactivity-internals","sbe:fe-vue-reactivity"]
ilgili: ["vue-reactivity-pitfalls","vue-computed-watch-watcheffect","vue-performance","js-closures-scope-hoisting"]
sahip: w1
---
## Soru

`count.value++` yazınca Vue hangi bileşeni güncelleyeceğini nereden biliyor? `ref` ile `reactive` farkını ve bir `ref`’in ne zaman `.value` istemediğini anlat.

## İpuçları

1. Vue’nun “bu değeri kim kullanıyor?” bilgisini kaydetmesi için en uygun an hangisi: okuma mı, yazma mı?
2. Proxy `get` ve `set` işlemlerini yakalar. `get` içinde kim kaydedilir, `set` içinde kim uyarılır?
3. Proxy yalnızca nesneleri sarabilir. `0` sayısını izlemek için ne yaparsın?
4. Template’te `{{ count }}` yazıyorsun. Aynı kolaylık bir dizi elemanında var mı?

## Kısa cevap

==Vue okurken bağımlılığı kaydeder (track), yazarken o bağımlıları uyarır (trigger).== `reactive` bunu nesneye Proxy sararak, `ref` ise `.value` okuma ve yazmasıyla yapar. DOM güncellemeleri toplanır ve bir microtask içinde uygulanır.

## Cevap

### Temel fikir

Bir **effect**, reaktif değer okuyan ve değişince yeniden çalışan iştir: bileşenin render’ı, `computed` ve watcher’lar. Vue, çalışan effect’in okuduğu her değeri not eder.

### Küçük bir model

```js
let activeEffect = null
const deps = new WeakMap() // nesne -> Map(anahtar -> Set(effect))

function track(target, key) {
  if (!activeEffect) return
  if (!deps.has(target)) deps.set(target, new Map())
  const map = deps.get(target)
  if (!map.has(key)) map.set(key, new Set())
  map.get(key).add(activeEffect)
}

function trigger(target, key) {
  const effects = deps.get(target)?.get(key) ?? []
  for (const run of [...effects]) run()
}

function reactive(obj) {
  return new Proxy(obj, {
    get(t, k, r) { track(t, k); return Reflect.get(t, k, r) },
    set(t, k, v, r) { const ok = Reflect.set(t, k, v, r); trigger(t, k); return ok },
  })
}

function effect(fn) {
  const run = () => { activeEffect = run; fn(); activeEffect = null }
  run()
}

const state = reactive({ count: 0 })
effect(() => console.log('count:', state.count)) // count: 0
state.count++                                     // count: 1
```

Gerçek Vue buna zamanlayıcı, iç içe nesne ve temizlik ekler. Vue 3.5 iç yapıyı sürüm sayaçları ve çift bağlı listelerle yeniden yazdı, bellek kullanımı düştü, API değişmedi.

### `ref` ve `reactive`

| | `ref` | `reactive` |
|---|---|---|
| Ne tutar? | Her değeri | Yalnızca nesne, dizi, `Map`, `Set` |
| Script’te erişim | `.value` | Doğrudan |
| Tümünü değiştirmek | `r.value = yeni` çalışır | Değişkeni değiştirmek bağı koparır |
| Destructure | `.value` ayrı okunur | Reaktivite kaybolur, `toRefs` gerekir |

`ref` içine nesne koyarsan nesne de derin reaktif olur. ==Vue belgesi varsayılan olarak `ref` önerir.==

### `.value` ne zaman gerekmez?

- Template’te, en üst düzeydeki ref için: `{{ count }}`.
- Ref, reaktif bir nesnenin alanıysa: `state.count`.
- Dizi, `Map` ya da `Set` içindeyse **gerekir**: `list[0].value`.

### DOM ne zaman güncellenir?

Hemen değil. Aynı anda yapılan on değişiklik tek güncellemede toplanır. Yeni DOM’u okumak için `await nextTick()` yaz.

### Neden Proxy?

Vue 2, `Object.defineProperty` kullanıyordu. Sonradan eklenen alanı ve dizi index atamasını göremiyordu, bu yüzden `Vue.set` gerekiyordu. Proxy bunların hepsini yakalar.

### Kaçış yolları

- `shallowRef`: yalnızca `.value` değişimini izler, büyük veri için.
- `markRaw`: nesneyi hiç sarma, grafik ya da harita örneği için.
- `toRaw`: sarılmış nesnenin aslını verir.

## Aklında kalsın

- Okuma kaydeder, yazma tetikler.
- `ref` her değeri, `reactive` yalnızca nesneleri tutar.
- Template ref’i açar, dizi elemanı açmaz.
- DOM güncellemesi toplu ve asenkrondur.

## Tuzaklar

- “`ref` yalnızca primitive içindir” demek.
- Değeri yazıp hemen ardından DOM’dan okumak.

## Devamı sorulabilir

- `computed` neden okunmadan hesaplanmaz?
- React aynı soruna nasıl farklı yaklaşır?
