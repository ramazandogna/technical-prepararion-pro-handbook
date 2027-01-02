/** Kötü söz süzgeci. Harf değiştirme, araya nokta koyma ve harf uzatma numaralarını da görür. */

/** Sözcüğün başında aranan kökler. Türkçe ekle uzar, o yüzden sonu serbesttir. */
const KOK =
  'amcik aminako amk amq bok dalyarak dangalak gavat gerizekal gotver hasiktir hassiktir ibne kahpe kaltak kancik orospu oruspu pezeven salak serefsiz sik siktir surtuk yarrak yavsak asshole bastard bitch bullshit cunt dickhead faggot fuck motherfuck nigga nigger retard shit slut whore'.split(
    ' ',
  )
/** Türkçe harfiyle yazılınca küfür, harfsiz yazılınca temiz olabilenler: "got it", "pic", "Amina" */
const HARFIYLE = ['göt', 'piç', 'amına']
/** Kökle başlayan temiz sözcükler */
const TEMIZ = 'boks bokeh shitake sikinti sikca siklik sikildi sikilma sikma sikayet sikke sikh salaka'.split(' ')
const HARF: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  i̇: 'i',
  î: 'i',
  '1': 'i',
  '!': 'i',
  '|': 'i',
  ö: 'o',
  '0': 'o',
  ş: 's',
  $: 's',
  '5': 's',
  ü: 'u',
  û: 'u',
  â: 'a',
  '@': 'a',
  '4': 'a',
  '3': 'e',
  '7': 't',
}
const kucuk = (s: string) => s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase()
const sade = (s: string) => [...kucuk(s)].map((c) => HARF[c] ?? (/\p{L}/u.test(c) ? c : '')).join('')
const tekle = (s: string, enAz: number) => s.replace(/(.)\1+/gu, (d, c: string) => (d.length >= enAz ? c : d))

function kotuSozcuk(ham: string): boolean {
  const k = kucuk(ham)
  if (HARFIYLE.some((x) => k.startsWith(x)) && !k.startsWith('götür')) return true
  const s = sade(ham)
  // "sıkıntı" ve "şık": ı ya da ş ile yazılınca başka sözcüktür
  const h = [...ham].filter((c) => /\p{L}/u.test(c))
  const baska = /[şŞ]/.test(h[0] ?? '') || /[ıI]/.test(h[1] ?? '')
  const bicim = [s, tekle(s, 3)]
  return KOK.some((x) => {
    if (x.startsWith('sik') && baska) return x === 'siktir' && s.startsWith(x) && !ham.includes('ı')
    // "book" ile "bok" karışmasın diye çift harf yalnızca uzun köklerde teke iner
    return (bicim.some((b) => b.startsWith(x)) || (x.length > 3 && tekle(s, 2).startsWith(x))) && !TEMIZ.some((y) => s.startsWith(y))
  })
}
export function kotuMu(metin: string): boolean {
  const l = metin.split(/\s+/).filter(Boolean)
  if (l.some((s) => kotuSozcuk(s) || s.split(/[^\p{L}\p{N}!@$|]+/u).some(kotuSozcuk))) return true
  if (l.some((s, i) => i > 0 && l[i - 1]!.length > 3 && kotuSozcuk(l[i - 1]! + s))) return true
  // "s i k t i r": tek harfli sözcükler yan yana okunur
  let d = ''
  for (const s of [...l, '--']) {
    if (sade(s).length === 1) d += s
    else {
      if (d.length > 2 && kotuSozcuk(d)) return true
      d = ''
    }
  }
  return false
}
