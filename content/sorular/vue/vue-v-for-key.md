---
id: vue-v-for-key
baslik: v-for içinde index key kullanınca notlar neden karışıyor?
soru_en: Notes typed next to list items end up on the wrong row after inserting at the top. Why must the v-for key be a stable id?
konu: vue
zorluk: kolay
onem: iyi
tur: hata-bul
dakika: 4
etiketler: ["vue","v-for","key","transition"]
kaynaklar: ["repo:fullstack-interview-prep/03-vue-app/README.md"]
ilgili: ["react-reconciliation-keys","vue-optimistic-create","vue-reactivity-internals"]
sahip: w1
---
## Soru

Her kullanıcının yanında yerel bir not alanı var. Listenin başına yeni kullanıcı eklenince notlar bir satır kayıyor. Neden?

```vue
<!-- UserList.vue -->
<UserRow v-for="(user, i) in users" :key="i" :user="user" />
```

```vue
<!-- UserRow.vue -->
<script setup lang="ts">
import { ref } from 'vue'
defineProps<{ user: { id: number; name: string } }>()
const note = ref('')
</script>
<template><li>{{ user.name }} <input v-model="note" /></li></template>
```

## İpuçları

1. Başa eleman eklenince “Ayşe” hangi index’e geçer?
2. Key 0 hâlâ var. Vue o bileşeni silip yeniden mi kurar, yoksa prop’unu mu günceller?
3. `note` prop değil, bileşenin kendi state’i.

## Kısa cevap

Index key elemanı değil konumu tanımlar. Başa kayıt gelince Vue 0 numaralı bileşeni korur, yalnızca `user` prop’unu değiştirir ve `note` eski satırda kalır. ==`:key="user.id"` yazınca bileşen ve state’i veriyle birlikte taşınır.==

## Cevap

### Ne oldu?

```text
Önce               Başa Can eklendi
0 Ayşe  "ara"      0 Can   "ara"   yanlış
1 Ali   ""         1 Ayşe  ""
                   2 Ali   ""      yeni kurulan bileşen
```

Listeye üstten eklendi ama Vue’ya göre sona bir bileşen eklendi.

### Düzeltme

```vue
<UserRow v-for="user in users" :key="user.id" :user="user" />
```

Vue artık Ayşe’nin bileşenini bulur ve DOM’da bir alta taşır. Yalnızca Can için yeni bileşen kurulur.

### Key yazmazsan?

Vue elemanları yerinde günceller, sonuç index key’e benzer. Bu, state ve input içermeyen basit çıktıda sorun yaratmaz. Bileşen kullanan `v-for`’da key zaten beklenir, lint kuralı da uyarır.

### Key’in diğer kullanımları

- **Sıfırlama:** `<ProfileForm :key="userId" />` kullanıcı değişince formu baştan kurar.
- **Geçiş animasyonu:** `<TransitionGroup>` taşınan elemanı key ile tanır. Index verirsen animasyon yanlış satırda oynar.

### `v-if` ile aynı elemanda kullanma

Vue 3’te `v-if` önce çalışır ve `v-for` değişkenini göremez. Filtreyi `computed` içinde yap:

```ts
const activeUsers = computed(() => users.value.filter((u) => u.active))
```

## Aklında kalsın

- Key kimliktir, konum değildir.
- ==Yerel state ve DOM durumu (odak, input) key’i izler.==
- Key’i değiştirmek bileşeni sıfırlar.

## Tuzaklar

- Key olarak nesne vermek. String ya da sayı olmalı.
- Benzersiz olmayan alan (ad gibi) kullanmak. Aynı key iki kez gelirse Vue uyarır ve render bozulabilir.

## Devamı sorulabilir

- Notun liste yenilense de kalmasını istersen `note`’u nereye taşırsın?
