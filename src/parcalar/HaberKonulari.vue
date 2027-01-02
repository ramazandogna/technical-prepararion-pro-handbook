<script setup lang="ts">
/** Haberin konuları, her biri kendi renginde rozet */
import { HABER_KONU, type HaberKonu } from '@/durum/haber'
defineProps<{ konu: HaberKonu[] }>()
</script>
<template>
  <i v-for="k in konu" :key="k" class="hk" :class="`hk-${k}`">{{ HABER_KONU[k] }}</i>
</template>
