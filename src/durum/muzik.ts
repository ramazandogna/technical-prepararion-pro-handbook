import { reactive, watch } from 'vue'
import { t } from '@/alan/dil'
import { cozumle, parcaAdresi, type Parca } from '@/alan/youtube'
import { bildir } from './os'

/**
 * Müzik: YouTube'un kendi oynatıcısı küçük bir pencerede durur, çentikten yönetilir.
 * YouTube koşulları gereği oynatıcı gizlenmez ve 200 pikselden küçük olmaz. Betiği ilk parçaya kadar inmez.
 */
interface Oynatici {
  loadVideoById(id: string): void
  loadPlaylist(o: { list: string; listType: 'playlist' }): void
  playVideo(): void
  pauseVideo(): void
  nextVideo(): void
  getPlaylist(): string[] | null
  getPlaylistIndex(): number
  getVideoData(): { title?: string }
  setVolume(n: number): void
  destroy(): void
}
interface YT {
  Player: new (e: HTMLElement, o: object) => Oynatici
}
declare global {
  interface Window {
    YT?: YT
    onYouTubeIframeAPIReady?: () => void
  }
}
const ANAHTAR = 'temrin-muzik'
function oku(): { sira: Parca[]; no: number; ses: number } {
  try {
    const h = JSON.parse(localStorage.getItem(ANAHTAR) ?? '{}') as { sira?: unknown; no?: unknown; ses?: unknown }
    const sira = (Array.isArray(h.sira) ? (h.sira as Partial<Parca>[]) : [])
      .filter((p) => (p?.tur === 'video' || p?.tur === 'liste') && typeof p.id === 'string' && /^[\w-]{10,64}$/.test(p.id))
      .map((p) => ({ tur: p.tur!, id: p.id!, ad: typeof p.ad === 'string' ? p.ad.slice(0, 200) : undefined }))
    return {
      sira,
      no: Math.min(Math.max(0, Number(h.no) || 0), Math.max(0, sira.length - 1)),
      ses: Math.min(100, Number(h.ses ?? 70) || 0),
    }
  } catch {
    return { sira: [], no: 0, ses: 70 }
  }
}
export const muzik = reactive({
  ...oku(),
  /** çentikteki yönetim paneli */
  panel: false,
  /** oynatıcı penceresi ekranda */
  acik: false,
  caliyor: false,
  /** listede çalan videonun adı */
  simdi: '',
})
watch(
  () => [muzik.sira, muzik.no, muzik.ses],
  () => {
    try {
      localStorage.setItem(ANAHTAR, JSON.stringify({ sira: muzik.sira, no: muzik.no, ses: muzik.ses }))
    } catch {
      /* sıra bu oturumda kalır */
    }
  },
  { deep: true },
)
export const parcaAdi = (p?: Parca) => p?.ad ?? (p?.tur === 'liste' ? t('Çalma listesi') : t('YouTube videosu'))

let betik: Promise<YT> | undefined
function betikAl(): Promise<YT> {
  return (betik ??= new Promise<YT>((tamam, hata) => {
    if (window.YT?.Player) return tamam(window.YT)
    window.onYouTubeIframeAPIReady = () => tamam(window.YT!)
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.onerror = () => {
      betik = undefined
      s.remove()
      hata(new Error('youtube'))
    }
    document.head.append(s)
  }))
}
let oynatici: Oynatici | null = null
let hazir = false
function yukle() {
  const p = muzik.sira[muzik.no]
  if (!p || !oynatici || !hazir) return
  muzik.simdi = ''
  if (p.tur === 'liste') oynatici.loadPlaylist({ list: p.id, listType: 'playlist' })
  else oynatici.loadVideoById(p.id)
}
/** Pencere ekrana gelince çağrılır */
export async function oynaticiKur(yer: HTMLElement) {
  try {
    const YT = await betikAl()
    if (!yer.isConnected) return
    oynatici = new YT.Player(yer, {
      host: 'https://www.youtube-nocookie.com',
      width: '100%',
      height: '100%',
      playerVars: { playsinline: 1, rel: 0, autoplay: 1 },
      events: {
        onReady: () => {
          hazir = true
          oynatici?.setVolume(muzik.ses)
          yukle()
        },
        onStateChange: ({ data }: { data: number }) => {
          muzik.caliyor = data === 1 || data === 3
          if (data === 1) {
            muzik.simdi = oynatici?.getVideoData().title ?? ''
            const p = muzik.sira[muzik.no]
            if (p?.tur === 'video' && muzik.simdi) p.ad = muzik.simdi
          }
          if (data === 0 && listeBitti()) sonraki()
        },
        onError: () => {
          const ad = parcaAdi(muzik.sira[muzik.no])
          const son = muzik.no >= muzik.sira.length - 1
          bildir(t('Bu video burada açılmıyor'), son ? ad : t('{0}. Sıradakine geçildi.', ad))
          if (!son) sonraki()
        },
      },
    })
  } catch {
    bildir(t('YouTube’a ulaşılamadı'), t('Bağlantını kontrol edip yeniden dene.'))
    muzikKapat()
  }
}
function listeBitti() {
  const l = oynatici?.getPlaylist()
  return muzik.sira[muzik.no]?.tur !== 'liste' || !l?.length || oynatici!.getPlaylistIndex() >= l.length - 1
}
export function oynaticiBirak() {
  oynatici?.destroy()
  oynatici = null
  hazir = false
  muzik.caliyor = false
  muzik.simdi = ''
}
export function parcaCal(n: number) {
  muzik.no = n
  if (muzik.acik) yukle()
  else muzik.acik = true
}
export function calDurdur() {
  if (!muzik.acik) return parcaCal(muzik.no)
  if (muzik.caliyor) oynatici?.pauseVideo()
  else oynatici?.playVideo()
}
export function sonraki() {
  // Çalma listesinin içinde önce listenin sonraki videosu
  if (!listeBitti()) return oynatici?.nextVideo()
  if (muzik.no < muzik.sira.length - 1) parcaCal(muzik.no + 1)
}
export const onceki = () => muzik.no > 0 && parcaCal(muzik.no - 1)
export function sesAyarla(n: number) {
  muzik.ses = n
  oynatici?.setVolume(n)
}
export function muzikKapat() {
  muzik.acik = false
  muzik.caliyor = false
}
export function parcaSil(n: number) {
  const calan = n === muzik.no
  muzik.sira.splice(n, 1)
  if (n < muzik.no || muzik.no >= muzik.sira.length) muzik.no = Math.max(0, muzik.no - 1)
  if (!muzik.sira.length) muzikKapat()
  else if (calan && muzik.acik) yukle()
}
/** Bağlantıyı sıraya ekler. İlk parçaysa hemen açar. false: YouTube bağlantısı değil. */
export function parcaEkle(metin: string): boolean {
  const p = cozumle(metin)
  if (!p) return false
  muzik.sira.push(p)
  const n = muzik.sira.length - 1
  if (!muzik.acik) parcaCal(n)
  const yeni = muzik.sira[n]!
  void fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(parcaAdresi(p))}`)
    .then((r) => (r.ok ? (r.json() as Promise<{ title?: string }>) : null))
    .then((j) => j?.title && (yeni.ad ??= j.title))
    .catch(() => null)
  return true
}
