<script setup lang="ts">
import { t } from '@/alan/dil'
import { computed } from 'vue'
import { alev } from '@/alan/simgeler'
import { gunAnahtari, hafta, sonrakiHedef } from '@/alan/zaman'
import { useKayit } from '@/durum/kayit'
import Svg from './Svg.vue'
const s = useKayit()
const bugun = computed(() => gunAnahtari(s.bugun))
const gunler = computed(() => hafta(s.bugun).map((d, i) => ({ k: gunAnahtari(d), harf: t('PSÇPCCP')[i] })))
const hedef = computed(() => sonrakiHedef(s.seri))
</script>
<template>
  <div class="seri-kart">
    <div class="seri-ust">
      <Svg :kod="alev(52, Math.min(1, 0.4 + s.seri / 30))" :class="{ sonuk: !s.seri }" />
      <div>
        <b>{{ s.seri }}</b><small>{{ t('gün aralıksız') }}</small>
      </div>
    </div>
    <div class="seri-gunler">
      <span v-for="g in gunler" :key="g.k" :class="{ var: s.gunler.has(g.k), bugun: g.k === bugun }"
        ><i><Svg v-if="s.gunler.has(g.k)" :kod="alev(15)" /></i>{{ g.harf }}</span
      >
    </div>
    <p v-if="s.bugunku.length">{{ t('Bugün tamam. {0} güne {1} gün kaldı.', hedef, hedef - s.seri) }}</p>
    <p v-else>{{ t('Bugün bir mühür bas, {0}.', s.seri ? t('seri {0} gün olsun', s.seri + 1) : t('serin başlasın')) }}</p>
  </div>
</template>
