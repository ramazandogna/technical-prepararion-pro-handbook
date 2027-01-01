<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { adGecerli } from '@/alan/kayit'
import { isaret } from '@/alan/simgeler'
import { SORULAR } from '@/alan/sorular'
import { saat } from '@/alan/zaman'
import { useGorunum } from '@/durum/gorunum'
import { useKayit } from '@/durum/kayit'
import { git, kopyala, teknikKapat } from '@/durum/komutlar'
import { bildir, sor } from '@/durum/os'
import AdAlani from '@/parcalar/AdAlani.vue'
import Anahtar from '@/parcalar/Anahtar.vue'
import Dugme from '@/parcalar/Dugme.vue'
import KodGir from '@/parcalar/KodGir.vue'
import Secenekler from '@/parcalar/Secenekler.vue'
import Svg from '@/parcalar/Svg.vue'
const BOLUM = { kimlik: 'Kimlik ve eşitleme', gorunum: 'Görünüm', davranis: 'Davranış', veri: 'Verilerim', hakkinda: 'Hakkında' }
const PALET = {
  rei: 'Rei',
  nord: 'Nord',
  dracula: 'Dracula',
  catppuccin: 'Catppuccin',
  solarized: 'Solarized',
  gruvbox: 'Gruvbox',
  'tokyo-night': 'Tokyo Night',
  'rose-pine': 'Rosé Pine',
  sakura: 'Sakura',
  matcha: 'Matcha',
}
const s = useKayit()
const { koyu } = useGorunum()
const rota = useRoute()
const bolum = computed(() => (String(rota.params.bolum) in BOLUM ? (String(rota.params.bolum) as keyof typeof BOLUM) : 'kimlik'))
const t = computed(() => s.k.tercih)
const ad = ref(t.value.ad)
const goster = ref(false)
const notSayisi = computed(() => Object.values(s.k.notlar).filter((n) => n.h).length)
const maske = computed(() => (goster.value ? s.kod : `${s.kod?.split('-').length === 4 ? `${s.kod.split('-')[0]}-` : ''}••••-••••-••••`))
function adKaydet() {
  if (!adGecerli(ad.value)) return
  s.tercih({ ad: ad.value })
  bildir('Ad kaydedildi', `Merhaba, ${ad.value}.`)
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
    bildir('Yedek yüklendi', `${s.yedekYukle(await d.text())} kayıt birleştirildi.`)
  } catch {
    bildir('Dosya okunamadı', 'Bu bir Temrin ya da Interview OS yedeği değil.')
  }
}
function kodAl() {
  goster.value = true
  void s.kodAl()
}
function baglandi() {
  ad.value = t.value.ad
  bildir('Cihaz bağlandı', 'Kayıtların birleşti.')
}
const yenile = () =>
  sor({
    baslik: 'Kod yenilensin mi?',
    metin: 'Öbür cihazlarında yeni kodu girmen gerekir. Eski koddaki kopya olduğu yerde kalır.',
    secimler: [{ ad: 'Vazgeç' }, { ad: 'Yenile', tur: 'ana', is: () => void s.kodAl() }],
  })
const ayir = () =>
  sor({
    baslik: 'Eşitleme kapansın mı?',
    metin: 'Bu cihazdaki kayıtların kalır. Kodu bir yere yazdıysan sonra yeniden bağlanabilirsin.',
    secimler: [{ ad: 'Vazgeç' }, { ad: 'Kapat', tur: 'ana', is: s.kodAyir }],
  })
const sil = () =>
  sor({
    baslik: 'Her şey silinsin mi?',
    metin: 'Mühürler, notlar, çizimler, yollar ve ayarlar bu cihazdan kalıcı olarak silinir.',
    secimler: [{ ad: 'Vazgeç' }, { ad: 'Hepsini sil', tur: 'tehlike', is: () => void s.hepsiniSil().then(() => git('/')) }],
  })
