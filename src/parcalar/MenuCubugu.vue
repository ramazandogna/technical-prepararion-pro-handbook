<script setup lang="ts">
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
const t = computed(() => s.k.tercih)
const MENULER = computed((): Record<string, (Oge | null)[]> => ({
  temrin: [
    { ad: 'Temrin hakkında', is: () => git('/ayarlar/hakkinda') },
    null,
    { ad: 'Ayarlar', is: () => git('/ayarlar') },
    { ad: 'Eşitleme', is: () => git('/ayarlar/kimlik') },
    { ad: 'Öğretici', is: rehberDegis, secili: os.rehber !== null },
    { ad: 'Kurulumu yeniden aç', is: kurulumuAc },
    null,
    { ad: 'Temrin’i kapat', is: kapat },
  ],
  git: UYGULAMALAR.map((u) => ({ ad: u.ad, is: () => git(u.yol), secili: u.id === id.value })),
  yol: [
    { ad: t.value.durdu ? 'Yola dön' : 'Devam et', is: devamEt },
    { ad: 'Duraklat', is: duraklat, kapali: t.value.durdu || t.value.serbest || !t.value.aktif },
    null,
    { ad: 'Kendim seçeyim', is: listeyleCalis, secili: t.value.serbest },
    { ad: 'Yolları aç', is: () => git('/yollar') },
  ],
  gorunum: [
    { ad: 'Açık', is: () => s.tercih({ gorunum: 'acik' }), secili: !koyu.value },
    { ad: 'Koyu', is: () => s.tercih({ gorunum: 'koyu' }), secili: koyu.value },
    null,
    { ad: 'Tam ekran pencere', is: () => (os.tamEkran = !os.tamEkran), secili: os.tamEkran, kapali: id.value === 'masa' },
    { ad: 'Nasıl çalışıyor?', is: () => (t.value.teknik ? teknikKapat() : s.tercih({ teknik: true })), secili: t.value.teknik },
    null,
    { ad: 'Renk ve yüzey', is: () => git('/ayarlar/gorunum') },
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
      aria-haspopup="menu"
      :aria-expanded="os.menu === 'temrin'"
      aria-label="Temrin menüsü"
      @click="ac($event, 'temrin')"
      @mouseenter="uzerinden($event, 'temrin')"
    >
      <Svg :kod="isaret(20)" />
    </button>
    <b>{{ id === 'masa' ? 'Temrin' : uygulama(id).ad }}</b>
    <button
      v-for="[m, a] in [
        ['git', 'Git'],
        ['yol', 'Yol'],
        ['gorunum', 'Görünüm'],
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
      :class="{ parla: os.parla }"
      :aria-label="`Seri, ${s.seri} gün`"
      :aria-expanded="os.menu === 'seri'"
      @click="ac($event, 'seri')"
    >
      <Svg :kod="alev(17)" :class="{ sonuk: !s.seri }" />{{ s.seri }}
    </button>
    <button type="button" aria-label="Ara" title="Ara (⌘K)" @click="os.arama = true"><Simge ad="ara" /></button>
    <button type="button" class="c-saat" @click="git('/gecmis')">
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
