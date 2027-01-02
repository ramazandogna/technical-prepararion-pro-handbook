/** YouTube bağlantısını sıraya konacak parçaya çevirir */
export interface Parca {
  tur: 'video' | 'liste'
  id: string
  ad?: string
}
const SITE = /^(?:www\.|m\.|music\.)?(?:youtube\.com|youtube-nocookie\.com|youtu\.be)$/
const VIDEO = /^[\w-]{11}$/
export function cozumle(metin: string): Parca | null {
  const x = metin.trim()
  if (VIDEO.test(x)) return { tur: 'video', id: x }
  let u: URL
  try {
    u = new URL(/^https?:\/\//i.test(x) ? x : `https://${x}`)
  } catch {
    return null
  }
  if (!SITE.test(u.hostname)) return null
  const liste = u.searchParams.get('list')
  const yol = u.pathname.split('/').filter(Boolean)
  const v = u.hostname === 'youtu.be' ? yol[0] : (u.searchParams.get('v') ?? (/^(shorts|live|embed|v)$/.test(yol[0] ?? '') ? yol[1] : null))
  // RD ile başlayanlar YouTube'un kişiye özel karışımıdır, başka sitede açılmaz: yalnızca videosu alınır
  if (liste && /^[\w-]{10,}$/.test(liste) && !liste.startsWith('RD')) return { tur: 'liste', id: liste }
  return v && VIDEO.test(v) ? { tur: 'video', id: v } : null
}
export const parcaAdresi = (p: Parca) =>
  p.tur === 'liste' ? `https://www.youtube.com/playlist?list=${p.id}` : `https://www.youtube.com/watch?v=${p.id}`
