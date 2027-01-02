<script setup lang="ts">
/** Çentikten açılan müzik paneli: bağlantı ekle, çal, sıraya diz */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { t } from '@/alan/dil'
import { calDurdur, muzik, muzikKapat, onceki, parcaAdi, parcaCal, parcaEkle, parcaSil, sesAyarla, sonraki } from '@/durum/muzik'
import Simge from './Simge.vue'
const kok = ref<HTMLElement>()
const giris = ref<HTMLInputElement>()
const adres = ref('')
const hata = ref(false)
function ekle() {
  if (!adres.value.trim()) return
  hata.value = !parcaEkle(adres.value)
  if (!hata.value) adres.value = ''
}
const kapa = () => (muzik.panel = false)
const disari = (e: PointerEvent) => {
  const h = e.target as Element
  if (!kok.value?.contains(h) && !h.closest?.('.ce-govde, .muzik-pencere, [data-muzik]')) kapa()
}
const esc = (e: KeyboardEvent) => e.key === 'Escape' && kapa()
onMounted(() => {
  addEventListener('pointerdown', disari)
  addEventListener('keydown', esc)
  if (!muzik.sira.length) giris.value?.focus({ preventScroll: true })
})
onBeforeUnmount(() => {
  removeEventListener('pointerdown', disari)
  removeEventListener('keydown', esc)
})
</script>
<template>
  <section ref="kok" class="muzik-paneli ce-kutu" :aria-label="t('Müzik')">
    <div v-if="muzik.sira.length" class="mz-ust">
      <p>
        <b>{{ muzik.simdi || parcaAdi(muzik.sira[muzik.no]) }}</b><small>{{
          t('{0} / {1} sırada', muzik.no + 1, muzik.sira.length)
        }}</small>
      </p>
      <div class="mz-dugmeler">
        <button type="button" :aria-label="t('Önceki')" :title="t('Önceki')" :disabled="!muzik.no" @click="onceki">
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
        <button type="button" :aria-label="t('Sonraki')" :title="t('Sonraki')" @click="sonraki"><Simge ad="ileriSar" /></button>
      </div>
      <label class="mz-ses"
        >{{ t('Ses')
        }}<input type="range" min="0" max="100" :value="muzik.ses" @input="sesAyarla(Number(($event.target as HTMLInputElement).value))"
      /></label>
      <button v-if="muzik.acik" type="button" class="mz-kapat" @click="muzikKapat">{{ t('Müziği kapat') }}</button>
    </div>
    <div v-else class="mz-bos">
      <b>{{ t('Çalışırken müzik') }}</b><small>{{
        t('Bir YouTube videosu ya da çalma listesi yapıştır. Küçük bir pencerede çalar, buradan yönetirsin.')
      }}</small>
    </div>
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
      /><button type="submit">{{ t('Ekle') }}</button>
    </form>
    <p v-if="hata" class="mz-hata" role="alert">{{ t('Bu bir YouTube videosu ya da çalma listesi bağlantısı değil.') }}</p>
    <ol v-if="muzik.sira.length" class="mz-sira" :aria-label="t('Sıra')">
      <li v-for="(p, i) in muzik.sira" :key="p.id + i" :class="{ simdi: i === muzik.no }">
        <button type="button" @click="parcaCal(i)">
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
      </li>
    </ol>
  </section>
</template>
