<script setup lang="ts">
import { t } from '@/alan/dil'
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { cizimOku, cizimYaz, type Cizgi } from '@/durum/cizim'
import { useGorunum } from '@/durum/gorunum'
import { bildir } from '@/durum/os'
import Simge from './Simge.vue'
const p = defineProps<{ id: string }>()
const { koyu } = useGorunum()
const tahta = ref<HTMLCanvasElement>()
const cizgiler = shallowRef<Cizgi[]>([])
let suren: Cizgi | null = null
let kalem = false
let izle: ResizeObserver | undefined
function parca(x: CanvasRenderingContext2D, c: Cizgi, i: number, w: number) {
  const a = c[Math.max(0, i - 1)]!
  const b = c[i]!
  x.lineWidth = Math.max(0.8, b[2] * 6) * devicePixelRatio
  x.beginPath()
  x.moveTo(a[0] * w, a[1] * w)
  x.lineTo(b[0] * w + 0.01, b[1] * w)
  x.stroke()
}
function kalemUcu() {
  const t = tahta.value!
  const x = t.getContext('2d')!
  x.strokeStyle = getComputedStyle(t).color
  x.lineCap = 'round'
  return x
}
function ciz() {
  const t = tahta.value
  if (!t?.clientWidth) return
  t.width = t.clientWidth * devicePixelRatio
  t.height = t.clientHeight * devicePixelRatio
  const x = kalemUcu()
  for (const c of cizgiler.value) for (let i = 0; i < c.length; i++) parca(x, c, i, t.width)
}
async function yukle() {
  const id = p.id
  const c = await cizimOku(id)
  if (id !== p.id) return
  cizgiler.value = c
  ciz()
}
async function kaydet(c: Cizgi[]) {
  cizgiler.value = c
  try {
    await cizimYaz(p.id, JSON.parse(JSON.stringify(c)) as Cizgi[])
  } catch {
    bildir(t('Çizim kaydedilemedi'), t('Tarayıcının deposu kapalı ya da dolu.'))
  }
}
function bas(e: PointerEvent) {
  if (e.pointerType === 'pen') kalem = true
  // Kalem kullanılırken avuç içi çizmesin
  if (kalem && e.pointerType === 'touch') return
  tahta.value!.setPointerCapture(e.pointerId)
  suren = []
  surdur(e)
}
function surdur(e: PointerEvent) {
  if (!suren || (kalem && e.pointerType === 'touch')) return
  const t = tahta.value!
  const r = t.getBoundingClientRect()
  const x = kalemUcu()
  const hepsi = e.getCoalescedEvents?.() ?? []
  for (const n of hepsi.length ? hepsi : [e]) {
    const y = (v: number) => Math.round(v * 1e4) / 1e4
    suren.push([y((n.clientX - r.left) / r.width), y((n.clientY - r.top) / r.width), Math.round((n.pressure || 0.5) * 100) / 100])
    parca(x, suren, suren.length - 1, t.width)
  }
}
function birak() {
  if (suren?.length) void kaydet([...cizgiler.value, suren])
  suren = null
}
function geri() {
  void kaydet(cizgiler.value.slice(0, -1))
  ciz()
}
function temizle() {
  const once = cizgiler.value
  void kaydet([])
  ciz()
  bildir(t('Çizim silindi'), '', {
    ad: t('Geri al'),
    is: () => {
      void kaydet(once)
      ciz()
    },
  })
}
onMounted(() => {
  void yukle()
  izle = new ResizeObserver(ciz)
  izle.observe(tahta.value!)
})
onBeforeUnmount(() => izle?.disconnect())
watch(() => p.id, yukle)
watch(koyu, () => requestAnimationFrame(ciz))
</script>
<template>
  <div class="panel">
    <div class="arac-cubugu">
      <b>{{ t('Çizim') }}</b><span class="bosluk" /><button
        type="button"
        :aria-label="t('Son çizgiyi geri al')"
        :title="t('Geri al')"
        :disabled="!cizgiler.length"
        @click="geri"
      >
        <Simge ad="geri" /></button
      ><button type="button" :aria-label="t('Çizimi sil')" :title="t('Sil')" :disabled="!cizgiler.length" @click="temizle">
        <Simge ad="sil" />
      </button>
    </div>
    <canvas
      ref="tahta"
      class="tahta"
      :aria-label="t('Çizim alanı')"
      @pointerdown="bas"
      @pointermove="surdur"
      @pointerup="birak"
      @pointercancel="birak"
    />
  </div>
</template>
