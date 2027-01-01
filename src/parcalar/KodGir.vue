<script setup lang="ts">
import { ref } from 'vue'
import { useKayit } from '@/durum/kayit'
const ver = defineEmits<{ bagli: [] }>()
const s = useKayit()
const kod = ref('')
const hata = ref('')
const suruyor = ref(false)
async function bagla() {
  hata.value = ''
  suruyor.value = true
  try {
    await s.kodBagla(kod.value)
    kod.value = ''
    ver('bagli')
  } catch (e) {
    hata.value = e instanceof Error ? e.message : String(e)
  } finally {
    suruyor.value = false
  }
}
</script>
<template>
  <form class="satir-form" @submit.prevent="bagla">
    <input
      v-model="kod"
      class="girdi"
      aria-label="Eşitleme kodu"
      placeholder="AD-XXXX-XXXX-XXXX"
      autocomplete="off"
      autocapitalize="characters"
      spellcheck="false"
    />
    <button class="dugme ana" :disabled="suruyor || !kod.trim()">{{ suruyor ? 'Bakılıyor' : 'Bağlan' }}</button>
  </form>
  <small class="kural" :class="{ hata }" aria-live="polite">{{ hata || 'Buradaki kayıtların silinmez, koddakilerle birleşir.' }}</small>
</template>
