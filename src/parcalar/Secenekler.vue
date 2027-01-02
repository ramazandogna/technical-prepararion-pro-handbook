<script setup lang="ts" generic="T extends string | number">
defineProps<{ secenekler: readonly (readonly [T, string])[]; secili: T; ad: string }>()
defineEmits<{ sec: [T] }>()
</script>
<template>
  <div class="secenekler" role="group" :aria-label="ad">
    <button
      v-for="[k, a] in secenekler"
      :key="k"
      type="button"
      :title="`${ad}: ${a}`"
      :aria-pressed="k === secili"
      @click="$emit('sec', k)"
    >
      {{ a }}
    </button>
  </div>
</template>
