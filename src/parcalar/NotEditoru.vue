<script setup lang="ts">
import { t } from '@/alan/dil'
import { onMounted, ref, watch } from 'vue'
import { RENKLER, type Renk } from '@/alan/temizle'
import { useKayit } from '@/durum/kayit'
import { bildir } from '@/durum/os'
const p = defineProps<{ id: string }>()
const s = useKayit()
const alan = ref<HTMLElement>()
const AD: Record<Renk, string> = { warning: t('sarı'), positive: t('yeşil'), negative: t('kırmızı'), primary: t('mavi') }
let yazilan = ''
function doldur() {
  const h = s.k.notlar[p.id]?.h ?? ''
  // Kendi yazdığımız geri gelince imleç başa dönmesin
  if (alan.value && h !== yazilan) alan.value.innerHTML = yazilan = h
}
onMounted(doldur)
watch(() => [p.id, s.k.notlar[p.id]?.h], doldur)
function kaydet() {
  const a = alan.value!
  yazilan = a.textContent?.trim() ? a.innerHTML : ''
  s.notYaz(p.id, yazilan)
}
function bicim(k: string) {
  if (!alan.value?.contains(getSelection()?.anchorNode ?? null)) alan.value?.focus()
  document.execCommand(k)
  kaydet()
}
function vurgula(r: Renk) {
  const secim = getSelection()
  if (!secim?.rangeCount || secim.isCollapsed || !alan.value?.contains(secim.anchorNode)) return bildir(t('Önce vurgulanacak yazıyı seç'))
  const a = secim.getRangeAt(0)
  const n = a.commonAncestorContainer
  const var_ = (n instanceof Element ? n : n.parentElement)?.closest('mark')
  if (var_ && alan.value.contains(var_)) {
    if (var_.dataset.renk === r) var_.replaceWith(...var_.childNodes)
    else var_.dataset.renk = r
  } else {
    const m = document.createElement('mark')
    m.dataset.renk = r
    m.append(a.extractContents())
    m.querySelectorAll('mark').forEach((x) => x.replaceWith(...x.childNodes))
    a.insertNode(m)
  }
  kaydet()
}
const yapistir = (e: ClipboardEvent) => document.execCommand('insertText', false, e.clipboardData?.getData('text/plain') ?? '')
</script>
<template>
  <div class="panel">
    <div class="arac-cubugu" @mousedown.prevent>
      <button type="button" :aria-label="t('Kalın')" :title="t('Kalın')" @click="bicim('bold')">
        <strong>{{ t('K') }}</strong>
      </button>
      <button type="button" :aria-label="t('Altı çizili')" :title="t('Altı çizili')" @click="bicim('underline')">
        <u>{{ t('A') }}</u>
      </button>
      <button type="button" :aria-label="t('Liste')" :title="t('Liste')" @click="bicim('insertUnorderedList')">•≡</button>
      <i class="ayrac" />
      <button
        v-for="r in RENKLER"
        :key="r"
        type="button"
        class="renk"
        :data-renk="r"
        :aria-label="t('Vurgula, {0}', AD[r])"
        :title="t('Vurgula, {0}', AD[r])"
        @click="vurgula(r)"
      >
        <i />
      </button>
    </div>
    <div
      ref="alan"
      class="not"
      contenteditable="true"
      role="textbox"
      aria-multiline="true"
      :aria-label="t('Notun')"
      :data-bos="t('Cevabını kendi cümlelerinle yaz. Seç, sonra vurgula.')"
      @input="kaydet"
      @paste.prevent="yapistir"
    />
  </div>
</template>
