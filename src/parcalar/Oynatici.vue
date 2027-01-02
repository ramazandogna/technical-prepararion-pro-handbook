<script setup lang="ts">
/** YouTube'un oynatıcısı. Video gösterilir ama fareyi almaz: imleç bizim kalır, yanlışlıkla sarılmaz. */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { oynaticiBirak, oynaticiKur } from '@/durum/muzik'
const yuva = ref<HTMLElement>()
onMounted(() => {
  // YouTube bu elemanın yerine iframe koyar, Vue ona dokunmaz
  const e = document.createElement('div')
  yuva.value!.append(e)
  void oynaticiKur(e)
})
onBeforeUnmount(oynaticiBirak)
</script>
<template><div ref="yuva" class="mp-oynatici" /></template>
