<script setup lang="ts">
/**
 * Masaüstündeki haber bülteni. Başlık siteye götürmez, ayrıntısını balonda açar:
 * masaüstünde yanlışlıkla uygulamadan çıkılmasın diye haberin kendisi yalnızca Haberler penceresinden açılır.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { t } from '@/alan/dil'
import { haber, neZaman, oneCikan } from '@/durum/haber'
import { git } from '@/durum/komutlar'
import HaberKonulari from './HaberKonulari.vue'
const liste = computed(() => oneCikan(haber.liste))
const acik = ref('')
const kok = ref<HTMLElement>()
const disari = (e: PointerEvent) => !(e.target as Element).closest?.('.bulten li.acik') && (acik.value = '')
function esc(e: KeyboardEvent) {
  if (e.key !== 'Escape' || !acik.value) return
  acik.value = ''
  kok.value?.querySelector<HTMLElement>('[aria-expanded=true]')?.focus()
}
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
  <section ref="kok" class="bulten" :aria-label="t('Haberler')">
    <h2>{{ t('Haberler') }}</h2>
    <ul v-if="liste.length">
      <li v-for="h in liste" :key="h.adres" :class="{ acik: acik === h.adres }">
        <button
          type="button"
          :aria-expanded="acik === h.adres"
          :title="t('Ayrıntısını gör')"
          @click="acik = acik === h.adres ? '' : h.adres"
        >
          <span>{{ h.baslik }}</span>
        </button>
        <Transition name="balon">
          <div v-if="acik === h.adres" class="bulten-balon" role="status">
            <b>{{ h.baslik }}</b>
            <p v-if="h.ozet">{{ h.ozet }}</p>
            <p v-if="h.asil" class="soluk">{{ t('Özgün başlık: {0}', h.asil) }}</p>
            <small><HaberKonulari :konu="h.konu" />{{ h.kaynak }}, {{ neZaman(h.tarih) }}</small>
            <button type="button" class="bag" :title="t('Haberler penceresini aç')" @click="git('/haberler')">
              {{ t('Haberlerde oku') }}
            </button>
          </div>
        </Transition>
      </li>
    </ul>
    <p v-else>{{ haber.durum === 'hata' ? t('Şu an alınamadı.') : t('Yazılım gündemi iniyor.') }}</p>
    <button type="button" class="bulten-devam" :title="t('Haberleri aç')" @click="git('/haberler')">{{ t('Devamını gör') }}</button>
  </section>
</template>
