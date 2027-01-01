---
id: vue-optimistic-create
baslik: Vue’da iyimser kayıt eklemeyi geri alınabilir nasıl yazarsın?
soru_en: Add a "Create user" form with v-model and an optimistic insert into the store. Handle validation, errors and reconciliation on failure.
konu: vue
zorluk: orta
onem: iyi
tur: kod
dakika: 12
etiketler: ["vue","pinia","optimistic-ui","form"]
kaynaklar: ["repo:fullstack-interview-prep/03-vue-app/README.md"]
ilgili: ["vue-pinia-architecture","react-server-action-form","vue-v-for-key"]
sahip: w1
---
## Soru

Bir “kullanıcı ekle” formu yaz. Kayıt listede hemen görünsün, `POST /api/users` başarısız olursa geri alınsın. Doğrulama ve hata durumunu da göster. İyimser arayüz kullanıcıya ne zaman yalan söyler?

## İpuçları

1. Sunucu id vermeden listeye eklenen kaydın `:key` değeri ne olacak?
2. Başarıda geçici kaydı gerçek kayıtla **değiştir**, ikinci bir kayıt ekleme.
3. Hatada bütün listeyi eski kopyaya döndürürsen, arada eklenen başka kayıt ne olur?
4. Form, kayıt başarısız olunca kullanıcının yazdığını kaybetmemeli.

## Kısa cevap

Geçici bir id ile kaydı hemen ekler, sunucu cevap verince onu gerçek kayıtla değiştirir, hata olursa yalnızca o kaydı silerim. ==Geri alırken bütün listeyi değil, kendi eklediğim kaydı hedeflerim.== Başarı ihtimali düşük ya da geri dönüşü zor işlerde iyimser davranmam.

## Cevap

### Store

```ts
// stores/users.ts
import { defineStore } from 'pinia'
import { ref } from 'vue'

export type User = { id: string; name: string; email: string; pending?: boolean }
export type NewUser = Pick<User, 'name' | 'email'>

export const useUsersStore = defineStore('users', () => {
  const users = ref<User[]>([])

  async function create(input: NewUser) {
    const tempId = `temp-${crypto.randomUUID()}`
    users.value.unshift({ ...input, id: tempId, pending: true })

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const saved: User = await res.json()
      users.value = users.value.map((u) => (u.id === tempId ? saved : u))
    } catch (e) {
      users.value = users.value.filter((u) => u.id !== tempId)
      throw e
    }
  }

  return { users, create }
})
```

### Form

```vue
<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useUsersStore } from '@/stores/users'

const store = useUsersStore()
const { users } = storeToRefs(store)
const form = reactive({ name: '', email: '' })
const submitted = ref(false)
const saving = ref(false)
const serverError = ref('')

const nameError = computed(() => (submitted.value && !form.name.trim() ? 'Ad zorunlu' : ''))

async function submit() {
  submitted.value = true
  serverError.value = ''
  if (nameError.value || saving.value) return
  saving.value = true
  try {
    await store.create({ name: form.name.trim(), email: form.email })
    Object.assign(form, { name: '', email: '' })
    submitted.value = false
  } catch {
    serverError.value = 'Kaydedilemedi. Bilgilerin duruyor, tekrar dene.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form @submit.prevent="submit">
    <label>Ad <input v-model="form.name" :aria-invalid="Boolean(nameError)" /></label>
    <p v-if="nameError" role="alert">{{ nameError }}</p>
    <label>E-posta <input v-model="form.email" type="email" required /></label>
    <button :disabled="saving">Ekle</button>
    <p v-if="serverError" role="alert">{{ serverError }}</p>
  </form>
  <ul>
    <li v-for="u in users" :key="u.id" :style="{ opacity: u.pending ? 0.5 : 1 }">{{ u.name }}</li>
  </ul>
</template>
```

### Neden kopyaya dönmüyoruz?

```ts
const snapshot = [...users.value]
// hata olunca
users.value = snapshot // bu sırada eklenen başka kayıt da silinir
```

İki kayıt aynı anda gönderilirse ilkinin hatası ikinciyi de siler. Id ile hedeflemek bunu önler.

### İyimser arayüz ne zaman yanıltır?

- Sunucu e-postanın kullanıldığını söyler, oysa kullanıcı kaydı görmüştür.
- Cevap hiç gelmez: kayıt oluştu mu, belli değildir. Tekrar denemeden önce bir idempotency anahtarı gönder ya da listeyi yeniden çek.
- Kullanıcı hata gelmeden sayfadan ayrılır.

==Beğeni ve sıralama gibi ucuz ve geri alınabilir işler iyimser olabilir, ödeme olamaz.==

## Aklında kalsın

- Geçici id, sonra gerçek kayıtla değiştirme.
- Yalnızca kendi kaydını geri al.
- Bekleyen kaydı görsel olarak ayır.
- Form verisi başarıya kadar durur.

## Tuzaklar

- Başarıda `push(saved)` yapıp geçici kaydı unutmak. Kayıt iki kez görünür.

## Devamı sorulabilir

- TanStack Query’de bu akış `onMutate`, `onError` ve `onSettled` ile nasıl bölünür?
