<script setup lang="ts">
defineProps<{ acik: boolean; baslik: string; metin: string }>()
defineEmits<{ degis: [] }>()
</script>
<template>
  <button type="button" class="anahtar" role="switch" :aria-checked="acik" @click="$emit('degis')">
    <span
      ><b>{{ baslik }}</b
      ><small>{{ metin }}</small></span
    ><i />
  </button>
</template>
