/**
 * vite build sonrasında her soru ve ekran için hazır HTML üretir (SSG).
 * Arama motoru ve JavaScript kapalı tarayıcı içeriği görür. Vue açılınca #app içini devralır.
 */
import fs from 'node:fs'
import { join } from 'node:path'

const KOK = join(import.meta.dirname, '..')
const DIST = join(KOK, 'dist')
const BASE = process.env.VITE_BASE ?? '/'
const kabuk = fs.readFileSync(join(DIST, 'index.html'), 'utf8')
const dizin = JSON.parse(fs.readFileSync(join(KOK, 'src/uretilen/dizin.json'), 'utf8'))
const kacis = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const duz = (h) =>
  h
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()

function sayfa(yol, { baslik, ozet, ic = '', bas = '' }) {
  const html = kabuk
    .replace(/<title>[^<]*<\/title>/, () => `<title>${kacis(baslik)} · Temrin</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + kacis(ozet))
    .replace('</head>', () => bas + '</head>')
    .replace('<div id="app"></div>', () => `<div id="app">${ic}</div>`)
  fs.mkdirSync(join(DIST, yol), { recursive: true })
  fs.writeFileSync(join(DIST, yol, 'index.html'), html)
}

for (const q of dizin) {
  const c = JSON.parse(fs.readFileSync(join(DIST, 'veri', `${q.id}.json`), 'utf8'))
  const kok = (h) => h.replaceAll('src="img/', `src="${BASE}img/`)
  sayfa(`soru/${q.id}`, {
    baslik: q.baslik,
    ozet: duz(c.kisa).slice(0, 155),
    bas: `<link rel="preload" href="${BASE}veri/${q.id}.json" as="fetch" crossorigin>`,
    ic: `<article class="on-sayfa"><h1>${kacis(q.baslik)}</h1>${kok(c.soru)}<details><summary>Cevap</summary>${kok(c.kisa + c.cevap)}</details></article>`,
  })
}
const liste = `<article class="on-sayfa"><h1>Kitaplık</h1><ul>${dizin.map((q) => `<li><a href="${BASE}soru/${q.id}/">${kacis(q.baslik)}</a></li>`).join('')}</ul></article>`
const EKRAN = { yollar: 'Yollar', kitaplik: 'Kitaplık', notlar: 'Notlar', gecmis: 'Geçmiş', ayarlar: 'Ayarlar' }
for (const [yol, ad] of Object.entries(EKRAN))
  sayfa(yol, { baslik: ad, ozet: `Temrin, ${ad.toLocaleLowerCase('tr')} ekranı.`, ic: yol === 'kitaplik' ? liste : '' })
// Bilinmeyen adres: GitHub Pages 404.html sunar, yönlendirici açılır
fs.copyFileSync(join(DIST, 'index.html'), join(DIST, '404.html'))
console.log('hazır sayfa', dizin.length + Object.keys(EKRAN).length)
