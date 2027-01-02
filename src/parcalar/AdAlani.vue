<script setup lang="ts">
import { t } from '@/alan/dil'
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
    ><span class="gizli">{{ t('Adın') }}</span
    ><input class="girdi" :value="ad" maxlength="15" autocomplete="off" :placeholder="t('Adın')" aria-describedby="ad-kural" @input="yaz"
  /></label>
  <small id="ad-kural" class="kural" :class="{ hata: uyari }" aria-live="polite">{{
    uyari ? t('Boşluk ve özel karakter kullanılamaz.') : t('Tek kelime, yalnızca harf ve sayı. {0} / 15', ad.length)
  }}</small>
</template>
