---
id: vue-composition-vs-options
baslik: Composition API neden çıktı, Options API ne zaman yeterli?
soru_en: Why does the Composition API exist, and when would you still choose the Options API?
konu: vue
zorluk: kolay
onem: sart
tur: karsilastirma
dakika: 4
etiketler: ["vue","composition-api","options-api"]
kaynaklar: ["ios:vue-composition-vs-options"]
ilgili: ["vue-composable-usefetch","vue-reactivity-internals","fe-vue-vs-react"]
sahip: w1
---
## Soru

Composition API hangi sorunu çözüyor? Bugün yeni bir bileşende Options API’yi hâlâ seçer misin?

## İpuçları

1. Options API’de “arama” özelliğinin kodu kaç ayrı bölüme dağılır?
2. Vue 2’de mantık mixin ile paylaşılırdı. `this.foo` nereden geldi, iki mixin aynı adı kullanırsa ne olur?
3. TypeScript için hangisi kolay: `this` mi, sıradan değişkenler mi?
4. Özgürlüğün bedeli de var: `setup` kuralsız büyürse ne olur?

## Kısa cevap

Options API kodu seçenek türüne göre (`data`, `methods`, `watch`), Composition API ise özelliğe göre gruplar. ==Asıl kazanç, state içeren mantığı composable olarak dışarı alıp yeniden kullanabilmektir.== Options API kullanımdan kalkmadı; eski kod tabanında ve çok küçük bileşenlerde hâlâ makul.

## Cevap

### Aynı özellik iki biçimde

```vue
<script>
export default {
  data: () => ({ query: '', items: ['Elma', 'Armut'] }),
  computed: {
    visible() { return this.items.filter((i) => i.includes(this.query)) },
  },
  methods: { clear() { this.query = '' } },
}
</script>
```

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'

const items = ref(['Elma', 'Armut'])
const query = ref('')
const visible = computed(() => items.value.filter((i) => i.includes(query.value)))
const clear = () => { query.value = '' }
</script>
```

Küçük örnekte fark azdır. Bileşende arama, sayfalama ve seçim bir aradaysa Options API’de her özellik üç dört bölüme dağılır.

### Kazançlar

- **Bir arada durma:** bir özelliğin state’i, hesabı ve fonksiyonu yan yanadır. Olduğu gibi `useSearch()` içine taşınabilir.
- **Mixin sorunlarının bitmesi:** composable’ın girdisi ve çıktısı açıktır, ad çakışmasını çağıran çözer.
- **TypeScript:** değişkenler doğal çıkarılır, `defineProps<Props>()` ile prop’lar tiplenir.
- **Daha küçük çıktı:** `<script setup>` şablonu aynı kapsamda derler. Yerel değişken adları küçültülebilir, `this.query` gibi özellik adları küçültülemez.

### Composable örneği

```ts
// useSearch.ts
import { computed, ref, toValue, type MaybeRefOrGetter } from 'vue'

export function useSearch(items: MaybeRefOrGetter<string[]>) {
  const query = ref('')
  const visible = computed(() => toValue(items).filter((i) => i.includes(query.value)))
  return { query, visible }
}
```

```vue
<script setup lang="ts">
const { items = [] } = defineProps<{ items?: string[] }>()
const { query, visible } = useSearch(() => items)
</script>
```

Prop’u `() => items` biçiminde geçmek, değer değiştiğinde composable’ın bunu görmesini sağlar.

### Options API ne zaman?

- Mevcut kod tabanı Options ile yazılmışsa. İki API aynı projede yan yana çalışır.
- Bileşen çok küçükse.
- Ekip Vue’ya yeniyse ve hazır iskelet işini kolaylaştırıyorsa.

Yeni projede varsayılanım Composition API olur. ==Özgürlük disiplin ister: kodu özelliğe göre grupla, büyüyeni composable’a çıkar.==

## Aklında kalsın

- Options türe göre, Composition özelliğe göre gruplar.
- Composable, mixin’in yerini açık girdi ve çıktıyla alır.
- Options API destekleniyor, kullanımdan kalkmadı.

## Tuzaklar

- “Options API kaldırıldı” demek.
- Composition API’ye geçip 400 satırlık tek bir `setup` yazmak.

## Devamı sorulabilir

- Büyük bir Options projesini nasıl adım adım taşırsın?
