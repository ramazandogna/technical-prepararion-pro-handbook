// content/sorular denetimi. Çalıştır: node scripts/icerik-kontrol.mjs [w1..w7]
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..', 'content')
const only = process.argv[2]
const owners = JSON.parse(readFileSync(join(root, 'kaynak/sahiplik.json'), 'utf8'))
const ENUM = {
  zorluk: ['kolay', 'orta', 'zor'],
  onem: ['sart', 'iyi', 'ek'],
  tur: ['kavram', 'kod', 'cikti', 'hata-bul', 'karsilastirma', 'tasarim', 'davranis', 'proje'],
}
const KEYS = ['id', 'baslik', 'soru_en', 'konu', 'zorluk', 'onem', 'tur', 'dakika', 'etiketler', 'kaynaklar', 'ilgili', 'sahip']
const SECTIONS = ['Soru', 'İpuçları', 'Kısa cevap', 'Cevap', 'Aklında kalsın']
const errors = [],
  seen = new Map(),
  used = new Map(),
  all = []

for (const konu of readdirSync(join(root, 'sorular'), { withFileTypes: true }).filter((d) => d.isDirectory())) {
  for (const f of readdirSync(join(root, 'sorular', konu.name)).filter((f) => f.endsWith('.md'))) {
    const where = `${konu.name}/${f}`
    const text = readFileSync(join(root, 'sorular', konu.name, f), 'utf8')
    const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text)
    if (!m) {
      errors.push([null, `${where}: ön bilgi bloğu yok`])
      continue
    }
    const q = {}
    for (const line of m[1].split('\n')) {
      const i = line.indexOf(': '),
        k = line.slice(0, i),
        v = line.slice(i + 2)
      try {
        q[k] = /^[[\d"]/.test(v) ? JSON.parse(v) : v
      } catch {
        errors.push([null, `${where}: ${k} JSON değil`])
      }
    }
    const bad = (t) => errors.push([q.sahip, `${where}: ${t}`])
    for (const k of KEYS) if (q[k] === undefined || q[k] === '') bad(`${k} eksik`)
    for (const [k, v] of Object.entries(ENUM)) if (!v.includes(q[k])) bad(`${k} geçersiz: ${q[k]}`)
    if (q.id + '.md' !== f) bad('dosya adı id ile aynı değil')
    if (q.konu !== konu.name) bad('konu klasörle aynı değil')
    if (seen.has(q.id)) bad(`id tekrar: ${seen.get(q.id)}`)
    seen.set(q.id, where)
    for (const s of q.kaynaklar ?? []) {
      if (/^(ios|sbe):/.test(s)) {
        if (!(s in owners)) bad(`bilinmeyen kaynak ${s}`)
        if (used.has(s)) bad(`${s} iki soruda: ${used.get(s)}`)
        used.set(s, where)
      }
    }
    const noCode = m[2].replace(/```[\s\S]*?```/g, '')
    if ((m[2].match(/^```/gm) ?? []).length % 2) bad('kod bloğu kapanmamış')
    const parts = Object.fromEntries(
      noCode
        .split(/^## /m)
        .slice(1)
        .map((p) => [p.slice(0, p.indexOf('\n')).trim(), p.slice(p.indexOf('\n')).trim()]),
    )
    for (const s of SECTIONS) if (!(s in parts)) bad(`"## ${s}" yok`)
    const hints = (parts['İpuçları']?.match(/^\d+\. /gm) ?? []).length
    if (hints < 3 || hints > 5) bad(`ipucu sayısı ${hints}, 3-5 olmalı`)
    const marks = (noCode.match(/==[^=\n]+==/g) ?? []).length
    if (marks < 1 || marks > 6) bad(`vurgu sayısı ${marks}, 1-6 olmalı`)
    if (q.tur === 'kod' && !/```/.test(m[2])) bad('kod sorusunda kod yok')
    for (const [, img] of m[2].matchAll(/!\[[^\]]*\]\(img\/([^)]+)\)/g))
      if (!existsSync(join(root, 'kaynak/img', img))) bad(`görsel yok ${img}`)
    all.push(q)
  }
}
const pending = new Set()
for (const q of all) for (const r of q.ilgili ?? []) if (!seen.has(r)) pending.add(`${q.id} -> ${r}`)
for (const [s, w] of Object.entries(owners)) if (!used.has(s)) errors.push([w, `taşınmadı: ${s}`])
const shown = errors.filter(([w]) => !only || w === only || w === null)
console.log(
  shown
    .slice(0, 60)
    .map(([w, t]) => `${w ?? '?'}  ${t}`)
    .join('\n'),
)
const mine = all.filter((q) => !only || q.sahip === only)
console.log(
  `${only ?? 'hepsi'}: ${mine.length} soru, ${shown.length} hata, ${Object.entries(owners).filter(([s, w]) => (!only || w === only) && used.has(s)).length}/${Object.values(owners).filter((w) => !only || w === only).length} kaynak taşındı, ${pending.size} bekleyen ilgili bağlantı`,
)
process.exit(shown.length ? 1 : 0)
