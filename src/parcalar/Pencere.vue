<script setup lang="ts">
import { t } from '@/alan/dil'
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import type { UygulamaId } from '@/alan/simgeler'
import { TEKNIK, uygulama } from '@/alan/uygulamalar'
import { useKayit } from '@/durum/kayit'
import { masayaDon, teknikKapat } from '@/durum/komutlar'
import { soru } from '@/alan/sorular'
import { os } from '@/durum/os'
import { useIz } from '@/durum/iz'
import YerCubugu from './YerCubugu.vue'

const p = defineProps<{ id: UygulamaId }>()
const s = useKayit()
const { iz, ust, geri, ileri, ileriVar } = useIz()
const kok = ref<HTMLElement>()
/** yalnızca telefonda: geniş ekranda şerit hep açıktır */
const teknikAcik = ref(false)
const rota = useRoute()
/** Açık sorunun zorluğu pencereyi hafifçe boyar */
const zorluk = computed(() => (p.id === 'calis' ? soru(String(rota.params.id))?.zorluk : undefined))
const teknik = computed(() => (s.k.tercih.teknik ? TEKNIK[p.id] : undefined))
const yer = ref({ x: 0, y: 0 })
const genis = () => innerWidth > 860
function tasi(e: PointerEvent) {
  if ((e.target as Element).closest('button') || !genis() || os.tamEkran || e.button) return
  const h = e.currentTarget as HTMLElement
  const bas = { x: yer.value.x - e.clientX, y: yer.value.y - e.clientY }
  h.setPointerCapture(e.pointerId)
  const git = (m: PointerEvent) => {
    const sx = innerWidth - 120
    yer.value = { x: Math.max(-sx, Math.min(sx, bas.x + m.clientX)), y: Math.max(-8, Math.min(innerHeight - 160, bas.y + m.clientY)) }
  }
  h.addEventListener('pointermove', git)
  const bit = () => h.removeEventListener('pointermove', git)
  h.addEventListener('pointerup', bit, { once: true })
  h.addEventListener('pointercancel', bit, { once: true })
}
onMounted(() => {
  const g = kok.value?.querySelector<HTMLElement>('.govde')
  g?.focus({ preventScroll: true })
  if (os.kaydir) g?.scrollTo(0, os.kaydir)
  os.kaydir = null
})
</script>
<template>
  <section
    ref="kok"
    class="pencere"
    :class="zorluk && `zorluklu z-${zorluk}`"
    :aria-label="uygulama(id).ad"
    :style="os.tamEkran ? undefined : { translate: `${yer.x}px ${yer.y}px` }"
  >
    <header :class="{ derin: iz.length > 2 }" @pointerdown="tasi" @dblclick="genis() && (os.tamEkran = !os.tamEkran)">
      <div class="isiklar">
        <button type="button" :aria-label="t('Pencereyi kapat')" :title="t('Kapat')" @click="masayaDon()">
          <svg viewBox="0 0 10 10"><path d="M2.500 2.500l5 5M7.500 2.500l-5 5" /></svg>
        </button>
        <button type="button" :aria-label="t('Dock’a küçült')" :title="t('Küçült')" @click="masayaDon(true)">
          <svg viewBox="0 0 10 10"><path d="M2 5h6" /></svg>
        </button>
        <button type="button" :aria-label="t('Tam ekran')" :title="t('Tam ekran')" @click="os.tamEkran = !os.tamEkran">
          <svg viewBox="0 0 10 10"><path d="M5 2v6M2 5h6" /></svg>
        </button>
      </div>
      <div class="gezinti">
        <button type="button" class="geri" :aria-label="t('Geri dön: {0}', ust.ad)" :title="t('Geri dön: {0}', ust.ad)" @click="geri">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 5.500L8 12l6.500 6.500" /></svg><span>{{ ust.ad }}</span>
        </button>
        <button type="button" class="ileri" :aria-label="t('İleri')" :title="t('İleri')" :disabled="!ileriVar" @click="ileri">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.500 5.500L16 12l-6.500 6.500" /></svg>
        </button>
      </div>
      <b>{{ uygulama(id).ad }}</b>
      <button
        v-if="teknik"
        type="button"
        class="bilgi genis-bilgi"
        :aria-label="t('Nasıl çalışıyor bölümünü kapat')"
        :title="t('Nasıl çalışıyor bölümünü kapat')"
        @click="teknikKapat"
      >
        i
      </button>
      <button
        v-if="teknik"
        type="button"
        class="bilgi tel-bilgi"
        :aria-label="t('Nasıl çalışıyor?')"
        :aria-expanded="teknikAcik"
        @click="teknikAcik = !teknikAcik"
      >
        i
      </button>
    </header>
    <div class="govde" tabindex="-1"><slot /></div>
    <aside v-if="teknik" class="teknik" :class="{ acik: teknikAcik }">
      <b>{{ t('Nasıl çalışıyor?') }}</b>
      <ul>
        <li v-for="(m, i) in teknik" :key="i">
          <small>{{ [t('Hazır gelen'), t('Cihazında'), t('Neden')][i] }}</small>{{ m }}
        </li>
      </ul>
      <button type="button" :aria-label="t('Kapat')" @click="teknikKapat">×</button>
    </aside>
    <footer v-if="id === 'ayar'" class="kunye">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="2" y="2" width="60" height="60" rx="14" fill="#c8342a" />
        <rect x="9" y="9" width="46" height="46" rx="8" fill="none" stroke="#f7f3ec" stroke-width="3" />
        <text x="32" y="44" text-anchor="middle" font-family="Georgia,serif" font-size="32" font-weight="700" fill="#f7f3ec">R</text>
      </svg>
      <span
        ><small>{{ t('Tasarlayan ve geliştiren') }}</small
        ><b>Ramazan Doğan</b></span
      >
      <nav :aria-label="t('Künye')">
        <a href="https://ramazandogna.com">ramazandogna.com</a
        ><a href="https://github.com/ramazandogna/technical-prepararion-pro-handbook">{{ t('Kaynak kodu') }}</a>
      </nav>
    </footer>
    <YerCubugu />
  </section>
</template>
