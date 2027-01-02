<script setup lang="ts">
/**
 * Sürüm notları. Her notun türü rozetle yazar, süzgeç bütün sürümlerde o türü toplar.
 * Sürüm rengi önemini söyler: büyük sürüm mühür, ara sürüm vurgu, yama soluk renktedir. Kaynağı content/surumler.json.
 */
import { computed, ref } from 'vue'
import { DIL, t } from '@/alan/dil'
import { AY, gunden } from '@/alan/zaman'
import surumler from '../../content/surumler.json'
type Tur = 'yeni' | 'iyilestirme' | 'duzeltme' | 'kaldirildi'
type Not = [tur: Tur, tr: string, en: string]
interface Surum {
  no: string
  tarih: string
  ad: [string, string]
  notlar: Not[]
}
const LISTE = surumler as unknown as Surum[]
const d = DIL === 'en' ? 1 : 0
const TUR: Record<Tur, string> = {
  yeni: t('Yenilik'),
  iyilestirme: t('İyileştirme'),
  duzeltme: t('Düzeltme'),
  kaldirildi: t('Kaldırıldı'),
}
const suz = ref<Tur | ''>('')
const sayi = (k: Tur) => LISTE.reduce((n, s) => n + s.notlar.filter((x) => x[0] === k).length, 0)
const gorunen = computed(() =>
  LISTE.map((s) => ({ ...s, notlar: suz.value ? s.notlar.filter((n) => n[0] === suz.value) : s.notlar })).filter((s) => s.notlar.length),
)
const onem = (no: string) => (/\.0\.0$/.test(no) ? 'buyuk' : no.endsWith('.0') ? 'ara' : 'yama')
const gun = (k: string) => `${gunden(k).getDate()} ${AY[gunden(k).getMonth()]} ${gunden(k).getFullYear()}`
</script>
<template>
  <div class="su-suzgec" role="group" :aria-label="t('Not türü')">
    <button
      v-for="(ad, k) in TUR"
      :key="k"
      type="button"
      class="su-rozet"
      :class="`su-${k}`"
      :aria-pressed="suz === k"
      :title="suz === k ? t('Süzgeci kaldır') : t('Yalnızca bunları göster')"
      @click="suz = suz === k ? '' : k"
    >
      {{ ad }} <b>{{ sayi(k) }}</b>
    </button>
  </div>
  <details v-for="(s, i) in gorunen" :key="s.no + suz" class="kutu surum" :class="`so-${onem(s.no)}`" :open="!i || !!suz">
    <summary :title="t('Notları aç ya da kapat')">
      <b>v{{ s.no }}</b
      ><span>{{ s.ad[d] }}</span
      ><small>{{ gun(s.tarih) }}</small>
    </summary>
    <ul>
      <li v-for="n in s.notlar" :key="n[1]">
        <i class="su-rozet" :class="`su-${n[0]}`">{{ TUR[n[0]] }}</i><span>{{ n[d + 1] }}</span>
      </li>
    </ul>
  </details>
</template>
