<script setup lang="ts">
/** Soru kartı. Solda zorluğun dağı ve rengi, sağda ne yapılacağı yazar. Kitaplık, liste ve zihin haritası bunu kullanır. */
import { t } from '@/alan/dil'
import { computed } from 'vue'
import { amblem, daglar, konuAcisi } from '@/alan/kimlik'
import { muhurSvg } from '@/alan/simgeler'
import { icerikAl, KONU, ONEM, soru, ZORLUK } from '@/alan/sorular'
import { useKayit } from '@/durum/kayit'
import { git, listeyeKoy } from '@/durum/komutlar'
import { konum } from '@/durum/os'
import Simge from './Simge.vue'
import Svg from './Svg.vue'
const p = defineProps<{
  id: string
  /** konu zaten belliyse yazılmaz */ konusuz?: boolean
  dar?: boolean
  /** dar kartta da listeden çıkarılabilsin */ cikar?: boolean
  bitti?: boolean
}>()
const s = useKayit()
const q = computed(() => soru(p.id)!)
const muhur = computed(() => (p.bitti === false ? null : s.ogrenildi(p.id)))
const yarim = computed(() => !muhur.value && konum.soru === p.id && (konum.ipucu > 0 || konum.acik))
const listede = computed(() => !!s.k.liste[p.id]?.var)
</script>
<template>
  <div class="soru-karti" :class="[`z-${q.zorluk}`, { dar, tamam: muhur }]">
    <button
      type="button"
      class="satir"
      :title="`${q.baslik}\n${muhur ? t('Öğrendin, cevabına yeniden bakabilirsin') : yarim ? t('Kaldığın yerden sürdür') : t('Soruyu aç ve çalışmaya başla')}`"
      @pointerenter="icerikAl(id).catch(() => null)"
      @click="git(`/soru/${id}`)"
    >
      <span class="dag-karo"><Svg :kod="daglar(q.zorluk)" />{{ ZORLUK[q.zorluk] }}</span>
      <span class="sk-metin">
        <b>{{ q.baslik }}</b>
        <small>
          <span v-if="!konusuz" class="kn sk-konu" :style="{ '--h': konuAcisi(q.konu) }"
            ><Svg :kod="amblem(q.konu)" />{{ KONU[q.konu] }}</span
          >
          <span>{{ t('{0} dk', q.dakika) }}</span>
          <span v-if="ONEM[q.onem]" :class="`onem-${q.onem}`">{{ ONEM[q.onem] }}</span>
        </small>
      </span>
      <Svg v-if="muhur" class="sk-muhur" :kod="muhurSvg(dar ? 34 : 46, -10, muhur)" />
      <span v-else class="sk-git">{{ yarim ? t('Sürdür') : t('Çalış') }}<Simge ad="ok" /></span>
    </button>
    <button
      v-if="!dar || cikar"
      type="button"
      class="ekle"
      :aria-pressed="listede"
      :aria-label="`${listede ? t('Listeden çıkar') : t('Listeye ekle')}: ${q.baslik}`"
      :title="listede ? t('Listemden çıkar') : t('Listeme ekle')"
      @click="listeyeKoy(id)"
    >
      <Simge :ad="listede ? 'tik' : 'arti'" />
    </button>
  </div>
</template>
