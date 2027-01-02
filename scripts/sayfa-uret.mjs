/**
 * vite build sonrasında her soru, konu, yol ve ekran için hazır HTML üretir (SSG).
 * Arama motoru, yapay zekâ ve JavaScript kapalı tarayıcı içeriği görür. Vue açılınca #app içini devralır.
 * Konu adları, yollar ve İngilizce metinler uygulamanın kendi modüllerinden okunur, burada ikinci kez yazılmaz.
 */
import fs from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'

const KOK = join(import.meta.dirname, '..')
const DIST = join(KOK, 'dist')
const BASE = process.env.VITE_BASE ?? '/'
// Vercel kendi alan adını verir. Site taşınınca SITE_URL yeni adresi gösterir, eski kopya ona işaret eder.
const SITE = (
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}/`
    : `https://ramazandogna.github.io${BASE}`)
).replace(/\/?$/, '/')

const vite = await createServer({ root: KOK, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { SORULAR, KONU, KONULAR, ZORLUK, konuBasligi } = await vite.ssrLoadModule('/src/alan/sorular.ts')
const { YOLLAR, YOL_IDLER, yolKur, hazirSeviyeler, durakAdi } = await vite.ssrLoadModule('/src/alan/yollar.ts')
const { EN } = await vite.ssrLoadModule('/src/alan/sozluk.ts')
await vite.close()
const EN_BASLIK = JSON.parse(fs.readFileSync(join(KOK, 'content/basliklar-en.json'), 'utf8'))

const kabuk = fs.readFileSync(join(DIST, 'index.html'), 'utf8')
const kacis = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const duz = (h) =>
  h
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
/** Arama sonucunda görünen özet: kelime ortasından kesilmez */
const ozetle = (m) => (m.length <= 155 ? m : `${m.slice(0, 154).replace(/\s+\S*$/, '')}…`)
const bag = (yol, ad) => `<a href="${BASE}${yol}">${kacis(ad)}</a>`
const liste = (ogeler) => `<ul>${ogeler.map((o) => `<li>${o}</li>`).join('')}</ul>`
const govde = (ic) => `<article class="on-sayfa">${ic}</article>`

const YAZAR = { '@type': 'Person', name: 'Ramazan Doğan', url: 'https://ramazandogna.com' }
const kirinti = (...b) => ({
  '@type': 'BreadcrumbList',
  itemListElement: b.map(([ad, yol], i) => ({ '@type': 'ListItem', position: i + 1, name: ad, item: SITE + yol })),
})
const haritada = []

/** yol sonunda / taşır. harita: false olan sayfa kişiseldir, arama motoruna verilmez. */
function sayfa(yol, { baslik, ozet, ic = '', bas = '', veri = [], dil = 'tr', esler = '', harita = true, tam = false }) {
  const ad = kacis(tam ? baslik : `${baslik} · Temrin`)
  const adres = SITE + yol
  const meta = harita
    ? `<link rel="canonical" href="${adres}">${esler}<meta property="og:type" content="website"><meta property="og:site_name" content="Temrin"><meta property="og:title" content="${ad}"><meta property="og:description" content="${kacis(ozet)}"><meta property="og:url" content="${adres}"><meta property="og:locale" content="${dil === 'en' ? 'en_US' : 'tr_TR'}"><meta property="og:image" content="${SITE}og-${dil}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`
    : '<meta name="robots" content="noindex">'
  const jsonld = veri.length
    ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': veri }).replace(/</g, '\\u003c')}</script>`
    : ''
  const html = kabuk
    .replace('<html lang="tr"', `<html lang="${dil}"`)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${ad}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*/, (_, a) => a + kacis(ozet))
    .replace('</head>', () => `${meta}${jsonld}${bas}</head>`)
    .replace('<div id="app"></div>', () => `<div id="app">${ic}</div>`)
  fs.mkdirSync(join(DIST, yol), { recursive: true })
  fs.writeFileSync(join(DIST, yol, 'index.html'), html)
  if (harita) haritada.push(yol)
}

const konudakiler = new Map(KONULAR.map((k) => [k, SORULAR.filter((q) => q.konu === k)]))

// ---- sorular ----
for (const q of SORULAR) {
  const c = JSON.parse(fs.readFileSync(join(DIST, 'veri', `${q.id}.json`), 'utf8'))
  const kok = (h) => h.replaceAll('src="img/', `src="${BASE}img/`)
  const komsu = konudakiler.get(q.konu)
  const no = komsu.indexOf(q)
  const sonraki = Array.from({ length: Math.min(5, komsu.length - 1) }, (_, i) => komsu[(no + i + 1) % komsu.length])
  sayfa(`soru/${q.id}/`, {
    baslik: q.baslik,
    ozet: ozetle(duz(c.kisa)),
    bas: `<link rel="preload" href="${BASE}veri/${q.id}.json" as="fetch" crossorigin>`,
    veri: [
      {
        '@type': 'Quiz',
        name: q.baslik,
        url: `${SITE}soru/${q.id}/`,
        inLanguage: 'tr',
        about: { '@type': 'Thing', name: konuBasligi(q.konu) },
        educationalLevel: ZORLUK[q.zorluk],
        isAccessibleForFree: true,
        author: YAZAR,
        hasPart: [
          {
            '@type': 'Question',
            eduQuestionType: 'Flashcard',
            name: q.baslik,
            text: duz(c.soru),
            acceptedAnswer: { '@type': 'Answer', text: duz(c.kisa) },
          },
        ],
      },
      kirinti(['Kitaplık', 'kitaplik/'], [KONU[q.konu], `kitaplik/${q.konu}/`], [q.baslik, `soru/${q.id}/`]),
    ],
    ic: govde(
      `<nav>${bag('', 'Temrin')} / ${bag('kitaplik/', 'Kitaplık')} / ${bag(`kitaplik/${q.konu}/`, KONU[q.konu])}</nav><h1>${kacis(q.baslik)}</h1><p lang="en"><i>${kacis(c.en)}</i></p>${kok(c.soru)}<h2>Kısa cevap</h2>${kok(c.kisa)}<details><summary>Ayrıntılı cevap</summary>${kok(c.cevap)}</details><h2>${kacis(KONU[q.konu])} konusundan başka sorular</h2>${liste(sonraki.map((x) => bag(`soru/${x.id}/`, x.baslik)))}`,
    ),
  })
}

// ---- konular ve kitaplık ----
for (const [k, qs] of konudakiler) {
  const baslik = konuBasligi(k)
  const yol = `kitaplik/${k}/`
  sayfa(yol, {
    baslik,
    ozet: ozetle(
      `${qs.length} ${baslik.toLocaleLowerCase('tr')}, ipucu ve cevaplarıyla ücretsiz. Cevabını önce sen yaz, sonra karşılaştır.`,
    ),
    veri: [
      {
        '@type': 'CollectionPage',
        name: baslik,
        url: SITE + yol,
        inLanguage: 'tr',
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: qs.length,
          itemListElement: qs.map((q, i) => ({ '@type': 'ListItem', position: i + 1, name: q.baslik, url: `${SITE}soru/${q.id}/` })),
        },
      },
      kirinti(['Kitaplık', 'kitaplik/'], [KONU[k], yol]),
    ],
    ic: govde(
      `<nav>${bag('', 'Temrin')} / ${bag('kitaplik/', 'Kitaplık')}</nav><h1>${kacis(baslik)}</h1><p>Mülakatlarda sorulan ${qs.length} soru. Her birinin ipuçları, kısa cevabı ve ayrıntılı anlatımı var.</p>${liste(qs.map((q) => `${bag(`soru/${q.id}/`, q.baslik)} (${ZORLUK[q.zorluk].toLocaleLowerCase('tr')})`))}`,
    ),
  })
}
const konuListesi = () => liste([...konudakiler].map(([k, qs]) => `${bag(`kitaplik/${k}/`, konuBasligi(k))} (${qs.length})`))
sayfa('kitaplik/', {
  baslik: 'Yazılım mülakat soruları ve cevapları',
  ozet: `${KONULAR.length} konuda ${SORULAR.length} yazılım mülakat sorusu: React, JavaScript, Java, Spring, veritabanı, algoritma, sistem tasarımı ve yapay zekâ.`,
  veri: [kirinti(['Kitaplık', 'kitaplik/'])],
  ic: govde(
    `<nav>${bag('', 'Temrin')}</nav><h1>Yazılım mülakat soruları ve cevapları</h1>${konuListesi()}<h2>Bütün sorular</h2>${liste(SORULAR.map((q) => bag(`soru/${q.id}/`, q.baslik)))}`,
  ),
})