</script>
<template>
  <div class="ayarlar">
    <nav aria-label="Ayar bölümleri">
      <button v-for="(a, k) in BOLUM" :key="k" type="button" :aria-current="k === bolum" @click="git(`/ayarlar/${k}`)">{{ a }}</button>
    </nav>
    <div class="ayar-ici">
      <h1>{{ BOLUM[bolum] }}</h1>
      <template v-if="bolum === 'kimlik'">
        <section class="kutu">
          <h2>Adın</h2>
          <p>Selamlarken ve eşitleme kodunda kullanılır. Kullanıcı adı değildir, başkasında da olabilir.</p>
          <form @submit.prevent="adKaydet">
            <div class="satir-form"><AdAlani v-model="ad" /><button class="dugme" :disabled="!ad || ad === t.ad">Kaydet</button></div>
          </form>
        </section>
        <section class="kutu">
          <h2>Eşitleme kodu</h2>
          <template v-if="s.kod">
            <p>Öbür cihazında bu kodu gir. Kodu bilen kayıtlarını açabilir, kimseyle paylaşma.</p>
            <div class="kod-satiri">
              <code>{{ maske }}</code><Dugme @click="goster = !goster">{{ goster ? 'Gizle' : 'Göster' }}</Dugme
              ><Dugme @click="kopyala(s.kod!, 'Kod kopyalandı')">Kopyala</Dugme>
            </div>
            <dl>
              <dt>Durum</dt>
              <dd :class="{ hata: s.esit.durum === 'hata' }" role="status">
                {{
                  s.esit.durum === 'suruyor'
                    ? 'Eşitleniyor'
                    : s.esit.durum === 'hata'
                      ? s.esit.hata
                      : s.esit.son
                        ? `Eşitlendi, ${saat(s.esit.son)}`
                        : 'Bekliyor'
                }}
              </dd>
              <dt>Taşınan</dt>
              <dd>Mühürler, yollar, notlar, kodlar, ayarlar</dd>
              <dt>Taşınmayan</dt>
              <dd>Çizimler, bu cihazda kalır</dd>
              <dt>Güvenlik</dt>
              <dd>Cihazında şifrelenir. Ücretsiz textdb.dev servisinde yalnızca şifreli hali durur.</dd>
            </dl>
            <div class="dugmeler">
              <Dugme @click="s.esitle()">Şimdi eşitle</Dugme><Dugme @click="yenile">Kodu yenile</Dugme
              ><Dugme tur="sade" @click="ayir">Eşitlemeyi kapat</Dugme>
            </div>
          </template>
          <template v-else
            ><p>Üyelik, e-posta ya da parola yok. Bir kod alırsın, öbür cihazında girersin.</p>
            <div class="dugmeler">
              <Dugme tur="ana" @click="kodAl">Kod al</Dugme>
            </div></template
          >
        </section>
        <section class="kutu">
          <h2>Başka cihazın kodunu gir</h2>
          <KodGir @bagli="baglandi" />
        </section>
      </template>
      <template v-else-if="bolum === 'gorunum'">
        <section class="kutu">
          <h2>Renk</h2>
          <div class="paletler">
            <button
              v-for="(a, k) in PALET"
              :key="k"
              type="button"
              :class="{ dark: koyu }"
              :aria-pressed="k === t.palet"
              @click="s.tercih({ palet: k })"
            >
              <span :data-palette="k"><i /><i /><i /></span>{{ a }}
            </button>
          </div>
        </section>
        <section class="kutu">
          <h2>Yüzey</h2>
          <Secenekler
            ad="Yüzey"
            :secenekler="[
              ['cam', 'Cam'],
              ['sade', 'Sade'],
              ['yumusak', 'Yumuşak'],
              ['sert', 'Sert'],
            ]"
            :secili="t.yuzey"
            @sec="s.tercih({ yuzey: $event })"
          />
          <h2>Açık ya da koyu</h2>
          <Secenekler
            ad="Açık ya da koyu"
            :secenekler="[
              ['sistem', 'Cihaza göre'],
              ['acik', 'Açık'],
              ['koyu', 'Koyu'],
            ]"
            :secili="t.gorunum"
            @sec="s.tercih({ gorunum: $event })"
          />
          <h2>Günün vakti</h2>
          <Secenekler
            ad="Günün vakti"
            :secenekler="[
              ['oto', 'Saate göre'],
              ['sabah', 'Sabah'],
              ['ogle', 'Gündüz'],
              ['aksam', 'Akşam'],
              ['gece', 'Gece'],
            ]"
            :secili="t.vakit"
            @sec="s.tercih({ vakit: $event })"
          />
        </section>
      </template>
      <section v-else-if="bolum === 'davranis'" class="kutu">
        <Anahtar
          :acik="t.teknik"
          baslik="Nasıl çalışıyor?"
          metin="Her pencerenin altında, o ekranın hangi teknolojiyle ve neden öyle yapıldığını anlatır."
          @degis="t.teknik ? teknikKapat() : s.tercih({ teknik: true })"
        />
        <Anahtar
          :acik="t.kapanistaSor"
          baslik="Sekme kapanırken sor"
          metin="Temrin sekmesini kapatırken tarayıcı onay ister. Metnini tarayıcı belirler."
          @degis="s.tercih({ kapanistaSor: !t.kapanistaSor })"
        />
      </section>
      <template v-else-if="bolum === 'veri'">
        <section class="kutu">
          <h2>Yedek</h2>
          <p>
            {{ s.gecerli.length }} mühür ve {{ notSayisi }} not bu cihazda. Yüklenen yedek silmez, birleştirir. Eski Interview OS yedeği de
            olur.
          </p>
          <div class="dugmeler">
            <Dugme tur="ana" @click="indir">Yedeği indir</Dugme
            ><label class="dugme"><input class="gizli" type="file" accept="application/json,.json" @change="yukle" />Yedek yükle</label>
          </div>
        </section>
        <section class="kutu">
          <h2>Sıfırla</h2>
          <p>Önce yedek almanı öneririz. Eşitleme açıksa koddaki kopya silinmez.</p>
          <div class="dugmeler"><Dugme tur="tehlike" @click="sil">Her şeyi sil</Dugme></div>
        </section>
      </template>
      <template v-else>
        <div class="ortala">
          <Svg :kod="isaret(64, 'canli')" />
          <h2>Temrin</h2>
          <p>Bir beceriyi yerleştirmek için tekrar edilen alıştırma. Cevabını kimse notlamaz, öğrendiğine sen karar verirsin.</p>
        </div>
        <section class="kutu">
          <dl>
            <dt>Soru</dt>
            <dd>{{ SORULAR.length }}</dd>
            <dt>Ücret</dt>
            <dd>Yok, kaynak kodu açık</dd>
            <dt>Renkler</dt>
            <dd><a href="https://github.com/ramazandogna/rei-kit">rei-kit</a></dd>
            <dt>İletişim</dt>
            <dd><a href="https://ramazandogna.com">ramazandogna.com</a>, yeni işlere açık</dd>
          </dl>
        </section>
      </template>
    </div>
  </div>
</template>
