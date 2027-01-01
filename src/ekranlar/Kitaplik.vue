<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { muhurSvg } from '@/alan/simgeler'
import { KONU, KONULAR, SORULAR, ZORLUK, type Zorluk } from '@/alan/sorular'
import { useKayit } from '@/durum/kayit'
import { git, listeyeKoy, rastgele } from '@/durum/komutlar'
import Dugme from '@/parcalar/Dugme.vue'
import Simge from '@/parcalar/Simge.vue'
import Svg from '@/parcalar/Svg.vue'
const s = useKayit()
const ara = ref('')
const konu = ref('')
const zorluk = ref<Zorluk | ''>('')
const durum = ref<'' | 'acik' | 'bitti' | 'liste'>('')
const boy = ref(60)
const kucuk = (x: string) => x.toLocaleLowerCase('tr')
const liste = computed(() => {
  const a = kucuk(ara.value.trim())
  return SORULAR.filter(
    (q) =>
      (!konu.value || q.konu === konu.value) &&
      (!zorluk.value || q.zorluk === zorluk.value) &&
      (!durum.value || (durum.value === 'liste' ? !!s.k.liste[q.id]?.var : !!s.ogrenildi(q.id) === (durum.value === 'bitti'))) &&
      (!a || kucuk(`${q.baslik} ${q.etiket}`).includes(a)),
  )
})
watch([ara, konu, zorluk, durum], () => (boy.value = 60))
</script>
<template>
  <div class="ekran-basi">
    <div>
      <h1>Kitaplık</h1>
      <p aria-live="polite">{{ liste.length }} soru. Birini aç ya da artıyla listene ekle.</p>
    </div>
    <div class="dugmeler">
      <input v-model="ara" class="girdi" type="search" placeholder="Soru ya da etiket ara" aria-label="Ara" />
      <select v-model="zorluk" class="girdi" aria-label="Zorluk">
        <option value="">Her zorluk</option>
        <option v-for="(a, z) in ZORLUK" :key="z" :value="z">{{ a }}</option>
      </select>
      <select v-model="durum" class="girdi" aria-label="Durum">
        <option value="">Hepsi</option>
        <option value="acik">Öğrenilmedi</option>
        <option value="bitti">Öğrenildi</option>
        <option value="liste">Listemdekiler</option>
      </select>
      <Dugme simge="zar" @click="rastgele">Rastgele</Dugme>
    </div>
  </div>
  <div class="konular" role="group" aria-label="Konu">
    <button v-for="k in ['', ...KONULAR]" :key="k" type="button" :aria-pressed="konu === k" @click="konu = k">
      {{ k ? KONU[k] : 'Hepsi' }}
    </button>
  </div>
  <ul class="satirlar">
    <li v-for="q in liste.slice(0, boy)" :key="q.id">
      <button type="button" class="satir" @click="git(`/soru/${q.id}`)">
        <Svg v-if="s.ogrenildi(q.id)" :kod="muhurSvg(36, -10, s.ogrenildi(q.id)!)" /><i v-else class="bos-halka" /><b>{{ q.baslik }}</b
        ><small>{{ KONU[q.konu] }}, {{ ZORLUK[q.zorluk].toLocaleLowerCase('tr') }}</small
        ><small class="dk">{{ q.dakika }} dk</small>
      </button>
      <button
        type="button"
        class="ekle"
        :aria-pressed="!!s.k.liste[q.id]?.var"
        :aria-label="`${s.k.liste[q.id]?.var ? 'Listeden çıkar' : 'Listeye ekle'}: ${q.baslik}`"
        @click="listeyeKoy(q.id)"
      >
        <Simge :ad="s.k.liste[q.id]?.var ? 'tik' : 'arti'" />
      </button>
    </li>
  </ul>
  <p v-if="!liste.length" class="soluk">Bu aramaya uyan soru yok. Filtreyi azalt.</p>
  <Dugme v-if="liste.length > boy" class="genis" @click="boy += 100">{{ liste.length - boy }} soru daha</Dugme>
</template>
