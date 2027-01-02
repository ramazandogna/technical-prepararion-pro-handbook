<script setup lang="ts">
/** Nottaki renkli etiket: soru @, bölüm #, sosyal hesap kendi renginde / ile başlar */
import { computed } from 'vue'
import { t } from '@/alan/dil'
import { etiketYolu, SOSYAL, sosyalMi, YERLER, type DefterEtiketi } from '@/alan/defter'
import { soru } from '@/alan/sorular'
import { git } from '@/durum/komutlar'
import { os } from '@/durum/os'
import Simge from './Simge.vue'
const p = defineProps<{ e: DefterEtiketi; /** yazarken: bağlantı değil, yalnızca görünüm */ duz?: boolean }>()
const ag = computed(() => (sosyalMi(p.e.t) ? p.e.t : null))
const ad = computed(() => (p.e.t === 'soru' ? `@${soru(p.e.d)!.baslik}` : p.e.t === 'yer' ? `#${YERLER[p.e.d]![0]}` : `/${p.e.d}`))
function ac() {
  os.defter = false
  git(etiketYolu(p.e))
}
</script>
<template>
  <a
    v-if="ag && !duz"
    class="de"
    :style="{ '--ag': SOSYAL[ag][2] }"
    :href="etiketYolu(e)"
    target="_blank"
    rel="noopener noreferrer nofollow ugc"
    :title="`${SOSYAL[ag][0]}\n${e.d}`"
    ><Simge :ad="ag" />{{ ad }}</a
  >
  <button
    v-else-if="!duz"
    type="button"
    class="de"
    :class="`de-${e.t}`"
    :title="e.t === 'soru' ? soru(e.d)!.baslik : t('Bölüme git')"
    @click="ac"
  >
    {{ ad }}
  </button>
  <span v-else class="de" :class="`de-${e.t}`" :style="ag ? { '--ag': SOSYAL[ag][2] } : undefined"
    ><Simge v-if="ag" :ad="ag" />{{ ad }}</span
  >
</template>
