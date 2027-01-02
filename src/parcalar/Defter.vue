<script setup lang="ts">
/**
 * Hatıra defteri: sağdan açılır. Uğrayan kısa bir not bırakır, soru, bölüm ya da hesap etiketler, notlara tepki verir.
 * Etiketler yazının içinde değil altında durur: telefon klavyeleri yazı içindeki düğmeyi bozar.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { DIL, t } from '@/alan/dil'
import {
  EN_COK_ETIKET,
  EN_UZUN,
  etiketGecerli,
  gorunur,
  KULLANICI,
  metinDuzelt,
  SOSYAL,
  TEPKI_AD,
  TEPKILER,
  YERLER,
  type Ag,
  type DefterEtiketi as E,
} from '@/alan/defter'
import { SORULAR } from '@/alan/sorular'
import { defter, defterTepki, defterYaz } from '@/durum/defter'
import { neZaman } from '@/durum/haber'
import { useKayit } from '@/durum/kayit'
import { os } from '@/durum/os'
import DefterEtiketi from './DefterEtiketi.vue'
import Simge from './Simge.vue'
const s = useKayit()
const HAZIR = [t('Kolay gelsin'), t('Bugün bir mühür bastım'), t('Mülakatım var, şans dileyin'), t('Mülakatı geçtim'), t('Teşekkürler')]
const yazi = ref('')
const etiketler = ref<E[]>([])
const sorun = ref('')
const menu = ref<'' | 'soru' | 'yer' | 'ag'>('')
const ag = ref<Ag>('linkedin')
const aranan = ref('')
const alan = ref<HTMLTextAreaElement>()
const kutu = ref<HTMLInputElement>()
const kok = ref<HTMLElement>()
const liste = computed(() => defter.l.filter(gorunur))
const kalan = computed(() => EN_UZUN - yazi.value.trim().length)
const bulunan = computed(() => {
  const a = aranan.value.trim().toLocaleLowerCase(DIL)
  return (a ? SORULAR.filter((q) => q.baslik.toLocaleLowerCase(DIL).includes(a)) : SORULAR).slice(0, 5)
})
const kullanici = computed(() => aranan.value.trim().replace(/^[@/]+/, ''))

function menuAc(m: typeof menu.value) {
  menu.value = menu.value === m ? '' : m
  aranan.value = ''
  void nextTick(() => kutu.value?.focus())
}
/** @, # ve / yazılınca işaret yazıya girmez, menüsü açılır */
function yazildi() {
  sorun.value = ''
  const im = /[@#/]/.exec(yazi.value)?.[0]
  if (!im) return
  yazi.value = yazi.value.replace(/[@#/]/g, '')
  menuAc(im === '@' ? 'soru' : im === '#' ? 'yer' : 'ag')
}
function ekle(e: E) {
  if (!etiketGecerli(e)) return void (sorun.value = t('Kullanıcı adı yalnızca harf, sayı, nokta ve çizgi içerebilir.'))
  if (!etiketler.value.some((x) => x.t === e.t && x.d === e.d)) etiketler.value.push(e)
  menu.value = ''
  alan.value?.focus()
}
async function gonder() {
  if (defter.yaziliyor) return
  sorun.value = await defterYaz(s.k.tercih.ad, yazi.value, etiketler.value)
  if (sorun.value) return
  yazi.value = ''
  etiketler.value = []
  kok.value?.querySelector('.df-liste')?.scrollTo({ top: 0, behavior: 'smooth' })
}
const kapat = () => (os.defter = false)
const disari = (e: PointerEvent) => !(e.target as Element).closest?.('.defter, .defter-kulp, .centik, .c-defter') && kapat()
const esc = (e: KeyboardEvent) => e.key === 'Escape' && (menu.value ? (menu.value = '') : kapat())
onMounted(() => {
  addEventListener('pointerdown', disari)
  addEventListener('keydown', esc)
  kok.value?.focus({ preventScroll: true })
})
onBeforeUnmount(() => {
  removeEventListener('pointerdown', disari)
  removeEventListener('keydown', esc)
})
</script>
<template>
  <aside ref="kok" class="defter" role="dialog" :aria-label="t('Hatıra defteri')" tabindex="-1">
    <header>
      <div>
        <h2>{{ t('Hatıra defteri') }}</h2>
        <p>{{ t('Aynı masada çalışanlardan kısa notlar. Sen de bir iz bırak.') }}</p>
      </div>
      <button type="button" class="df-kapat" :aria-label="t('Kapat')" :title="t('Kapat')" @click="kapat"><Simge ad="kapat" /></button>
    </header>
    <ol v-if="liste.length" class="df-liste" tabindex="0" :aria-label="t('Son notlar')">
      <TransitionGroup name="df">
        <li v-for="x in liste" :key="x.i" :class="{ benim: defter.benim.includes(x.i) }">
          <p class="df-ust">
            <b>{{ x.a }}</b><small>{{ neZaman(x.z) }}</small>
          </p>
          <p class="df-metin">{{ x.m }}</p>
          <p v-if="x.e.length" class="df-etiketler"><DefterEtiketi v-for="e in x.e" :key="e.t + e.d" :e="e" /></p>
          <div class="df-tepkiler" role="group" :aria-label="t('Tepki ver')">
            <button
              v-for="(k, n) in TEPKILER"
              :key="k"
              type="button"
              :class="`tp-${k}`"
              :aria-pressed="defter.tepki[x.i] === n"
              :aria-label="`${TEPKI_AD[k]}, ${x.o[n]}`"
              :title="TEPKI_AD[k]"
              @click="defterTepki(x.i, n)"
            >
              <Simge :ad="k" /><i v-if="x.o[n]">{{ x.o[n] }}</i>
            </button>
          </div>
        </li>
      </TransitionGroup>
    </ol>
    <div v-else class="df-bos">
      <Simge ad="yorum" />
      <b>{{ defter.durum === 'hata' ? t('Deftere ulaşılamadı') : t('İlk notu sen bırak') }}</b>
      <p>{{ defter.durum === 'hata' ? t('Bağlantı gelince notlar burada görünür.') : t('Aşağıdan bir cümle seç ya da kendin yaz.') }}</p>
    </div>
    <form class="df-yaz" @submit.prevent="gonder">
      <div v-if="menu" class="df-menu">
        <template v-if="menu === 'yer'">
          <button
            v-for="([ad], k) in YERLER"
            :key="k"
            type="button"
            :title="t('{0} bölümünü etiketle', ad)"
            @click="ekle({ t: 'yer', d: k })"
          >
            # {{ ad }}
          </button>
        </template>
        <template v-else-if="menu === 'soru'">
          <input ref="kutu" v-model="aranan" class="girdi" type="search" :placeholder="t('Soru ara')" :aria-label="t('Soru ara')" />
          <button v-for="q in bulunan" :key="q.id" type="button" class="df-soru" :title="q.baslik" @click="ekle({ t: 'soru', d: q.id })">
            {{ q.baslik }}
          </button>
        </template>
        <template v-else>
          <div class="df-aglar" role="group" :aria-label="t('Sosyal medya')">
            <button
              v-for="([ad, , renk], k) in SOSYAL"
              :key="k"
              type="button"
              :style="{ '--ag': renk }"
              :aria-pressed="ag === k"
              :aria-label="ad"
              :title="ad"
              @click="((ag = k), kutu?.focus())"
            >
              <Simge :ad="k" />
            </button>
          </div>
          <div class="df-hesap" :style="{ '--ag': SOSYAL[ag][2] }">
            <b>/</b
            ><input
              ref="kutu"
              v-model="aranan"
              class="girdi"
              autocapitalize="none"
              autocomplete="off"
              spellcheck="false"
              maxlength="39"
              :placeholder="t('{0} kullanıcı adın', SOSYAL[ag][0])"
              :aria-label="t('{0} kullanıcı adın', SOSYAL[ag][0])"
              @keydown.enter.prevent="ekle({ t: ag, d: kullanici })"
            />
            <button
              type="button"
              class="dugme"
              :disabled="!KULLANICI.test(kullanici)"
              :title="t('Hesabını nota ekle')"
              @click="ekle({ t: ag, d: kullanici })"
            >
              {{ t('Ekle') }}
            </button>
          </div>
        </template>
      </div>
      <div v-else-if="!yazi && !etiketler.length" class="df-hazir">
        <button v-for="h in HAZIR" :key="h" type="button" :title="t('Bu cümleyi yaz')" @click="((yazi = h), alan?.focus())">{{ h }}</button>
      </div>
      <p v-if="etiketler.length" class="df-etiketler">
        <button
          v-for="(e, n) in etiketler"
          :key="e.t + e.d"
          type="button"
          :aria-label="t('Etiketi kaldır')"
          :title="t('Etiketi kaldır')"
          @click="etiketler.splice(n, 1)"
        >
          <DefterEtiketi :e="e" duz /><Simge ad="kapat" />
        </button>
      </p>
      <textarea
        ref="alan"
        v-model="yazi"
        rows="2"
        :maxlength="EN_UZUN + 3"
        :placeholder="t('Merhaba {0}, bir not bırak', s.k.tercih.ad)"
        :aria-label="t('Notun')"
        @input="yazildi"
        @blur="yazi = metinDuzelt(yazi, DIL)"
        @keydown.enter.exact.prevent="gonder"
      />
      <p v-if="sorun" class="hata" role="alert">{{ sorun }}</p>
      <div class="df-alt">
        <button
          v-for="[k, im, ad] in [
            ['soru', '@', t('Soru etiketle')],
            ['yer', '#', t('Bölüm etiketle')],
            ['ag', '/', t('Sosyal hesabını ekle')],
          ] as const"
          :key="k"
          type="button"
          class="df-im"
          :aria-expanded="menu === k"
          :aria-label="ad"
          :title="ad"
          :disabled="etiketler.length >= EN_COK_ETIKET"
          @click="menuAc(k)"
        >
          {{ im }}
        </button>
        <small :class="{ az: kalan < 10 }">{{ kalan }}</small>
        <button
          class="dugme ana"
          :disabled="defter.yaziliyor || yazi.trim().length < 2 || kalan < 0"
          :title="t('Herkes görebilir, kişisel bilgi yazma')"
        >
          {{ defter.yaziliyor ? t('Yazılıyor') : t('Deftere yaz') }}
        </button>
      </div>
    </form>
  </aside>
</template>
