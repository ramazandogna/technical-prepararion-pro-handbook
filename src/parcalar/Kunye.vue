<script setup lang="ts">
/** Ayarların altı: yapan, kaynak kodu ve öbür uygulamalar */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { t } from '@/alan/dil'
import Simge from './Simge.vue'
const TABAN = import.meta.env.BASE_URL
const PROJELER = [
  ['boncuk', 'Boncuk', t('Ekran ve ses kaydedici'), 'https://boncuk.ramazandogna.com/'],
  ['vokalit', 'Vokalit', t('Sesten üç boyutlu biçim'), 'https://vokalit.ramazandogna.com/'],
  ['hibi', 'Hibi', t('Alışkanlık ve ruh hâli takibi'), 'https://hibi-habit.vercel.app/'],
  ['rei-kit', 'rei-kit', t('Vue tasarım sistemi'), 'https://rei-kit.vercel.app/'],
  ['reinihongo', 'reinihongo', t('Japonca öğrenme uygulaması'), 'https://reinihongo.vercel.app/'],
  ['kakei', 'Kakei', t('Gelir ve gider defteri'), 'https://kakei-money.vercel.app/'],
] as const
const acik = ref(false)
const kok = ref<HTMLElement>()
const disari = (e: PointerEvent) => !kok.value?.contains(e.target as Node) && (acik.value = false)
const esc = (e: KeyboardEvent) => e.key === 'Escape' && (acik.value = false)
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
  <footer class="kunye">
    <a
      class="kunye-yapan"
      href="https://ramazandogna.com"
      target="_blank"
      rel="noopener"
      :title="t('ramazandogna.com adresini yeni sekmede aç')"
    >
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="2" y="2" width="60" height="60" rx="14" fill="#c8342a" />
        <rect x="9" y="9" width="46" height="46" rx="8" fill="none" stroke="#f7f3ec" stroke-width="3" />
        <text x="32" y="44" text-anchor="middle" font-family="Georgia,serif" font-size="32" font-weight="700" fill="#f7f3ec">R</text>
      </svg>
      <span
        ><small>{{ t('Tasarlayan ve geliştiren') }}</small
        ><b>Ramazan Doğan<Simge ad="disari" /></b
      ></span>
    </a>
    <nav ref="kok" :aria-label="t('Künye')">
      <a
        class="dugme"
        href="https://github.com/ramazandogna/technical-prepararion-pro-handbook"
        target="_blank"
        rel="noopener"
        :title="t('Kodun tamamı GitHub’da açık')"
        ><Simge ad="kod" />{{ t('Kaynak kodu') }}</a
      >
      <button
        type="button"
        class="dugme"
        aria-haspopup="true"
        :aria-expanded="acik"
        :title="t('Yaptığım öbür uygulamalara bak')"
        @click="acik = !acik"
      >
        <Simge ad="menu" />{{ t('Diğer uygulamalarım') }}
      </button>
      <ul v-if="acik" class="projeler">
        <li v-for="[id, ad, ne, adres] in PROJELER" :key="id">
          <a :href="adres" target="_blank" rel="noopener" :title="t('{0} sitesini yeni sekmede aç', ad)" @click="acik = false">
            <img :src="`${TABAN}uygulamalar/${id}.svg`" alt="" width="34" height="34" /><span
              ><b>{{ ad }}</b
              ><small>{{ ne }}</small></span
            ><Simge ad="disari" />
          </a>
        </li>
      </ul>
    </nav>
  </footer>
</template>