// ---- yollar ----
const yolBasligi = (y) => `${YOLLAR[y].ad} mülakatına hazırlık yolu`
for (const y of YOL_IDLER) {
  const duraklar = yolKur(y, hazirSeviyeler(y))
  const adim = duraklar.reduce((n, d) => n + d.ids.length, 0)
  const soru = new Map(SORULAR.map((q) => [q.id, q]))
  sayfa(`yollar/${y}/`, {
    baslik: yolBasligi(y),
    ozet: ozetle(
      `${YOLLAR[y].ad} mülakatı için ${duraklar.length} durak, ${adim} soru. Nereden başlayacağını düşünmeden sırayla çalış, istersen yolu kendine göre değiştir.`,
    ),
    veri: [kirinti(['Yollar', 'yollar/'], [YOLLAR[y].ad, `yollar/${y}/`])],
    ic: govde(
      `<nav>${bag('', 'Temrin')} / ${bag('yollar/', 'Yollar')}</nav><h1>${kacis(yolBasligi(y))}</h1>${duraklar.map((d, i) => `<h2>${i + 1}. ${kacis(durakAdi(d))}</h2>${liste(d.ids.map((id) => bag(`soru/${id}/`, soru.get(id).baslik)))}`).join('')}`,
    ),
  })
}
sayfa('yollar/', {
  baslik: 'Yazılım mülakatına hazırlık yolları',
  ozet: 'Frontend, backend, full stack ve Spring mülakatları için hazır çalışma yolları. Birini seç, konu ağırlıklarını kendine göre ayarla.',
  veri: [kirinti(['Yollar', 'yollar/'])],
  ic: govde(
    `<nav>${bag('', 'Temrin')}</nav><h1>Yazılım mülakatına hazırlık yolları</h1>${liste(YOL_IDLER.map((y) => bag(`yollar/${y}/`, yolBasligi(y))))}`,
  ),
})

