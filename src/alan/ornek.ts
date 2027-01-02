import { t } from '@/alan/dil'
import type { Icerik, Soru } from './sorular'

/** Öğreticinin sorusu ve notların ilk sayfası. Kitaplıkta listelenmez, puana ve seriye sayılmaz. */
export const ORNEK = 'hello-world'
export const ORNEK_SORU: Soru = {
  id: ORNEK,
  baslik: t('Hello world'),
  konu: 'javascript',
  zorluk: 'kolay',
  onem: 'ek',
  dakika: 2,
  etiket: t('örnek öğretici'),
  eski: [],
}
export const ORNEK_ICERIK: Icerik = {
  en: t('What does console.log return?'),
  soru: t(
    "<p>Bu kod ekrana ne yazar ve <code>sonuc</code> değişkeninin değeri ne olur?</p><pre><code>const sonuc = console.log('hello world')</code></pre>",
  ),
  ipuclari: [
    t('<p>Bir fonksiyonun <b>yaptığı iş</b> ile <b>döndürdüğü değer</b> ayrı şeylerdir.</p>'),
    t('<p><code>return</code> yazmayan bir fonksiyon ne döndürür?</p>'),
    t('<p>Tarayıcının konsolunda dene: yazının hemen altında bir satır daha çıkar.</p>'),
  ],
  kisa: t('<p>Ekrana <b>hello world</b> yazar. <code>sonuc</code> ise <code>undefined</code> olur.</p>'),
  cevap: t(
    '<p>Yazdırmak bir yan etkidir, dönüş değeri değildir. <code>console.log</code> bir şey döndürmediği için değişkene <code>undefined</code> atanır.</p><h3>Mülakatta nasıl söylersin</h3><p>“Fonksiyon konsola yazar ama değer döndürmez, bu yüzden <code>sonuc</code> <code>undefined</code> olur.”</p>',
  ),
}
export const ORNEK_NOT = t(
  '<b>Bu bir örnek not.</b> Üstüne yazabilir ya da silebilirsin.<br><br>console.log ekrana <mark data-renk="positive">yazar</mark> ama bir şey <mark data-renk="negative">döndürmez</mark>. Bu yüzden sonuç <mark data-renk="primary">undefined</mark> olur.<br><br><u>Mülakatta şunu unutma</u><ul><li>Yan etki ile dönüş değeri <b>ayrı</b> şeylerdir</li><li><mark data-renk="warning">return yoksa</mark> sonuç undefined olur</li></ul><b>Renkler ne işe yarar?</b><ul><li><mark data-renk="positive">Yeşil</mark> bildiğin yer</li><li><mark data-renk="negative">Kırmızı</mark> karıştırdığın yer</li><li><mark data-renk="warning">Sarı</mark> tekrar bakacağın yer</li><li><mark data-renk="primary">Mavi</mark> tanımlar</li></ul>',
)
