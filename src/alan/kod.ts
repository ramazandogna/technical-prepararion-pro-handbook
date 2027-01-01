/** Kod alanı: diller, kısayol tuşları, hafif renklendirme ve yazım yardımı */
export const ORNEK: Record<string, string> = {
  React: '// cevabını burada dene\nfunction App() {\n  return (\n    <div>\n      \n    </div>\n  )\n}',
  HTML: '<div>\n  <p>Merhaba</p>\n</div>',
  CSS: '.kart {\n  display: grid;\n  gap: 12px;\n}',
  JS: 'const log = () => {\n  \n}',
  TS: 'type Props = { count: number }',
  Java: 'int count = 0;',
  Vue: '<template>\n  <p>Merhaba</p>\n</template>',
  SQL: 'select id\nfrom users\nwhere active = true;',
}
export const TUSLAR: Record<string, string[]> = {
  React: ['<', '>', '{', '(', '=>', '/', "'"],
  HTML: ['<', '>', '/', '=', '"', '<div>', '<p>'],
  CSS: ['{', ':', ';', '.', '(', 'px'],
  JS: ['{', '(', '[', '=>', ';', "'", '`'],
  TS: ['{', '(', ':', '<', '=>', '|', "'"],
  Java: ['{', '(', ';', '"', '=', '<', '->'],
  Vue: ['<', '>', '/', '{{', '"', ':', '@'],
  SQL: ['(', '*', '=', "'", ',', ';'],
}
const kacis = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const PARCA =
  /(\/\/[^\n]*|--[^\n]*|<!--[\s\S]*?-->)|("[^"\n]*"|'[^'\n]*'|`[^`]*`)|(<\/?[A-Za-z][\w-]*|\/?>)|\b(const|let|function|return|type|class|new|int|void|public|if|else|for|import|export|from|select|where|and|join|on)\b|\b(\d+)\b/g

export function renklendir(kod: string): string {
  let sonuc = ''
  let p = 0
  for (const m of kod.matchAll(PARCA)) {
    const sinif = m[1] ? 'yorum' : m[2] ? 'metin' : m[3] ? 'etiket' : m[4] ? 'anahtar' : 'sayi'
    sonuc += `${kacis(kod.slice(p, m.index))}<span class="r-${sinif}">${kacis(m[0])}</span>`
    p = m.index + m[0].length
  }
  return `${sonuc}${kacis(kod.slice(p))}\n`
}

const BOS_ETIKET = /^(br|img|input|hr|meta|link)$/
/** Son yazılan karaktere göre kapanış ve girinti ekler. i: imlecin yeri. */
export function tamamla(dil: string, metin: string, i: number): { metin: string; imlec: number } {
  const once = metin.slice(0, i)
  const sonra = metin.slice(i)
  const harf = once.slice(-1)
  // Otomatik eklenmiş kapanışın üstüne yazınca ikincisi oluşmasın
  if (/[)}\]]/.test(harf) && sonra.startsWith(harf)) return { metin: once + sonra.slice(1), imlec: i }
  let kapanis = { '{': '}', '(': ')', '[': ']' }[harf] ?? ''
  let girinti = ''
  if (harf === '>' && /HTML|Vue|React/.test(dil)) {
    const m = /<([A-Za-z][\w-]*)[^<>/]*>$/.exec(once)
    if (m?.[1] && !BOS_ETIKET.test(m[1])) kapanis = `</${m[1]}>`
  }
  if (harf === '\n') {
    const satir = once.slice(0, -1).split('\n').pop() ?? ''
    girinti = /^\s*/.exec(satir)?.[0] ?? ''
    if (/[{(>[]$/.test(satir)) {
      if (/^(<\/|[})\]])/.test(sonra)) kapanis = `\n${girinti}`
      girinti += '  '
    }
  }
  return { metin: once + girinti + kapanis + sonra, imlec: i + girinti.length }
}
