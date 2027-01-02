<script setup lang="ts">
/**
 * Müzik penceresi: sağda küçük bir dosya penceresi gibi durur, başlığından taşınır. Kırmızı susturur, sarı köşeye küçültür, yeşil büyütür.
 * Telefonda alttan açılan bir oynatıcıdır, aşağı çekince köşeye iner. Video hep görünür: YouTube gizli çalmaya izin vermez.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { t } from '@/alan/dil'
import {
  calDurdur,
  listedenCal,
  muzik,
  muzikKapat,
  onceki,
  parcaAdi,
  parcaCal,
  parcaEkle,
  parcaSil,
  sesAyarla,
  sonraki,
} from '@/durum/muzik'
import { os } from '@/durum/os'
import Oynatici from './Oynatici.vue'
import Simge from './Simge.vue'
const kok = ref<HTMLElement>()
const giris = ref<HTMLInputElement>()
const adres = ref('')
const hata = ref(false)
const mini = computed(() => muzik.boy === 'mini' && muzik.yuklu)
const parca = computed(() => muzik.sira[muzik.no])
const ad = computed(() => muzik.simdi || parcaAdi(parca.value))
const kapakta = computed(() => (parca.value?.tur === 'video' ? `https://i.ytimg.com/vi/${parca.value.id}/hqdefault.jpg` : ''))
const bosta = computed(() => !muzik.no && !(muzik.liste.length && muzik.listeNo))
const sonda = computed(
  () =>
    muzik.no >= muzik.sira.length - 1 && !(parca.value?.tur === 'liste' && (!muzik.liste.length || muzik.listeNo < muzik.liste.length - 1)),
)
function ekle() {
  if (!adres.value.trim()) return
  hata.value = !parcaEkle(adres.value)
  if (!hata.value) adres.value = ''
}

// Reklamı geçmek ya da YouTube'un sorusunu yanıtlamak için video kısa süre fareye açılır
const dokunulur = ref(false)
let dokunma: ReturnType<typeof setTimeout> | undefined
function videoyaDokun() {
  clearTimeout(dokunma)
  dokunulur.value = !dokunulur.value
  if (dokunulur.value) dokunma = setTimeout(() => (dokunulur.value = false), 15_000)
}

const yer = ref({ x: 0, y: 0 })
const tasiniyor = ref(false)
function tasi(e: PointerEvent) {
  if ((e.target as Element).closest('button')) return
  const h = e.currentTarget as HTMLElement
  const r = kok.value!.getBoundingClientRect()
  const bas = { x: e.clientX, y: e.clientY, kx: yer.value.x, ky: yer.value.y }
  const sayfa = os.dar && !mini.value
  h.setPointerCapture(e.pointerId)
  tasiniyor.value = true
  const git = (m: PointerEvent) => {
    if (sayfa) return (yer.value = { x: 0, y: Math.max(0, m.clientY - bas.y) })
    const dx = Math.max(4 - r.left, Math.min(innerWidth - 4 - r.right, m.clientX - bas.x))
    const dy = Math.max(36 - r.top, Math.min(innerHeight - 4 - r.bottom, m.clientY - bas.y))
    yer.value = { x: bas.kx + dx, y: bas.ky + dy }
  }
  const bit = () => {
    tasiniyor.value = false
    h.removeEventListener('pointermove', git)
    if (!sayfa) return
    if (yer.value.y > 80) kucult()
    sigdir()
  }
  h.addEventListener('pointermove', git)
  h.addEventListener('pointerup', bit, { once: true })
  h.addEventListener('pointercancel', bit, { once: true })
}
const sigdir = () => (yer.value = { x: 0, y: 0 })
/** Çalan bir şey yoksa küçülecek video da yoktur, pencere kapanır */
const kucult = () => (muzik.yuklu ? (muzik.boy = 'mini') : muzikKapat())
watch(() => muzik.boy, sigdir)
/** Uzun listede çalan parça görünür yere gelir */
watch(
  () => [muzik.listeNo, muzik.liste.length, muzik.no],
  () => nextTick(() => kok.value?.querySelector('.mz-sira .simdi')?.scrollIntoView({ block: 'nearest' })),
)
onMounted(() => {
  addEventListener('resize', sigdir)
  if (!muzik.sira.length && !os.dar) giris.value?.focus({ preventScroll: true })
})
onBeforeUnmount(() => {
  clearTimeout(dokunma)
  removeEventListener('resize', sigdir)
})
</script>
<template>
  <section
    ref="kok"
    class="muzik-pencere"
    :class="[mini ? 'mini' : `boy-${muzik.boy}`, { tasiniyor, caliyor: muzik.caliyor }]"
    :aria-label="t('Müzik')"
    :style="{ translate: `${yer.x}px ${yer.y}px` }"
    @keydown.esc="kucult"
  >
    <header @pointerdown="tasi">
      <div class="isiklar">
        <button type="button" :aria-label="t('Müziği kapat')" :title="t('Müziği kapat')" @click="muzikKapat">
          <svg viewBox="0 0 10 10"><path d="M2.500 2.500l5 5M7.500 2.500l-5 5" /></svg>
        </button>
        <button type="button" :aria-label="t('Müziği küçült')" :title="t('Köşeye küçült')" :disabled="mini" @click="kucult">
          <svg viewBox="0 0 10 10"><path d="M2 5h6" /></svg>
        </button>
        <button
          type="button"
          :aria-label="t('Müziği büyüt')"
          :title="muzik.boy === 'orta' && !os.dar ? t('Videoyu büyüt') : t('Sırayı göster')"
          @click="muzik.boy = muzik.boy === 'orta' && !os.dar ? 'genis' : 'orta'"
        >
          <svg viewBox="0 0 10 10"><path d="M5 2v6M2 5h6" /></svg>
        </button>
      </div>
      <b>{{ mini ? ad : t('Müzik') }}</b>
      <button
        v-if="mini"
        type="button"
        class="mp-hizli"
        :aria-label="muzik.caliyor ? t('Durdur') : t('Çal')"
        :title="muzik.caliyor ? t('Durdur') : t('Çal')"
        @click="calDurdur"
      >
        <Simge :ad="muzik.caliyor ? 'duraklat' : 'oynat'" />
      </button>
    </header>

    <div v-if="parca" class="mp-video" :class="{ dokunulur }">
      <Oynatici v-if="muzik.yuklu" />
      <button v-else type="button" class="mp-kapak" :aria-label="t('Çal')" :title="t('Kaldığın parçayı çal')" @click="calDurdur">
        <img v-if="kapakta" :src="kapakta" alt="" /><i class="ce-plak" /><Simge ad="oynat" />
      </button>
    </div>

    <div v-show="!mini" class="mp-ic">
      <template v-if="parca">
        <p class="mz-ust">
          <b>{{ ad }}</b><small>{{
            muzik.liste.length
              ? t('Listede {0} / {1}', muzik.listeNo + 1, muzik.liste.length)
              : t('{0} / {1} sırada', muzik.no + 1, muzik.sira.length)
          }}</small>
        </p>
        <div class="mz-dugmeler">
          <button
            type="button"
            class="mz-dokun"
            :aria-pressed="dokunulur"
            :aria-label="t('Videoya dokun')"
            :title="`${t('Videoya dokun')}\n${t('Reklamı geçmen gerekirse videoyu 15 saniye fareye açar')}`"
            :disabled="!muzik.yuklu"
            @click="videoyaDokun"
          >
            <Simge ad="dokun" />
          </button>
          <button type="button" :aria-label="t('Önceki')" :title="t('Önceki')" :disabled="bosta" @click="onceki">
            <Simge ad="geriSar" />
          </button>
          <button
            type="button"
            class="mz-cal"
            :aria-label="muzik.caliyor ? t('Durdur') : t('Çal')"
            :title="muzik.caliyor ? t('Durdur') : t('Çal')"
            @click="calDurdur"
          >
            <Simge :ad="muzik.caliyor ? 'duraklat' : 'oynat'" />
          </button>
          <button type="button" :aria-label="t('Sonraki')" :title="t('Sonraki')" :disabled="sonda" @click="sonraki">
            <Simge ad="ileriSar" />
          </button>
          <label class="mz-ses" :title="t('Ses düzeyi')"
            ><span class="gizli">{{ t('Ses') }}</span
            ><input
              type="range"
              min="0"
              max="100"
              :value="muzik.ses"
              :style="{ '--o': `${muzik.ses}%` }"
              @input="sesAyarla(Number(($event.target as HTMLInputElement).value))"
          /></label>
        </div>
      </template>
      <div v-else class="mz-bos">
        <i class="ce-plak" />
        <b>{{ t('Çalışırken müzik') }}</b><small>{{
          t('Bir YouTube videosu ya da çalma listesi yapıştır. Başka ekrana geçsen de çalar.')
        }}</small>
      </div>

      <ol v-if="muzik.sira.length" class="mz-sira" :aria-label="t('Sıra')">
        <li v-for="(p, i) in muzik.sira" :key="p.id + i" :class="{ simdi: i === muzik.no && !muzik.liste.length, acik: i === muzik.no }">
          <div>
            <button
              type="button"
              :title="`${parcaAdi(p)}\n${p.tur === 'liste' ? t('Çalma listesini çal') : t('Bu parçayı çal')}`"
              @click="parcaCal(i)"
            >
              <Simge :ad="p.tur === 'liste' ? 'menu' : 'muzik'" /><span>{{ parcaAdi(p) }}</span>
            </button>
            <button
              type="button"
              class="mz-sil"
              :aria-label="t('Sıradan çıkar: {0}', parcaAdi(p))"
              :title="t('Sıradan çıkar')"
              @click="parcaSil(i)"
            >
              <Simge ad="kapat" />
            </button>
          </div>
          <ol v-if="i === muzik.no && muzik.liste.length" class="mz-liste" :aria-label="t('Çalma listesindeki parçalar')">
            <li v-for="(v, n) in muzik.liste" :key="v + n" :class="{ simdi: n === muzik.listeNo }">
              <button type="button" :title="t('Bu parçayı çal')" @click="listedenCal(n)">
                <em>{{ n + 1 }}</em><span>{{ muzik.adlar[v] ?? t('Parça {0}', n + 1) }}</span>
              </button>
            </li>
          </ol>
        </li>
      </ol>
      <form class="mz-ekle" @submit.prevent="ekle">
        <input
          ref="giris"
          v-model="adres"
          type="text"
          inputmode="url"
          autocomplete="off"
          :placeholder="t('YouTube bağlantısı yapıştır')"
          :aria-label="t('YouTube bağlantısı')"
          :aria-invalid="hata"
          @input="hata = false"
        /><button type="submit" :title="t('Sıraya ekle')">{{ t('Ekle') }}</button>
      </form>
      <p v-if="hata" class="mz-hata" role="alert">{{ t('Bu bir YouTube videosu ya da çalma listesi bağlantısı değil.') }}</p>
    </div>
  </section>
</template>
