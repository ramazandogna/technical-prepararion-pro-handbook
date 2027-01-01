/**
 * Markdown soruları derler:
 *   content/sorular/<konu>/<id>.md -> public/veri/<id>.json   (soru açılınca inen dosya)
 *                                  -> src/uretilen/dizin.json (başlık listesi, uygulamayla gelir)
 * Kod renklendirmesi burada yapılır, tarayıcıya renklendirici inmez.
 */
import fs from 'node:fs'
import { join } from 'node:path'
import hljs from 'highlight.js'
import { Marked } from 'marked'

const KOK = join(import.meta.dirname, '..')
const SORULAR = join(KOK, 'content/sorular')
const GORSEL = join(KOK, 'content/kaynak/img')
const DIL = { jsx: 'javascript', tsx: 'typescript', vue: 'xml', html: 'xml', js: 'javascript', ts: 'typescript' }
const ONEM = { sart: 0, iyi: 1, ek: 2 }

const kacis = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

const md = new Marked({
  renderer: {
    code({ text, lang }) {
      const dil = DIL[lang] ?? lang
      const ic = dil && hljs.getLanguage(dil) ? hljs.highlight(text, { language: dil }).value : kacis(text)
      return `<pre tabindex="0"><code>${ic}</code></pre>`
    },
    image({ href, text }) {
      return `<img src="${kacis(href)}" alt="${kacis(text)}" loading="lazy">`
    },
  },
  extensions: [
    {
      // ==vurgu==
      name: 'vurgu',
      level: 'inline',
      start: (s) => s.indexOf('=='),
      tokenizer(s) {
        const m = /^==([^=\n]+)==/.exec(s)
        return m ? { type: 'vurgu', raw: m[0], tokens: this.lexer.inlineTokens(m[1]) } : undefined
      },
      renderer(t) {
        return `<span class="hl">${this.parser.parseInline(t.tokens)}</span>`
      },
    },
  ],
})

function onBilgi(metin) {
  const alan = {}
  for (const satir of metin.split('\n')) {
    const i = satir.indexOf(': ')
    const v = satir.slice(i + 2)
    alan[satir.slice(0, i)] = /^[[\d"]/.test(v) ? JSON.parse(v) : v
  }
  return alan
}

function bolumler(metin) {
  const b = {}
  let ad
  for (const satir of metin.split('\n')) {
    if (satir.startsWith('## ')) b[(ad = satir.slice(3).trim())] = ''
    else if (ad) b[ad] += satir + '\n'
  }
  return b
}

export function soruDerle(ham) {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(ham)
  if (!m) throw new Error('ön bilgi yok')
  const alan = onBilgi(m[1])
  const b = bolumler(m[2])
  const ek = ['Aklında kalsın', 'Tuzaklar', 'Devamı sorulabilir'].filter((a) => b[a]).map((a) => `### ${a}\n\n${b[a]}`)
  return {
    alan,
    icerik: {
      en: alan.soru_en,
      soru: md.parse(b.Soru),
      ipuclari: b['İpuçları']
        .trim()
        .split(/^\d+\. /m)
        .slice(1)
        .map((h) => md.parse(h.trim())),
      kisa: md.parse(b['Kısa cevap']),
      cevap: md.parse([b.Cevap, ...ek].join('\n')),
    },
  }
}

export function derle() {
  const veri = join(KOK, 'public/veri')
  const img = join(KOK, 'public/img')
  const uretilen = join(KOK, 'src/uretilen')
  for (const d of [veri, img]) fs.rmSync(d, { recursive: true, force: true })
  for (const d of [veri, img, uretilen]) fs.mkdirSync(d, { recursive: true })
  const dizin = []
  const gorseller = new Set()
  for (const konu of fs.readdirSync(SORULAR))
    for (const dosya of fs.readdirSync(join(SORULAR, konu)).filter((f) => f.endsWith('.md'))) {
      try {
        const { alan, icerik } = soruDerle(fs.readFileSync(join(SORULAR, konu, dosya), 'utf8'))
        const json = JSON.stringify(icerik)
        for (const g of json.matchAll(/src=\\"img\/([\w.-]+)/g)) gorseller.add(g[1])
        fs.writeFileSync(join(veri, `${alan.id}.json`), json)
        dizin.push({
          id: alan.id,
          baslik: alan.baslik,
          konu: alan.konu,
          zorluk: alan.zorluk,
          onem: alan.onem,
          dakika: alan.dakika,
          etiket: alan.etiketler.join(' '),
          // Eski uygulamadaki soru kimlikleri, ilerlemeyi taşımak için
          eski: alan.kaynaklar.filter((k) => k.startsWith('ios:')).map((k) => k.slice(4)),
        })
      } catch (e) {
        throw new Error(`${konu}/${dosya}: ${e.message}`)
      }
    }
  for (const g of gorseller) fs.copyFileSync(join(GORSEL, g), join(img, g))
  dizin.sort((a, b) => ONEM[a.onem] - ONEM[b.onem] || a.id.localeCompare(b.id))
  fs.writeFileSync(join(uretilen, 'dizin.json'), JSON.stringify(dizin))
  return { soru: dizin.length, gorsel: gorseller.size }
}

if (import.meta.main) console.log('derlendi', derle())
