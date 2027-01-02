// Derlenen siteye çevrimdışı çalışmayı ekler: soru paketi ve dist/sw.js
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const DIST = 'dist'
const ozet = (s) => createHash('sha256').update(s).digest('hex').slice(0, 10)
const sorular = readdirSync(join(DIST, 'veri')).filter((f) => f.endsWith('.json') && !f.startsWith('paket-'))
const paket = JSON.stringify(
  Object.fromEntries(sorular.map((f) => [f.slice(0, -5), JSON.parse(readFileSync(join(DIST, 'veri', f), 'utf8'))])),
)
const paketAdi = `veri/paket-${ozet(paket)}.json`
writeFileSync(join(DIST, paketAdi), paket)

const varlik = readdirSync(join(DIST, 'assets')).filter((f) => !f.endsWith('.woff2') || /-(latin|latin-ext|extra)-wght/.test(f))
const kabuk = ['./', 'favicon.svg', ...varlik.map((f) => `assets/${f}`)]
const gorsel = readdirSync(join(DIST, 'img'), { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name).slice(DIST.length + 1))
const sablon = readFileSync('scripts/sw-sablon.js', 'utf8')
const surum = ozet(sablon + kabuk.join() + readFileSync(join(DIST, 'index.html'), 'utf8'))
writeFileSync(
  join(DIST, 'sw.js'),
  sablon
    .replace('__SURUM__', surum)
    .replace('__PAKET__', paketAdi)
    .replace('__KABUK__', JSON.stringify(kabuk))
    .replace('__GORSEL__', JSON.stringify(gorsel)),
)
console.log(
  `çevrimdışı: ${kabuk.length} dosya, ${sorular.length} soru, ${gorsel.length} görsel, paket ${Math.round(paket.length / 1024)} kB`,
)
