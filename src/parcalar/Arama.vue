<script setup lang="ts">
import { DIL, t } from '@/alan/dil'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { SIMGE } from '@/alan/simgeler'
import { KONU, KONULAR, SORULAR } from '@/alan/sorular'
import { UYGULAMALAR } from '@/alan/uygulamalar'
import { useKayit } from '@/durum/kayit'
import { git, kapat } from '@/durum/komutlar'
import { os } from '@/durum/os'
import Simge from './Simge.vue'
import Svg from './Svg.vue'
interface Sonuc {
  ad: string
  simge: string
  yan?: string
  is: () => void
}
const s = useKayit()
const d = ref<HTMLDialogElement>()
const metin = ref('')
const no = ref(0)
const kucuk = (x: string) => x.toLocaleLowerCase(DIL)
const SABIT: Sonuc[] = [
  ...UYGULAMALAR.map((u) => ({ ad: u.ad, simge: SIMGE[u.id](), is: () => git(u.yol) })),
  ...(
    [
      [t('Koyu görünüm'), () => s.tercih({ gorunum: 'koyu' })],
      [t('Açık görünüm'), () => s.tercih({ gorunum: 'acik' })],
      [t('Renk ve yüzey'), () => git('/ayarlar/gorunum')],
      [t('Eşitleme kodu'), () => git('/ayarlar/kimlik')],
      [t('Temrin’i kapat'), kapat],
    ] as [string, () => void][]
  ).map(([ad, is]) => ({ ad, is, simge: SIMGE.ayar() })),
]
const sonuclar = computed((): Sonuc[] => {
  const a = kucuk(metin.value.trim())
  if (!a) return SABIT.slice(0, 7)
  return [
    ...SABIT.filter((x) => kucuk(x.ad).includes(a)).slice(0, 4),
    ...KONULAR.filter((k) => kucuk(KONU[k]!).includes(a)).map((k) => ({
      ad: t('{0} kitabı', KONU[k]),
      simge: SIMGE.kitap(),
      is: () => git(`/kitaplik/${k}`),
    })),
    ...SORULAR.filter((q) => kucuk(`${q.baslik} ${q.etiket}`).includes(a))
      .slice(0, 8)
      .map((q) => ({ ad: q.baslik, yan: KONU[q.konu], simge: SIMGE.calis(), is: () => git(`/soru/${q.id}`) })),
  ]
})
watch(metin, () => (no.value = 0))
const kapa = () => (os.arama = false)
function sec(x?: Sonuc) {
  if (!x) return
  kapa()
  x.is()
}
async function gez(y: number) {
  no.value = (no.value + y + sonuclar.value.length) % (sonuclar.value.length || 1)
  await nextTick()
  d.value?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
}
onMounted(() => d.value?.showModal())
</script>
<template>
  <dialog ref="d" class="arama" :aria-label="t('Arama')" @cancel.prevent="kapa" @click.self="kapa">
    <label
      ><Simge ad="ara" /><input
        v-model="metin"
        type="text"
        role="combobox"
        aria-expanded="true"
        aria-controls="a-liste"
        :aria-label="t('Ara')"
        :placeholder="t('Soru, uygulama ya da ayar')"
        autocomplete="off"
        @keydown.down.prevent="gez(1)"
        @keydown.up.prevent="gez(-1)"
        @keydown.enter.prevent="sec(sonuclar[no])"
    /></label>
    <ul id="a-liste" role="listbox" :aria-label="t('Sonuçlar')">
      <li v-for="(x, i) in sonuclar" :key="x.ad + i" role="option" :aria-selected="i === no" @click="sec(x)" @mousemove="no = i">
        <Svg :kod="x.simge" /><span>{{ x.ad }}</span
        ><small>{{ x.yan }}</small>
      </li>
    </ul>
    <p v-if="!sonuclar.length">{{ t('Sonuç yok') }}</p>
  </dialog>
</template>
