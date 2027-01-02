<script setup lang="ts">
/** Sürüm notları: hangi sürümde ne geldi, ne değişti, ne gitti. Kaynağı content/surumler.json. */
import { DIL, t } from '@/alan/dil'
import { AY, gunden } from '@/alan/zaman'
import surumler from '../../content/surumler.json'
type Metin = [string, string]
interface Surum {
  no: string
  tarih: string
  ad: Metin
  yeni: Metin[]
  degisen: Metin[]
  giden: Metin[]
}
const yaz = (m: Metin) => m[DIL === 'en' ? 1 : 0]
const gun = (k: string) => `${gunden(k).getDate()} ${AY[gunden(k).getMonth()]} ${gunden(k).getFullYear()}`
const BOLUM = [
  ['yeni', t('Geldi')],
  ['degisen', t('Değişti')],
  ['giden', t('Gitti')],
] as const
const LISTE = surumler as Surum[]
</script>
<template>
  <details v-for="(s, i) in LISTE" :key="s.no" class="kutu surum" :open="!i">
    <summary :title="t('Bu sürümün notlarını aç ya da kapat')">
      <b>v{{ s.no }}</b
      ><span>{{ yaz(s.ad) }}</span
      ><small>{{ gun(s.tarih) }}</small>
    </summary>
    <template v-for="[k, ad] in BOLUM" :key="k">
      <div v-if="s[k].length" :class="`su-${k}`">
        <h3>{{ ad }}</h3>
        <ul>
          <li v-for="m in s[k]" :key="m[0]">{{ yaz(m) }}</li>
        </ul>
      </div>
    </template>
  </details>
</template>
