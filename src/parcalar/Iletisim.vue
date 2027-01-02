<script setup lang="ts">
import { t } from '@/alan/dil'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { isaret } from '@/alan/simgeler'
import { os, type Iletisim, type Secim } from '@/durum/os'
import Dugme from './Dugme.vue'
import Svg from './Svg.vue'
const p = defineProps<{ i: Iletisim }>()
const d = ref<HTMLDialogElement>()
const kalan = ref(p.i.geriSayim?.saniye ?? 0)
let z: ReturnType<typeof setInterval> | undefined
function bitir(s?: Pick<Secim, 'is'>) {
  clearInterval(z)
  os.iletisim = null
  s?.is?.()
}
onMounted(() => {
  d.value?.showModal()
  if (p.i.geriSayim) z = setInterval(() => --kalan.value < 1 && bitir(p.i.geriSayim), 1000)
})
onBeforeUnmount(() => clearInterval(z))
</script>
<template>
  <dialog ref="d" class="iletisim" aria-labelledby="i-baslik" @cancel.prevent="bitir()">
    <Svg :kod="isaret(48)" />
    <h2 id="i-baslik">{{ i.baslik }}</h2>
    <p>{{ i.metin }}</p>
    <small v-if="i.geriSayim">{{ t('{0} saniye sonra kendiliğinden kapanır.', kalan) }}</small>
    <div>
      <Dugme v-for="s in i.secimler" :key="s.ad" :tur="s.tur" @click="bitir(s)">{{ s.ad }}</Dugme>
    </div>
  </dialog>
</template>
