<script setup lang="ts">
import { ref } from 'vue'
import { adSuz } from '@/alan/kayit'
const ad = defineModel<string>({ required: true })
const uyari = ref(false)
function yaz(e: Event) {
  const t = e.target as HTMLInputElement
  const v = adSuz(t.value)
  uyari.value = v !== t.value
  if (uyari.value) t.value = v
  ad.value = v
}
</script>
<template>
  <label class="ad-alani"
    ><span class="gizli">Adın</span
    ><input class="girdi" :value="ad" maxlength="15" autocomplete="off" placeholder="Adın" aria-describedby="ad-kural" @input="yaz"
  /></label>
  <small id="ad-kural" class="kural" :class="{ hata: uyari }" aria-live="polite">{{
    uyari ? 'Boşluk ve özel karakter kullanılamaz.' : `Tek kelime, yalnızca harf ve sayı. ${ad.length} / 15`
  }}</small>
</template>