// ---- kişisel ekranlar ve örnek ----
for (const [yol, ad] of [
  ['notlar/', 'Notlar'],
  ['gecmis/', 'Geçmiş'],
  ['ayarlar/', 'Ayarlar'],
  ['soru/hello-world/', 'Hello world'],
])
  sayfa(yol, { baslik: ad, ozet: `Temrin, ${ad} ekranı.`, harita: false })

// ---- ana sayfa, iki dilde ----
const esler = `<link rel="alternate" hreflang="tr" href="${SITE}"><link rel="alternate" hreflang="en" href="${SITE}en/"><link rel="alternate" hreflang="x-default" href="${SITE}">`
const ANA = {
  tr: {
    baslik: 'Temrin: yazılım mülakatlarına çalış',
    h1: 'Yazılım mülakatlarına çalış',
    ozet: `Yazılım mülakatlarına yazarak çalış. ${SORULAR.length} soru, ipuçları, cevaplar, React’ten Java’ya hazır yollar. Ücretsiz, üyelik yok.`,
    giris:
      'Temrin, teknik mülakata hazırlananlar için ücretsiz bir çalışma masası. Soruyu okur, cevabını kendin yazar, takılınca ipucu alır, sonra cevapla karşılaştırırsın.',
    sss: [
      [
        'Yazılım mülakatına nasıl çalışmalıyım?',
        'Cevabı okumak yerine önce kendin yaz. Soruyu oku, cevabını kendi cümlelerinle yaz, takılırsan ipucu al, sonra karşılaştır. Temrin bu sırayı her soruda uygular ve çalıştığın günleri takvimde gösterir.',
      ],
      ['Hangi konular var?', `${KONULAR.length} konuda ${SORULAR.length} soru: ${KONULAR.map((k) => KONU[k]).join(', ')}.`],
      ['Ücretli mi, üye olmam gerekiyor mu?', 'Hayır. Ücretsiz, açık kaynak ve üyeliksiz. Notların ve ilerlemen kendi cihazında durur.'],
      [
        'Nereden başlayacağımı bilmiyorum, ne yapayım?',
        'Hazır yollardan birini seç: frontend, backend, full stack ya da Spring. Yol soruları önem sırasıyla önüne getirir. İstersen yol izlemeden kendi listeni de kurabilirsin.',
      ],
      [
        'Soruları İngilizce çalışabilir miyim?',
        'Evet. Mülakat dilini İngilizce seçince her soru İngilizce sorulur, arayüz Türkçe kalabilir. İpuçları ve cevaplar şimdilik Türkçe.',
      ],
    ],
    konular: 'Konular',
    yollar: 'Hazır yollar',
    sorular: 'Sık sorulanlar',
  },
  en: {
    baslik: EN['Temrin: yazılım mülakatlarına çalış'],
    h1: 'Practise for software engineering interviews',
    ozet: `Practise for software interviews by writing your answers. ${SORULAR.length} questions with hints, ready-made paths, free and with no account.`,
    giris:
      'Temrin is a free study desk for technical interviews. Read the question, write your own answer, take a hint when you get stuck, then compare. The interface and questions are in English and Turkish; hints and answers are in Turkish for now.',
    sss: [
      [
        'How should I prepare for a software engineering interview?',
        'Write the answer yourself before reading one. Read the question, answer in your own words, take a hint if you are stuck, then compare. Temrin follows this order for every question and shows your days on a calendar.',
      ],
      [
        'Which topics are covered?',
        `${SORULAR.length} questions across ${KONULAR.length} topics: ${KONULAR.map((k) => EN[KONU[k]] ?? KONU[k]).join(', ')}.`,
      ],
      [
        'Is it free, and do I need an account?',
        'It is free, open source and has no accounts. Your notes and progress stay on your own device.',
      ],
      [
        'Is everything available in English?',
        'The interface, question titles and questions are in English. Hints and answers are in Turkish for now.',
      ],
    ],
    konular: 'Topics',
    yollar: 'Ready-made paths',
    sorular: 'FAQ',
  },
}
function anaSayfa(dil) {
  const a = ANA[dil]
  const en = dil === 'en'
  const ad = (m) => (en ? (EN[m] ?? m) : m)
  const yol = en ? 'en/' : ''
  sayfa(yol, {
    baslik: a.baslik,
    tam: true,
    dil,
    esler,
    ozet: a.ozet,
    veri: [
      {
        '@type': 'WebApplication',
        name: 'Temrin',
        url: SITE + yol,
        description: a.ozet,
        applicationCategory: 'EducationalApplication',
        operatingSystem: 'Web',
        inLanguage: ['tr', 'en'],
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        author: YAZAR,
      },
      {
        '@type': 'FAQPage',
        inLanguage: dil,
        mainEntity: a.sss.map(([s, c]) => ({ '@type': 'Question', name: s, acceptedAnswer: { '@type': 'Answer', text: c } })),
      },
    ],
    ic: govde(
      `<nav>${en ? bag('', 'Türkçe') : bag('en/', 'English')}</nav><h1>${a.h1}</h1><p>${kacis(a.giris)}</p><h2>${a.konular}</h2>${
        en
          ? [...konudakiler]
              .map(([k, qs]) => `<h3>${kacis(ad(KONU[k]))}</h3>${liste(qs.slice(0, 5).map((q) => bag(`soru/${q.id}/`, EN_BASLIK[q.id])))}`)
              .join('')
          : konuListesi()
      }<h2>${a.yollar}</h2>${liste(YOL_IDLER.map((y) => bag(`yollar/${y}/`, ad(YOLLAR[y].ad))))}<h2>${a.sorular}</h2>${a.sss.map(([s, c]) => `<h3>${kacis(s)}</h3><p>${kacis(c)}</p>`).join('')}`,
    ),
  })
}
anaSayfa('tr')
anaSayfa('en')

