/** content/surumler.json tek kaynaktır: uygulama onu gösterir, bu betik CHANGELOG.md dosyasını ondan yazar. */
import fs from 'node:fs'
import { join } from 'node:path'

const KOK = join(import.meta.dirname, '..')
const surumler = JSON.parse(fs.readFileSync(join(KOK, 'content/surumler.json'), 'utf8'))
const BOLUM = [
  ['yeni', 'Added'],
  ['degisen', 'Changed'],
  ['giden', 'Removed'],
]
export const metin =
  '# Changelog\n\nWritten by `npm run surum` from `content/surumler.json`. Edit that file, not this one.\n' +
  surumler
    .map(
      (s) =>
        `\n## ${s.no} (${s.tarih})\n\n${s.ad[1]}\n` +
        BOLUM.filter(([k]) => s[k].length)
          .map(([k, ad]) => `\n### ${ad}\n\n${s[k].map((m) => `- ${m[1]}\n`).join('')}`)
          .join(''),
    )
    .join('')
if (process.argv[1] === import.meta.filename) fs.writeFileSync(join(KOK, 'CHANGELOG.md'), metin)
