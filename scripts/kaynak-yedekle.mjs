// Dış kaynakları değiştirmeden content/kaynak altına alır ve her kaynak soruyu bir sahibe bağlar.
// Çalıştır: node scripts/kaynak-yedekle.mjs
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import vm from 'node:vm'

const root = join(import.meta.dirname, '..')
const github = join(root, '..')
const out = join(root, 'content/kaynak')

const own = []
const tracks = join(root, 'src/content/tracks')
for (const f of readdirSync(tracks).sort()) {
  const t = (await import(pathToFileURL(join(tracks, f)).href)).default
  for (const m of t.modules) for (const q of m.questions) own.push({ grup: t.id, modul: m.id, ...q })
}

const sbe = join(github, 'strong-be-interview/src')
const ctx = { QB: { be: { cats: [], qs: [] }, fe: { cats: [], qs: [] } } }
vm.createContext(ctx)
for (const f of readdirSync(join(sbe, 'data')).sort()) vm.runInContext(readFileSync(join(sbe, 'data', f), 'utf8'), ctx)
const images = JSON.parse(readFileSync(join(sbe, 'images.json'), 'utf8'))
const strong = ['be', 'fe'].flatMap((m) =>
  ctx.QB[m].qs.map((q) => ({ grup: `${m}/${q.c}`, ...q, gorseller: images.filter(([id]) => id === q.id).map(([, dosya, aciklama]) => ({ dosya, aciklama })) })),
)

const OWNERS = {
  w1: ['react', 'nextjs', 'vue', 'fe/react', 'fe/next', 'fe/vue'],
  w2: ['javascript', 'typescript', 'cs-fundamentals', 'fe/js', 'fe/ts', 'fe/coding', 'be/dsa'],
  w3: ['frontend', 'testing', 'security', 'fe/browser', 'fe/arch', 'fe/integ', 'fe/test', 'be/sec', 'be/test'],
  w4: ['operating-systems', 'computer-architecture', 'languages-compilers', 'be/jvm', 'be/lang', 'be/oop', 'be/conc', 'be/spring'],
  w5: ['backend', 'databases', 'networking', 'be/data', 'be/api'],
  w6: ['system-design', 'devops', 'be/arch', 'be/ops', 'fe/cs'],
  w7: ['ai-engineering', 'behavioral', 'interview-process', 'japan-career'],
}
const ownerOf = (g) => Object.keys(OWNERS).find((w) => OWNERS[w].includes(g))

const write = (name, data) => writeFileSync(join(out, name), JSON.stringify(data, null, 1) + '\n')
write('interview-os.json', own)
write('strong-be-interview.json', strong)
const sahiplik = Object.fromEntries([...own.map((q) => [`ios:${q.id}`, ownerOf(q.grup)]), ...strong.map((q) => [`sbe:${q.id}`, ownerOf(q.grup)])])
if (Object.values(sahiplik).includes(undefined)) throw new Error('sahipsiz kaynak grubu var')
write('sahiplik.json', sahiplik)
for (const w of Object.keys(OWNERS)) write(`${w}.json`, [...own.map((q) => ({ kaynak: `ios:${q.id}`, ...q })), ...strong.map((q) => ({ kaynak: `sbe:${q.id}`, ...q }))].filter((q) => sahiplik[q.kaynak] === w))

mkdirSync(join(out, 'img'), { recursive: true })
for (const [, f] of images) copyFileSync(join(sbe, 'img', f), join(out, 'img', f))

// Kişisel notlar (me, nuri, evidence) bilerek alınmaz: bu depo yayına açılır.
const cs = join(github, 'computer-science')
const docs = ['toy-browser-engine/README.md', 'layout-thrashing-experiment/README.md', 'layout-thrashing-experiment/test.html', 'fullstack-interview-prep/README.md',
  ...readdirSync(join(cs, 'fullstack-interview-prep')).filter((d) => /^0\d-/.test(d)).map((d) => `fullstack-interview-prep/${d}/README.md`),
  ...readdirSync(join(cs, 'software-engineering-roadmap/gates')).map((f) => `software-engineering-roadmap/gates/${f}`),
  ...['utils/helpers.ts', 'utils/sequential_vs_parallel.ts', 'pages/PredictEventLoop.tsx'].map((f) => `hands-on-build-drills/1-write-debounce-and-throttle/src/${f}`)]
for (const d of docs) { const to = join(out, 'repolar', d); mkdirSync(dirname(to), { recursive: true }); copyFileSync(join(cs, d), to) }
console.log({ interviewOs: own.length, strongBe: strong.length, gorsel: images.length, belge: docs.length })
