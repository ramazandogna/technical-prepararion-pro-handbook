const IZINLI = new Set(['B', 'STRONG', 'U', 'I', 'EM', 'MARK', 'BR', 'DIV', 'P', 'UL', 'OL', 'LI', 'CODE', 'PRE'])
const SIL = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'TEMPLATE', 'SVG', 'MATH', 'NOSCRIPT'])
export const RENKLER = ['warning', 'positive', 'negative', 'primary'] as const
export type Renk = (typeof RENKLER)[number]

/** Not HTML'i yalnızca yazı biçimi taşır. Başka etiket, özellik ve bağlantı düşer, metni kalır. */
export function temizle(html: string): string {
  const belge = new DOMParser().parseFromString(html, 'text/html')
  const gez = (ust: Element) => {
    for (const e of [...ust.children]) {
      if (SIL.has(e.tagName.toUpperCase())) {
        e.remove()
        continue
      }
      gez(e)
      if (!IZINLI.has(e.tagName)) {
        e.replaceWith(...e.childNodes)
        continue
      }
      const renk = e.tagName === 'MARK' ? e.getAttribute('data-renk') : null
      for (const a of [...e.attributes]) e.removeAttribute(a.name)
      if (renk && (RENKLER as readonly string[]).includes(renk)) e.setAttribute('data-renk', renk)
    }
  }
  gez(belge.body)
  return belge.body.innerHTML
}
export const duzMetin = (html: string) =>
  (new DOMParser().parseFromString(html.replace(/<(br|div|p|li)\b/gi, ' <$1'), 'text/html').body.textContent ?? '')
    .replace(/\s+/g, ' ')
    .trim()
export const metindenHtml = (m: string) => m.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, '<br>')