// Bilinmeyen adres: GitHub Pages 404.html sunar, yönlendirici açılır
fs.writeFileSync(join(DIST, '404.html'), kabuk.replace('</head>', '<meta name="robots" content="noindex"></head>'))

// ---- arama motoru ve yapay zekâ için dizinler ----
fs.writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${haritada.map((y) => `<url><loc>${SITE}${y}</loc></url>`).join('\n')}\n</urlset>\n`,
)
fs.writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`)
fs.writeFileSync(
  join(DIST, 'llms.txt'),
  `# Temrin

> ${ANA.tr.ozet}

${ANA.tr.giris}

In English: ${ANA.en.giris}

Her soru sayfasında sorunun Türkçesi ve İngilizcesi, kısa cevap ve ayrıntılı cevap düz HTML olarak bulunur.

## Konular

${[...konudakiler].map(([k, qs]) => `- [${konuBasligi(k)}](${SITE}kitaplik/${k}/): ${qs.length} soru`).join('\n')}

## Hazır yollar

${YOL_IDLER.map((y) => `- [${yolBasligi(y)}](${SITE}yollar/${y}/)`).join('\n')}

## Sık sorulanlar

${ANA.tr.sss.map(([s, c]) => `### ${s}\n\n${c}`).join('\n\n')}
`,
)
console.log('hazır sayfa', haritada.length)
