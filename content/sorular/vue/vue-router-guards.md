---
id: vue-router-guards
baslik: Vue Router’da girişli sayfaları nasıl korur, nasıl lazy yüklersin?
soru_en: How do you protect authenticated routes and keep the initial bundle small with Vue Router? What happens when only the params change?
konu: vue
zorluk: orta
onem: iyi
tur: kod
dakika: 7
etiketler: ["vue","vue-router","guard","lazy-loading"]
kaynaklar: ["ios:vue-router-guards"]
ilgili: ["vue-pinia-architecture","vue-composable-usefetch","fe-react-lazy-suspense"]
sahip: w1
---
## Soru

`/settings` yalnızca giriş yapanlara açık olmalı ve ilk bundle’ı büyütmemeli. Nasıl kurarsın? Ayrıca `/users/1` adresinden `/users/2` adresine geçince kullanıcı verisi neden değişmiyor?

## İpuçları

1. “Bu route giriş ister” bilgisini her bileşende tekrar etmeden nereye yazarsın?
2. Guard bir değer döndürebilir. `false`, bir adres ve hiçbir şey döndürmek ne anlama gelir?
3. Yalnızca parametre değişince Vue Router bileşeni yeniden mi kurar?
4. `onMounted` ikinci kez çalışmaz. Parametreyi izlemen gerekir.

## Kısa cevap

Route’un `meta` alanına `requiresAuth` yazar, tek bir `beforeEach` guard’ında kontrol ederim. Sayfaları `() => import(...)` ile ayrı chunk yaparım. ==Yalnızca parametre değişince aynı bileşen yeniden kullanılır, bu yüzden veriyi `onMounted` yerine `watch` ile yüklerim.==

## Cevap

### Kurulum

```ts
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

declare module 'vue-router' {
  interface RouteMeta { requiresAuth?: boolean }
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: () => import('@/views/HomeView.vue') },
    { path: '/login', component: () => import('@/views/LoginView.vue') },
    {
      path: '/settings',
      component: () => import('@/views/SettingsView.vue'),
      meta: { requiresAuth: true },
    },
    { path: '/users/:id', component: () => import('@/views/UserView.vue'), props: true },
    { path: '/:pathMatch(.*)*', component: () => import('@/views/NotFoundView.vue') },
  ],
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
})
```

Dönüş değeri: hiçbir şey ya da `true` geçişe izin verir, `false` iptal eder, bir adres yönlendirir. Eski `next()` çağrısı Vue Router 5’te kullanımdan kalkma uyarısı verir, kullanma.

### Guard sırası

```text
1. onBeforeRouteLeave     ayrılan bileşen (kaydedilmemiş değişiklik)
2. beforeEach             global
3. onBeforeRouteUpdate    yeniden kullanılan bileşen
4. beforeEnter            route ayarı
5. lazy bileşen indirilir
6. beforeResolve          global, son kontrol
7. geçiş onaylanır
8. afterEach              analytics, sayfa başlığı, odak
```

### Parametre değişimi

```vue
<script setup lang="ts">
const { id } = defineProps<{ id: string }>()
const user = shallowRef<User | null>(null)

watch(() => id, async (userId, _old, onCleanup) => {
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  try {
    user.value = await fetchUser(userId, controller.signal)
  } catch (e) {
    if (!controller.signal.aborted) throw e
  }
}, { immediate: true })
</script>
```

`props: true` parametreyi prop yapar, bileşen router’ı bilmeden test edilir. Alternatif `<RouterView :key="route.fullPath">` bileşeni her geçişte sıfırlar, ama içindeki state ve geçiş animasyonu da kaybolur.

### Güvenlik ve erişilebilirlik

- ==Guard bir kullanıcı deneyimi özelliğidir, güvenlik değildir.== Yetkiyi her istekte API denetler.
- SPA geçişini ekran okuyucu kendiliğinden fark etmez. `afterEach` sonrasında odağı ana başlığa taşı.

### Sürüm notu

Vue Router 5, dosya tabanlı ve tipli route üreten `unplugin-vue-router` paketini içine aldı. Data loader’lar hâlâ deneysel.

## Aklında kalsın

- Kural `meta`’da, kontrol `beforeEach`’te.
- Guard değer döndürür.
- Parametre değişince bileşen korunur, `watch` gerekir.
- Yetkiyi sunucu sağlar.

## Tuzaklar

- `onMounted` içinde veri çekip parametre değişince yenilenmesini beklemek.
- `redirect` sorgu değerine denetlemeden gitmek. Yalnızca `/` ile başlayan site içi yolu kabul et, `//` ile başlayanı reddet.

## Devamı sorulabilir

- Sayfa yenilenince oturum henüz yüklenmediyse guard ne yapmalı?
