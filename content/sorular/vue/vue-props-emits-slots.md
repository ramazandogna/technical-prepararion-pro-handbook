---
id: vue-props-emits-slots
baslik: Yeniden kullanılabilir bir DataTable’ın API’sini nasıl tasarlarsın?
soru_en: Design the API of a reusable DataTable with props, emits, v-model and slots. Explain one-way data flow, defineModel and scoped slots.
konu: vue
zorluk: orta
onem: sart
tur: tasarim
dakika: 10
etiketler: ["vue","props","emits","v-model","slots"]
kaynaklar: ["ios:vue-props-emits-slots"]
ilgili: ["vue-provide-inject","vue-3-5-modern-apis","fe-react-components"]
sahip: w1
---
## Soru

Bir bileşen kütüphanesi için `<DataTable>` tasarla. Props, emit, `v-model` ve slot’ları nasıl paylaştırırsın? Tek yönlü veri akışını, `defineModel`’i ve scoped slot’u açıkla.

## İpuçları

1. Satırların, seçimin ve sıralamanın sahibi tablo mu, onu kullanan sayfa mı?
2. `v-model:selected` iki şeyin kısaltmasıdır: bir prop ve bir event.
3. Bir sütunda rozet, diğerinde link isteniyor. Her biri için prop mu eklersin?
4. Child, satır verisini parent’ın template’ine geri verebilir. Buna hangi slot türü denir?

## Kısa cevap

==Veri props ile aşağı, istek event ile yukarı, özelleştirme slot ile olur.== Seçim ve sıralama gibi iki tarafın paylaştığı state’i `defineModel` ile `v-model`’e açarım. Hücrenin nasıl görüneceğini prop’larla değil scoped slot’la kullanana bırakırım.

## Cevap

### Bileşen

```vue
<script setup lang="ts" generic="Row extends { id: string | number }">
const { rows, columns, loading = false } = defineProps<{
  rows: Row[]
  columns: { key: keyof Row & string; label: string }[]
  loading?: boolean
}>()

const selected = defineModel<Row['id'][]>('selected', { default: () => [] })
const emit = defineEmits<{ rowClick: [row: Row] }>()

function toggle(id: Row['id']) {
  selected.value = selected.value.includes(id)
    ? selected.value.filter((x) => x !== id)
    : [...selected.value, id]
}
</script>

<template>
  <table :aria-busy="loading">
    <thead>
      <tr>
        <th scope="col">Seç</th>
        <th v-for="c in columns" :key="c.key" scope="col">{{ c.label }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in rows" :key="row.id" @click="emit('rowClick', row)">
        <td>
          <input
            type="checkbox"
            :aria-label="`Satır ${row.id} seç`"
            :checked="selected.includes(row.id)"
            @click.stop
            @change="toggle(row.id)"
          />
        </td>
        <td v-for="c in columns" :key="c.key">
          <slot :name="`cell-${c.key}`" :row="row" :value="row[c.key]">{{ row[c.key] }}</slot>
        </td>
      </tr>
      <tr v-if="!rows.length && !loading">
        <td :colspan="columns.length + 1"><slot name="empty">Kayıt yok</slot></td>
      </tr>
    </tbody>
  </table>
</template>
```

### Kullanımı

```vue
<DataTable v-model:selected="ids" :rows="orders" :columns="columns" @row-click="open">
  <template #cell-status="{ value }"><Badge :tone="value" /></template>
  <template #empty>Bu filtrede sipariş yok.</template>
</DataTable>
```

### Tek yönlü veri akışı

Child prop’unu değiştirmez, event yollar. Vue prop’a yeniden atamada uyarır. ==Nesne prop’unun içini değiştirmek uyarı vermez ama aynı derecede yanlıştır==, çünkü parent’ın verisi habersiz değişir.

### `defineModel`

Vue 3.4’te kararlı oldu. Bir ref döndürür: okumak prop’u okur, atamak `update:selected` yollar. Bu yüzden diziyi `push` ile değiştirmedik, yeni dizi atadık. Parent `v-model` vermezse değer bileşenin içinde tutulur, tablo tek başına da çalışır.

### Slot türleri

- **İsimli slot:** yerleşim ve içerik (`#empty`, `#toolbar`).
- **Scoped slot:** child verisini parent template’ine verir (`#cell-status="{ value }"`). Bir slot, onlarca biçimlendirme prop’unun yerini tutar.
- Slot’ları `defineSlots<...>()` ile tipleyebilirsin.

### Kütüphane ayrıntıları

- Bütün event’leri `defineEmits` ile bildir. Bildirilmeyen dinleyici kök elemana özellik olarak düşer.
- `class` ve diğer `$attrs` değerleri tabloya mı, sarmalayıcıya mı gidecek, bilerek seç.
- Sıralanabilir başlıkta `aria-sort` kullan. Tıklanan satırdaki iş klavyeyle de yapılabilmeli.
- Davranış için prop, görünüm için slot ekle.

## Aklında kalsın

- Props aşağı, event yukarı, slot özelleştirme.
- `defineModel` prop ve event çiftini tek ref yapar.
- Model dizisini değiştirme, yenisini ata.
- Scoped slot prop enflasyonunu önler.

## Tuzaklar

- “Vue uyarmıyor” diye prop nesnesinin içini değiştirmek.
- Her görsel istek için yeni bir boolean prop eklemek.

## Devamı sorulabilir

- Kontrollü ve kontrolsüz kullanımı aynı anda nasıl desteklersin?
- React’te scoped slot’un karşılığı nedir?
