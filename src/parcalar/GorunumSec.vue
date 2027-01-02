<script setup lang="ts">
/** Görünüm seçimleri. Her dokunuş anında bütün ekrana uygulanır, ayrıca kaydetmek gerekmez. */
import { t } from '@/alan/dil'
import { BOY, ciftler, DOCK, DOCK_NOT, DUVAR, GORUNUM, PALET, VAKIT, YAZI, YAZI_NOT, YUZEY } from '@/alan/secenekler'
import { useGorunum } from '@/durum/gorunum'
import { useKayit } from '@/durum/kayit'
import Anahtar from './Anahtar.vue'
import Dock from './Dock.vue'
import Duvar from './Duvar.vue'
import Secenekler from './Secenekler.vue'
defineProps<{ bolum: 'renk' | 'duvar' | 'dock' | 'yazi' }>()
const s = useKayit()
const { koyu } = useGorunum()
</script>
<template>
  <div class="gorunum-sec">
    <template v-if="bolum === 'renk'">
      <div class="paletler" role="group" :aria-label="t('Renk')">
        <button
          v-for="[k, a] in ciftler(PALET)"
          :key="k"
          type="button"
          :class="{ dark: koyu }"
          :title="`${a}\n${t('Rengi uygula')}`"
          :aria-pressed="k === s.k.tercih.palet"
          @click="s.tercih({ palet: k })"
        >
          <span :data-palette="k"><i /><i /><i /></span>{{ a }}
        </button>
      </div>
      <div class="gs-ikili">
        <div>
          <h2>{{ t('Açık ya da koyu') }}</h2>
          <Secenekler
            :ad="t('Açık ya da koyu')"
            :secenekler="ciftler(GORUNUM)"
            :secili="s.k.tercih.gorunum"
            @sec="s.tercih({ gorunum: $event })"
          />
        </div>
        <div>
          <h2>{{ t('Pencerelerin yüzeyi') }}</h2>
          <Secenekler :ad="t('Yüzey')" :secenekler="ciftler(YUZEY)" :secili="s.k.tercih.yuzey" @sec="s.tercih({ yuzey: $event })" />
        </div>
      </div>
    </template>
    <template v-else-if="bolum === 'duvar'">
      <div class="duvarlar" role="group" :aria-label="t('Arka plan')">
        <button
          v-for="[k, a] in ciftler(DUVAR)"
          :key="k"
          type="button"
          :title="`${a}\n${t('Arka planı uygula')}`"
          :aria-pressed="k === s.k.tercih.duvar"
          @click="s.tercih({ duvar: k })"
        >
          <span><Duvar :tur="k" /></span>{{ a }}
        </button>
      </div>
      <Anahtar
        :acik="s.k.tercih.canli"
        :baslik="t('Hafif hareket')"
        :metin="t('Arka planın ve renginin kendi küçük olayları olur. Pencere açıkken durur.')"
        @degis="s.tercih({ canli: !s.k.tercih.canli })"
      />
      <h2>{{ t('Günün vakti') }}</h2>
      <Secenekler :ad="t('Günün vakti')" :secenekler="ciftler(VAKIT)" :secili="s.k.tercih.vakit" @sec="s.tercih({ vakit: $event })" />
    </template>
    <template v-else-if="bolum === 'dock'">
      <div class="dock-sahne"><Dock deneme /></div>
      <div class="yazilar" role="group" :aria-label="t('Dock efekti')">
        <button
          v-for="[k, a] in ciftler(DOCK)"
          :key="k"
          type="button"
          :title="`${a}\n${DOCK_NOT[k]}`"
          :aria-pressed="k === s.k.tercih.dock"
          @click="s.tercih({ dock: k })"
        >
          <span
            >{{ a }}<small>{{ DOCK_NOT[k] }}</small></span
          >
        </button>
      </div>
    </template>
    <template v-else>
      <div class="yazilar" role="group" :aria-label="t('Yazı tipi')">
        <button
          v-for="[k, a] in ciftler(YAZI)"
          :key="k"
          type="button"
          :data-yazi="k"
          :title="`${a}\n${t('Yazıyı uygula')}`"
          :aria-pressed="k === s.k.tercih.yazi"
          @click="s.tercih({ yazi: k })"
        >
          <b aria-hidden="true">{{ t('Ağ') }}</b><span
            >{{ a }}<small>{{ YAZI_NOT[k] }}</small></span
          >
        </button>
      </div>
      <h2>{{ t('Yazı boyutu') }}</h2>
      <Secenekler :ad="t('Yazı boyutu')" :secenekler="ciftler(BOY)" :secili="s.k.tercih.boy" @sec="s.tercih({ boy: $event })" />
      <p class="ornek">
        {{ t('Event loop önce') }} <mark data-renk="warning">{{ t('mikro görevleri') }}</mark>
        {{ t('bitirir, sonra sıradaki makro göreve geçer.') }}
      </p>
    </template>
  </div>
</template>
