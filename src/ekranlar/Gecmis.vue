<script setup lang="ts">
import { DIL, t } from '@/alan/dil'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { alev, muhurSvg } from '@/alan/simgeler'
import { KONU, PUAN, soru, ZORLUK } from '@/alan/sorular'
import { AY, AY_KISA, GUN, GUN_KISA, gunAnahtari, gunden, gunEkle, hafta, saat } from '@/alan/zaman'
import { useKayit } from '@/durum/kayit'
import { devamEt, git } from '@/durum/komutlar'
import Dugme from '@/parcalar/Dugme.vue'
import Svg from '@/parcalar/Svg.vue'
const s = useKayit()
const rota = useRoute()
const yon = useRouter()
const HAFTA = 26
const bugun = computed(() => gunAnahtari(s.bugun))
const secili = computed(() => String(rota.params.gun || bugun.value))
const gun = computed(() => gunden(secili.value))
const liste = computed(() => s.gun(secili.value))
const sec = (k: string) => k <= bugun.value && void yon.replace(`/gecmis/${k}`)
const gunler = computed(() => {
  const son = hafta(s.bugun)[6]!
  return Array.from({ length: HAFTA * 7 }, (_, i) => gunEkle(son, i - HAFTA * 7 + 1)).map((d) => ({
    d,
    k: gunAnahtari(d),
    p: s.puan(gunAnahtari(d)),
  }))
})
const ton = (p: number) => (!p ? 0 : p < 4 ? 1 : p < 8 ? 2 : p < 13 ? 3 : 4)
const konular = computed(() => {
  const k = new Map<string, number>()
  for (const m of liste.value) k.set(soru(m.q)!.konu, (k.get(soru(m.q)!.konu) ?? 0) + 1)
  return [...k].map(([a, n]) => `${KONU[a]} ${n}`).join(', ')
})
</script>
<template>
  <header class="ekran-basi">
    <div>
      <h1>{{ t('Geçmiş') }}</h1>
      <p>{{ t('Öğrendiğin her soru bir iz bırakır. Hangi gün ne çalıştığına bak.') }}</p>
    </div>
  </header>
  <div class="gecmis">
    <section class="takvim">
      <div class="sayilar">
        <div>
          <b><Svg :kod="alev(24)" :class="{ sonuk: !s.seri }" />{{ s.seri }}</b
          ><small>{{ t('gün seri') }}</small>
        </div>
        <div>
          <b>{{ s.haftaPuani }}</b><small>{{ t('bu hafta puan') }}</small>
        </div>
        <div>
          <b>{{ s.gecerli.length }}</b><small>{{ t('toplam mühür') }}</small>
        </div>
      </div>
      <div class="aylar">
        <span v-for="i in HAFTA" :key="i">{{
          gunler[(i - 1) * 7]!.d.getDate() < 8 ? AY_KISA[gunler[(i - 1) * 7]!.d.getMonth()] : ''
        }}</span>
      </div>
      <div class="kareler" role="group" :aria-label="t('Son 26 hafta')">
        <button
          v-for="g in gunler"
          :key="g.k"
          type="button"
          :data-ton="ton(g.p)"
          :disabled="g.k > bugun"
          :aria-pressed="g.k === secili"
          :aria-label="t('{0} {1}, {2} puan', g.d.getDate(), AY[g.d.getMonth()], g.p)"
          :title="t('{0} {1}, {2} puan', g.d.getDate(), AY[g.d.getMonth()], g.p)"
          @click="sec(g.k)"
        />
      </div>
      <div class="olcek">{{ t('Az') }} <i v-for="n in 5" :key="n" :data-ton="n - 1" /> {{ t('Çok') }}</div>
    </section>
    <section class="gun">
      <div class="gun-basi">
        <button type="button" :aria-label="t('Önceki gün')" :title="t('Önceki gün')" @click="sec(gunAnahtari(gunEkle(gun, -1)))">‹</button>
        <div>
          <h2>{{ secili === bugun ? t('Bugün') : `${gun.getDate()} ${AY[gun.getMonth()]}` }}</h2>
          <p>
            {{ GUN[gun.getDay()] }}<template v-if="secili === bugun">, {{ gun.getDate() }} {{ AY[gun.getMonth()] }}</template>
          </p>
        </div>
        <button
          type="button"
          :aria-label="t('Sonraki gün')"
          :title="t('Sonraki gün')"
          :disabled="secili >= bugun"
          @click="sec(gunAnahtari(gunEkle(gun, 1)))"
        >
          ›
        </button>
      </div>
      <div class="hafta">
        <button
          v-for="(d, i) in hafta(gun)"
          :key="i"
          type="button"
          :title="`${d.getDate()} ${AY[d.getMonth()]}\n${t('{0} puan', s.puan(gunAnahtari(d)))}`"
          :aria-pressed="gunAnahtari(d) === secili"
          :disabled="gunAnahtari(d) > bugun"
          @click="sec(gunAnahtari(d))"
        >
          <small>{{ GUN_KISA[i] }}</small><b>{{ d.getDate() }}</b
          ><i :data-ton="ton(s.puan(gunAnahtari(d)))" />
        </button>
      </div>
      <template v-if="liste.length">
        <p class="ozet">
          <b>{{ t('{0} soru, {1} puan.', liste.length, s.puan(secili)) }}</b> {{ konular }}.
        </p>
        <ol class="akis">
          <li v-for="(m, i) in liste" :key="m.t">
            <time>{{ saat(m.t) }}</time><button type="button" :title="t('Soruyu ve cevabını yeniden aç')" @click="git(`/soru/${m.q}`)">
              <Svg :kod="muhurSvg(38, [-10, 7, -4][i % 3], m.t)" /><span
                ><b>{{ soru(m.q)!.baslik }}</b
                ><small>{{
                  t('{0}, {1}, +{2} puan', KONU[soru(m.q)!.konu], ZORLUK[soru(m.q)!.zorluk].toLocaleLowerCase(DIL), PUAN[soru(m.q)!.zorluk])
                }}</small></span
              >
            </button>
          </li>
        </ol>
      </template>
      <div v-else class="bos">
        <i class="bos-halka" />
        <h2>{{ secili === bugun ? t('Bugün henüz mühür yok') : t('O gün mühür yok') }}</h2>
        <Dugme v-if="secili === bugun" tur="ana" :title="t('Sıradaki soruyu aç')" @click="devamEt">{{ t('Bir soru çöz') }}</Dugme>
      </div>
    </section>
  </div>
</template>
