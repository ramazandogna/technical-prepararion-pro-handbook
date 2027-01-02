<script setup lang="ts">
import { t } from '@/alan/dil'
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { alev, isaret } from '@/alan/simgeler'
import { UYGULAMALAR, uygulama } from '@/alan/uygulamalar'
import { AY_KISA, GUN_KISA, saat } from '@/alan/zaman'
import { simdi, useGorunum } from '@/durum/gorunum'
import { useKayit } from '@/durum/kayit'
import { devamEt, duraklat, git, kapat, kurulumuAc, listeyleCalis, teknikKapat } from '@/durum/komutlar'
import { os } from '@/durum/os'
import { rehberDegis } from '@/durum/rehber'
import SeriKart from './SeriKart.vue'
import Simge from './Simge.vue'
import Svg from './Svg.vue'

interface Oge {
  ad: string
  is: () => void
  secili?: boolean
  kapali?: boolean
}
const s = useKayit()
const rota = useRoute()
const { koyu } = useGorunum()
const kok = ref<HTMLElement>()
const sol = ref(0)
const id = computed(() => rota.meta.uygulama ?? 'masa')
const ter = computed(() => s.k.tercih)
const MENULER = computed((): Record<string, (Oge | null)[]> => ({
  temrin: [
    { ad: t('Temrin hakkında'), is: () => git('/ayarlar/hakkinda') },
    null,
    { ad: t('Ayarlar'), is: () => git('/ayarlar') },
    { ad: t('Eşitleme'), is: () => git('/ayarlar/kimlik') },
    { ad: t('Öğretici'), is: rehberDegis, secili: os.rehber !== null },
    { ad: t('Kurulumu yeniden aç'), is: kurulumuAc },
    null,
    { ad: t('Temrin’i kapat'), is: kapat },
  ],
  git: UYGULAMALAR.map((u) => ({ ad: u.ad, is: () => git(u.yol), secili: u.id === id.value })),
  yol: [
    { ad: ter.value.durdu ? t('Yola dön') : t('Devam et'), is: devamEt },
    { ad: t('Duraklat'), is: duraklat, kapali: ter.value.durdu || ter.value.serbest || !ter.value.aktif },
    null,
    { ad: t('Kendim seçeyim'), is: listeyleCalis, secili: ter.value.serbest },
    { ad: t('Yolları aç'), is: () => git('/yollar') },
  ],
  gorunum: [
    { ad: t('Açık'), is: () => s.tercih({ gorunum: 'acik' }), secili: !koyu.value },
    { ad: t('Koyu'), is: () => s.tercih({ gorunum: 'koyu' }), secili: koyu.value },
    null,
    { ad: t('Tam ekran pencere'), is: () => (os.tamEkran = !os.tamEkran), secili: os.tamEkran, kapali: id.value === 'masa' },
    { ad: t('Nasıl çalışıyor?'), is: () => (ter.value.teknik ? teknikKapat() : s.tercih({ teknik: true })), secili: ter.value.teknik },
    null,
    { ad: t('Renk ve yüzey'), is: () => git('/ayarlar/gorunum') },
  ],
}))
async function ac(e: Event, m: string, dokun = true) {
  if (os.menu === m) return dokun ? (os.menu = null) : undefined
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  sol.value = m === 'seri' ? Math.max(8, Math.min(r.left - 120, innerWidth - 312)) : Math.max(8, r.left)
  os.menu = m
  await nextTick()
  kok.value?.querySelector<HTMLElement>('.menu button')?.focus({ preventScroll: true })
}
const uzerinden = (e: Event, m: string) => os.menu && os.menu !== 'seri' && ac(e, m, false)
function sec(o: Oge) {
  os.menu = null
  o.is()
}
function tus(e: KeyboardEvent) {
  const l = [...(kok.value?.querySelectorAll<HTMLElement>('.menu button:not(:disabled)') ?? [])]
  if (!l.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return
  e.preventDefault()
  l[(l.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length]?.focus()
}
const disari = (e: PointerEvent) => !kok.value?.contains(e.target as Node) && (os.menu = null)
const esc = (e: KeyboardEvent) => e.key === 'Escape' && (os.menu = null)
onMounted(() => {
  addEventListener('pointerdown', disari)
  addEventListener('keydown', esc)
})
onBeforeUnmount(() => {
  removeEventListener('pointerdown', disari)
  removeEventListener('keydown', esc)
})
</script>
<template>
  <div ref="kok" class="cubuk" @keydown="tus">
    <button
      type="button"
      class="c-logo"
      :title="t('Temrin menüsü')"
      aria-haspopup="menu"
      :aria-expanded="os.menu === 'temrin'"
      :aria-label="t('Temrin menüsü')"
      @click="ac($event, 'temrin')"
      @mouseenter="uzerinden($event, 'temrin')"
    >
      <Svg :kod="isaret(20)" />
    </button>
    <b>{{ id === 'masa' ? t('Temrin') : uygulama(id).ad }}</b>
    <button
      v-for="[m, a] in [
        ['git', t('Git')],
        ['yol', t('Yol')],
        ['gorunum', t('Görünüm')],
      ] as const"
      :key="m"
      type="button"
      class="c-menu"
      aria-haspopup="menu"
      :aria-expanded="os.menu === m"
      @click="ac($event, m)"
      @mouseenter="uzerinden($event, m)"
    >
      {{ a }}
    </button>
    <span class="bosluk" />
    <button
      :key="os.parla"
      type="button"
      class="c-seri"
      :title="t('Serin, her gün bir mühür')"
      :class="{ parla: os.parla }"
      :aria-label="t('Seri, {0} gün', s.seri)"
      :aria-expanded="os.menu === 'seri'"
      @click="ac($event, 'seri')"
    >
      <Svg :kod="alev(17)" :class="{ sonuk: !s.seri }" />{{ s.seri }}
    </button>
    <button type="button" :aria-label="t('Ara')" :title="t('Ara (⌘K)')" @click="os.arama = true"><Simge ad="ara" /></button>
    <button type="button" class="c-saat" :title="t('Geçmişi aç')" @click="git('/gecmis')">
      <span>{{ simdi.getDate() }} {{ AY_KISA[simdi.getMonth()] }} {{ GUN_KISA[(simdi.getDay() + 6) % 7] }}</span
      ><time>{{ saat(simdi) }}</time>
    </button>
    <div v-if="os.menu === 'seri'" class="menu menu-seri" :style="{ left: `${sol}px` }"><SeriKart /></div>
    <div v-else-if="os.menu" class="menu" role="menu" :style="{ left: `${sol}px` }">
      <template v-for="(o, i) in MENULER[os.menu]" :key="i">
        <hr v-if="!o" />
        <button v-else type="button" role="menuitem" :disabled="o.kapali" @click="sec(o)">
          <i>{{ o.secili ? '✓' : '' }}</i>{{ o.ad }}
        </button>
      </template>
    </div>
  </div>
</template>
