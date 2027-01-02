<script setup lang="ts">
import { t } from '@/alan/dil'
import { computed, nextTick, ref } from 'vue'
import { ORNEK, renklendir, tamamla, TUSLAR } from '@/alan/kod'
import { useKayit } from '@/durum/kayit'
const p = defineProps<{ id: string }>()
const s = useKayit()
const alan = ref<HTMLTextAreaElement>()
const gecici = ref(t('React'))
const dil = computed(() => s.k.kodlar[p.id]?.d ?? gecici.value)
const metin = computed(() => s.k.kodlar[p.id]?.k[dil.value] ?? ORNEK[dil.value] ?? '')
async function koy(m: string, i: number) {
  s.kodYaz(p.id, dil.value, m)
  await nextTick()
  const t = alan.value!
  t.value = m
  t.focus()
  t.setSelectionRange(i, i)
}
function yaz(e: Event) {
  const t = e.target as HTMLTextAreaElement
  const tek = t.value.length === metin.value.length + 1 && !(e as InputEvent).isComposing
  const r = tek ? tamamla(dil.value, t.value, t.selectionStart) : { metin: t.value, imlec: t.selectionStart }
  void koy(r.metin, r.imlec)
}
function ekle(x: string) {
  const t = alan.value!
  const i = t.selectionStart
  const r = tamamla(dil.value, t.value.slice(0, i) + x + t.value.slice(t.selectionEnd), i + x.length)
  void koy(r.metin, r.imlec)
}
function dilSec(d: string) {
  gecici.value = d
  if (s.k.kodlar[p.id]) s.kodYaz(p.id, d, s.k.kodlar[p.id]?.k[d] ?? ORNEK[d] ?? '')
}
</script>
<template>
  <div class="panel kod-panel">
    <div class="diller" role="group" :aria-label="t('Dil')">
      <button
        v-for="(_, d) in ORNEK"
        :key="d"
        type="button"
        :title="t('{0} ile yaz', d)"
        :aria-pressed="d === dil"
        @click="dilSec(String(d))"
      >
        {{ d }}
      </button>
    </div>
    <div class="kod-alani">
      <pre aria-hidden="true" v-html="renklendir(metin)" />
      <textarea ref="alan" :value="metin" :aria-label="t('Kod')" spellcheck="false" autocapitalize="off" autocomplete="off" @input="yaz" />
    </div>
    <div class="tuslar">
      <button v-for="x in TUSLAR[dil]" :key="x" type="button" :title="t('İmlecin yerine ekle')" @mousedown.prevent @click="ekle(x)">
        {{ x }}
      </button>
    </div>
  </div>
</template>
