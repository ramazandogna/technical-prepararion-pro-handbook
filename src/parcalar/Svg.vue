<script setup lang="ts">
/** Yalnızca uygulamanın kendi ürettiği SVG metni için */
defineProps<{ kod: string }>()
</script>
<template><span class="svg" v-html="kod" /></template>
