<script setup lang="ts">
import { computed } from 'vue'
import { alev } from '@/alan/simgeler'
import { gunAnahtari, hafta, sonrakiHedef } from '@/alan/zaman'
import { useKayit } from '@/durum/kayit'
import Svg from './Svg.vue'
const s = useKayit()
const bugun = computed(() => gunAnahtari(s.bugun))
const gunler = computed(() => hafta(s.bugun).map((d, i) => ({ k: gunAnahtari(d), harf: 'PSÇPCCP'[i] })))
const hedef = computed(() => sonrakiHedef(s.seri))
</script>
<template>
  <div class="seri-kart">
    <div class="seri-ust">
      <Svg :kod="alev(52, Math.min(1, 0.4 + s.seri / 30))" :class="{ sonuk: !s.seri }" />
      <div>
        <b>{{ s.seri }}</b><small>gün aralıksız</small>
      </div>
    </div>
    <div class="seri-gunler">
      <span v-for="g in gunler" :key="g.k" :class="{ var: s.gunler.has(g.k), bugun: g.k === bugun }"
        ><i><Svg v-if="s.gunler.has(g.k)" :kod="alev(15)" /></i>{{ g.harf }}</span
      >
    </div>
    <p v-if="s.bugunku.length">Bugün tamam. {{ hedef }} güne {{ hedef - s.seri }} gün kaldı.</p>
    <p v-else>Bugün bir mühür bas, {{ s.seri ? `seri ${s.seri + 1} gün olsun` : 'serin başlasın' }}.</p>
  </div>
</template>
