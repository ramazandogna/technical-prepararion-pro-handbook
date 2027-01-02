<script setup lang="ts">
import { DIL, DILLER, dilSec, t } from '@/alan/dil'
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { adGecerli } from '@/alan/kayit'
import { isaret } from '@/alan/simgeler'
import { SORULAR } from '@/alan/sorular'
import { saat } from '@/alan/zaman'
import { AYAR_BOLUM as BOLUM } from '@/durum/iz'
import { useKayit } from '@/durum/kayit'
import { git, kopyala, kurulumuAc, teknikKapat } from '@/durum/komutlar'
import { bildir, os, sor } from '@/durum/os'
import { rehberDegis } from '@/durum/rehber'
import AdAlani from '@/parcalar/AdAlani.vue'
import Anahtar from '@/parcalar/Anahtar.vue'
import Dugme from '@/parcalar/Dugme.vue'
import GorunumSec from '@/parcalar/GorunumSec.vue'
import KodGir from '@/parcalar/KodGir.vue'
import Secenekler from '@/parcalar/Secenekler.vue'
import SifreGir from '@/parcalar/SifreGir.vue'
import Svg from '@/parcalar/Svg.vue'
const s = useKayit()
const rota = useRoute()
const bolum = computed(() => (String(rota.params.bolum) in BOLUM ? (String(rota.params.bolum) as keyof typeof BOLUM) : 'kimlik'))
const ter = computed(() => s.k.tercih)
const ad = ref(ter.value.ad)
const goster = ref(false)
const notSayisi = computed(() => Object.values(s.k.notlar).filter((n) => n.h).length)
const maske = computed(() => (goster.value ? s.kod : `${s.kod?.split('-').length === 4 ? `${s.kod.split('-')[0]}-` : ''}••••-••••-••••`))
function adKaydet() {
  if (!adGecerli(ad.value)) return
  s.tercih({ ad: ad.value })
  bildir(t('Ad kaydedildi'), t('Merhaba, {0}.', ad.value))
}
function indir() {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([s.yedek()], { type: 'application/json' }))
  a.download = `temrin-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
async function yukle(e: Event) {
  const g = e.target as HTMLInputElement
  const d = g.files?.[0]
  g.value = ''
  if (!d) return
  try {
    bildir(t('Yedek yüklendi'), t('{0} kayıt birleştirildi.', s.yedekYukle(await d.text())))
  } catch {
    bildir(t('Dosya okunamadı'), t('Bu bir Temrin ya da Interview OS yedeği değil.'))
  }
}
const sifre = ref<InstanceType<typeof SifreGir>>()
const suruyor = ref(false)
function sifreBagli(geldi: boolean) {
  ad.value = ter.value.ad
  bildir(t('Eşitleme açıldı'), geldi ? t('Kayıtların birleşti.') : t('Öbür cihazında aynı ad ve şifreyi gir.'))
}
function kodAl() {
  goster.value = true
  void s.kodAl()
}
function baglandi() {
  ad.value = ter.value.ad
  bildir(t('Cihaz bağlandı'), t('Kayıtların birleşti.'))
}
const yenile = () =>
  sor({
    baslik: t('Kod yenilensin mi?'),
    metin: t('Öbür cihazlarında yeni kodu girmen gerekir. Eski koddaki kopya olduğu yerde kalır.'),
    secimler: [{ ad: t('Vazgeç') }, { ad: t('Yenile'), tur: 'ana', is: () => void s.kodAl() }],
  })
const ayir = () =>
  sor({
    baslik: t('Eşitleme kapansın mı?'),
    metin: t('Bu cihazdaki kayıtların kalır. Kodu bir yere yazdıysan sonra yeniden bağlanabilirsin.'),
    secimler: [{ ad: t('Vazgeç') }, { ad: t('Kapat'), tur: 'ana', is: s.kodAyir }],
  })
const sil = () =>
  sor({
    baslik: t('Her şey silinsin mi?'),
    metin: t('Mühürler, notlar, çizimler, yollar ve ayarlar bu cihazdan kalıcı olarak silinir.'),
    secimler: [{ ad: t('Vazgeç') }, { ad: t('Hepsini sil'), tur: 'tehlike', is: () => void s.hepsiniSil().then(() => git('/')) }],
  })
</script>
<template>
  <div class="ayarlar" :class="{ kok: !rota.params.bolum }">
    <nav :aria-label="t('Ayar bölümleri')">
      <button v-for="(a, k) in BOLUM" :key="k" type="button" :aria-current="k === bolum" @click="git(`/ayarlar/${k}`)">{{ a }}</button>
    </nav>
    <div class="ayar-ici">
      <h1>{{ BOLUM[bolum] }}</h1>
      <template v-if="bolum === 'kimlik'">
        <section class="kutu">
          <h2>{{ t('Adın') }}</h2>
          <p>{{ t('Selamlarken ve eşitleme kodunda kullanılır. Kullanıcı adı değildir, başkasında da olabilir.') }}</p>
          <form @submit.prevent="adKaydet">
            <div class="satir-form">
              <AdAlani v-model="ad" /><button class="dugme" :disabled="!ad || ad === ter.ad">{{ t('Kaydet') }}</button>
            </div>
          </form>
        </section>
        <section class="kutu">
          <h2>{{ t('Eşitleme kodu') }}</h2>
          <template v-if="s.kod">
            <p>
              {{
                t('Öbür cihazında kurulumda ad ve şifreni ya da buraya bu kodu gir. Kodu bilen kayıtlarını açabilir, kimseyle paylaşma.')
              }}
            </p>
            <div class="kod-satiri">
              <code>{{ maske }}</code><Dugme @click="goster = !goster">{{ goster ? t('Gizle') : t('Göster') }}</Dugme
              ><Dugme @click="kopyala(s.kod!, t('Kod kopyalandı'))">{{ t('Kopyala') }}</Dugme>
            </div>
            <dl>
              <dt>{{ t('Durum') }}</dt>
              <dd :class="{ hata: s.esit.durum === 'hata' }" role="status">
                {{
                  s.esit.durum === 'suruyor'
                    ? t('Eşitleniyor')
                    : s.esit.durum === 'hata'
                      ? s.esit.hata
                      : s.esit.son
                        ? t('Eşitlendi, {0}', saat(s.esit.son))
                        : t('Bekliyor')
                }}
              </dd>
              <dt>{{ t('Taşınan') }}</dt>
              <dd>{{ t('Mühürler, yollar, notlar, kodlar, ayarlar') }}</dd>
              <dt>{{ t('Taşınmayan') }}</dt>
              <dd>{{ t('Çizimler, bu cihazda kalır') }}</dd>
              <dt>{{ t('Güvenlik') }}</dt>
              <dd>{{ t('Cihazında şifrelenir. Ücretsiz textdb.dev servisinde yalnızca şifreli hali durur.') }}</dd>
            </dl>
            <div class="dugmeler">
              <Dugme @click="s.esitle()">{{ t('Şimdi eşitle') }}</Dugme><Dugme @click="yenile">{{ t('Kodu yenile') }}</Dugme
              ><Dugme tur="sade" @click="ayir">{{ t('Eşitlemeyi kapat') }}</Dugme>
            </div>
          </template>
          <template v-else
            ><p>{{ t('Şimdilik kayıtların yalnızca bu cihazda. Bir şifre belirle, öbür cihazında aynı ad ve şifreyle devam et.') }}</p>
            <form @submit.prevent="sifre?.gonder()">
              <SifreGir ref="sifre" v-model:suruyor="suruyor" :ad="ter.ad" @bagli="sifreBagli" />
              <div class="dugmeler">
                <button class="dugme ana" :disabled="suruyor || !ter.ad">{{ suruyor ? t('Bakılıyor') : t('Eşitlemeyi aç') }}</button><Dugme
                  tur="sade"
                  @click="kodAl"
                  >{{ t('Bana kod üret') }}</Dugme
                >
              </div>
            </form></template
          >
        </section>
        <section class="kutu">
          <h2>{{ t('Başka cihazın kodunu gir') }}</h2>
          <KodGir @bagli="baglandi" />
        </section>
      </template>
      <template v-else-if="bolum === 'dil'">
        <section class="kutu">
          <h2>{{ t('Arayüz dili') }}</h2>
          <p>{{ t('Menüler, düğmeler ve soru başlıkları bu dilde yazar. Değişince Temrin yeniden açılır.') }}</p>
          <Secenekler :ad="t('Arayüz dili')" :secenekler="DILLER" :secili="DIL" @sec="dilSec" />
        </section>
        <section class="kutu">
          <h2>{{ t('Mülakat dili') }}</h2>
          <p>
            {{
              t('Soru sana bu dilde sorulur. İngilizce seçince Türkçesi bir dokunuş uzakta kalır. İpuçları ve cevaplar şimdilik Türkçe.')
            }}
          </p>
          <Secenekler :ad="t('Mülakat dili')" :secenekler="DILLER" :secili="ter.soruDili" @sec="s.tercih({ soruDili: $event })" />
        </section>
      </template>
      <template v-else-if="bolum === 'gorunum'">
        <section class="kutu">
          <h2>{{ t('Renk') }}</h2>
          <GorunumSec bolum="renk" />
        </section>
        <section class="kutu">
          <h2>{{ t('Arka plan') }}</h2>
          <GorunumSec bolum="duvar" />
        </section>
        <section v-if="!os.dar" class="kutu">
          <h2>{{ t('Dock efekti') }}</h2>
          <GorunumSec bolum="dock" />
        </section>
        <section class="kutu">
          <h2>{{ t('Yazı') }}</h2>
          <GorunumSec bolum="yazi" />
        </section>
      </template>
      <section v-else-if="bolum === 'davranis'" class="kutu">
        <Anahtar
          :acik="os.rehber !== null"
          :baslik="t('Öğretici')"
          :metin="t('Örnek bir soruyla Temrin’i baştan sona gezdirir. İki dakika sürer.')"
          @degis="rehberDegis"
        />
        <Anahtar
          :acik="ter.teknik"
          :baslik="t('Nasıl çalışıyor?')"
          :metin="t('Her pencerenin altında, o ekranın hangi teknolojiyle ve neden öyle yapıldığını anlatır.')"
          @degis="ter.teknik ? teknikKapat() : s.tercih({ teknik: true })"
        />
        <Anahtar
          :acik="ter.kapanistaSor"
          :baslik="t('Sekme kapanırken sor')"
          :metin="t('Temrin sekmesini kapatırken tarayıcı onay ister. Metnini tarayıcı belirler.')"
          @degis="s.tercih({ kapanistaSor: !ter.kapanistaSor })"
        />
        <div class="satir-ayar">
          <span
            ><b>{{ t('Kurulum') }}</b
            ><small>{{ t('Adını, görünümünü ve çalışma biçimini baştan seç. Kayıtların silinmez.') }}</small></span
          ><Dugme @click="kurulumuAc">{{ t('Yeniden aç') }}</Dugme>
        </div>
      </section>
      <template v-else-if="bolum === 'veri'">
        <section class="kutu">
          <h2>{{ t('Yedek') }}</h2>
          <p>
            {{
              t(
                '{0} mühür ve {1} not bu cihazda. Yüklenen yedek silmez, birleştirir. Eski Interview OS yedeği de olur.',
                s.gecerli.length,
                notSayisi,
              )
            }}
          </p>
          <div class="dugmeler">
            <Dugme tur="ana" @click="indir">{{ t('Yedeği indir') }}</Dugme><label class="dugme"
              ><input class="gizli" type="file" accept="application/json,.json" @change="yukle" />{{ t('Yedek yükle') }}</label
            >
          </div>
        </section>
        <section class="kutu">
          <h2>{{ t('Sıfırla') }}</h2>
          <p>{{ t('Önce yedek almanı öneririz. Eşitleme açıksa koddaki kopya silinmez.') }}</p>
          <div class="dugmeler">
            <Dugme tur="tehlike" @click="sil">{{ t('Her şeyi sil') }}</Dugme>
          </div>
        </section>
      </template>
      <template v-else>
        <div class="ortala">
          <Svg :kod="isaret(64, 'canli')" />
          <h2>{{ t('Temrin') }}</h2>
          <p>{{ t('Bir beceriyi yerleştirmek için tekrar edilen alıştırma. Cevabını kimse notlamaz, öğrendiğine sen karar verirsin.') }}</p>
        </div>
        <section class="kutu">
          <dl>
            <dt>{{ t('Soru') }}</dt>
            <dd>{{ SORULAR.length }}</dd>
            <dt>{{ t('Ücret') }}</dt>
            <dd>{{ t('Yok, kaynak kodu açık') }}</dd>
            <dt>{{ t('Renkler') }}</dt>
            <dd>
              <a href="https://github.com/ramazandogna/rei-kit">rei-kit</a>
            </dd>
            <dt>{{ t('İletişim') }}</dt>
            <dd><a href="https://ramazandogna.com">ramazandogna.com</a>{{ t(', yeni işlere açık') }}</dd>
          </dl>
        </section>
      </template>
    </div>
  </div>
</template>
