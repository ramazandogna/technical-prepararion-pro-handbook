<script setup lang="ts">
/**
 * Ad ve şifreyle eşitlemeyi açar. Hesap yoktur: ikisi birlikte şifreli kopyanın adresi ve anahtarıdır.
 * Kayıt varsa bağlanmadan önce sorar, çünkü aynı ikiliyi bir başkası da seçmiş olabilir.
 */
import { t } from '@/alan/dil'
import { ref } from 'vue'
import { sifreSorunu, sifreUret } from '@/alan/esitleme'
import type { Kayit } from '@/alan/kayit'
import { useKayit } from '@/durum/kayit'
import { sor } from '@/durum/os'
import Simge from './Simge.vue'
const p = defineProps<{ ad: string }>()
const ver = defineEmits<{ bagli: [geldi: boolean] }>()
const suruyor = defineModel<boolean>('suruyor', { default: false })
const s = useKayit()
const sifre = ref('')
const acik = ref(false)
const hata = ref('')
function oner() {
  sifre.value = sifreUret()
  acik.value = true
  hata.value = ''
}
function bagla(ad: string, uzak: Kayit | null) {
  // Gönderimi beklemez: eşitleme açılınca bu alan ekrandan kalkar, haber ondan önce gitmeli
  void s.sifreyleBagla(ad, sifre.value, uzak)
  ver('bagli', !!uzak)
}
async function gonder() {
  const ad = p.ad
  hata.value = sifreSorunu(ad, sifre.value)
  if (hata.value || suruyor.value) return
  suruyor.value = true
  try {
    const uzak = await s.sifreyeBak(ad, sifre.value)
    if (!uzak) bagla(ad, null)
    else
      sor({
        baslik: t('Bu ad ve şifreyle bir kayıt var'),
        metin: t('İçinde {0} mühür ve {1} not var. Senin mi?', Object.keys(uzak.muhurler).length, Object.keys(uzak.notlar).length),
        secimler: [
          { ad: t('Değil'), is: () => (hata.value = t('Başka bir şifre seç.')) },
          { ad: t('Evet, benim'), tur: 'ana', is: () => bagla(ad, uzak) },
        ],
      })
  } catch (e) {
    hata.value = e instanceof Error ? e.message : String(e)
  } finally {
    suruyor.value = false
  }
}
defineExpose({ gonder })
</script>
<template>
  <div class="sifre-gir">
    <div class="sifre-alani">
      <input
        v-model="sifre"
        class="girdi"
        :type="acik ? 'text' : 'password'"
        :aria-label="t('Şifre')"
        aria-describedby="sifre-not"
        :placeholder="t('Bir şifre belirle ya da gir')"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        @input="hata = ''"
      />
      <button
        type="button"
        :aria-label="acik ? t('Şifreyi gizle') : t('Şifreyi göster')"
        :title="acik ? t('Şifreyi gizle') : t('Şifreyi göster')"
        :aria-pressed="acik"
        @click="acik = !acik"
      >
        <Simge ad="goz" />
      </button>
    </div>
    <small id="sifre-not" class="kural" :class="{ hata }" aria-live="polite">{{
      hata || t('Öbür cihazında aynı ad ve şifreyi gir, kayıtların gelsin. Unutursan kimse geri getiremez, bir yere yaz.')
    }}</small>
    <button type="button" class="bag" :title="t('Akılda kalan, tahmini zor bir şifre yazar')" @click="oner">
      {{ t('Güçlü bir şifre öner') }}
    </button>
  </div>
</template>
