import { reactive, watch } from 'vue'
import { t } from '@/alan/dil'
import { cozumle, parcaAdresi, type Parca } from '@/alan/youtube'
import { bildir } from './os'

/**
 * Müzik: YouTube'un kendi oynatıcısı Müzik penceresinde durur, düğmeleri bizimdir ve video sarılmaz.
 * YouTube koşulları gereği oynatıcı gizlenmez ve 200 pikselden küçük olmaz. Betiği ilk parçaya kadar inmez.
 */
interface Oynatici {
  loadVideoById(id: string): void
  loadPlaylist(o: { list: string; listType: 'playlist' }): void
  playVideo(): void
  pauseVideo(): void
  nextVideo(): void
  previousVideo(): void
  playVideoAt(n: number): void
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
/** mini: köşede yalnızca video. orta: sıra ve düğmelerle. genis: büyük video. */
export type MuzikBoyu = 'mini' | 'orta' | 'genis'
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
  /** pencere ekranda */
  acik: false,
  boy: 'orta' as MuzikBoyu,
  /** YouTube oynatıcısı indi, pencere kapanana kadar durur */
  yuklu: false,
  caliyor: false,
  /** çalma listesinin içi: videolar ve çalanın yeri */
  liste: [] as string[],
  listeNo: 0,
  /** videoların adları, göründükçe öğrenilir */
  adlar: {} as Record<string, string>,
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
  muzik.liste = []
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
      // Sarma çubuğu, tam ekran ve klavye kısayolları kapalı: dinlenir, kurcalanmaz
      playerVars: { playsinline: 1, rel: 0, autoplay: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3 },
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
            if (p?.tur === 'liste') listeyiOku()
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
function listeyiOku() {
  muzik.liste = oynatici?.getPlaylist() ?? []
  muzik.listeNo = Math.max(0, oynatici?.getPlaylistIndex() ?? 0)
  const id = muzik.liste[muzik.listeNo]
  if (id && muzik.simdi) muzik.adlar[id] = muzik.simdi
  // Yalnızca çalanın çevresindeki adlar sorulur, uzun listede yüzlerce istek gitmez
  for (const v of muzik.liste.slice(Math.max(0, muzik.listeNo - 2), muzik.listeNo + 10))
    if (!muzik.adlar[v]) void adSor(parcaAdresi({ tur: 'video', id: v })).then((ad) => ad && (muzik.adlar[v] ??= ad))
}
const adSor = (adres: string) =>
  fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(adres)}`)
    .then((r) => (r.ok ? (r.json() as Promise<{ title?: string }>) : null))
    .then((j) => j?.title)
    .catch(() => undefined)
export function oynaticiBirak() {
  oynatici?.destroy()
  oynatici = null
  hazir = false
  muzik.caliyor = false
  muzik.simdi = ''
}
export function parcaCal(n: number) {
  muzik.no = n
  muzik.acik = true
  if (muzik.yuklu) yukle()
  else muzik.yuklu = true
}
export const listedenCal = (n: number) => oynatici?.playVideoAt(n)
export function calDurdur() {
  if (!muzik.yuklu) return parcaCal(muzik.no)
  if (muzik.caliyor) oynatici?.pauseVideo()
  else oynatici?.playVideo()
}
export function sonraki() {
  // Çalma listesinin içinde önce listenin sonraki videosu
  if (!listeBitti()) return oynatici?.nextVideo()
  if (muzik.no < muzik.sira.length - 1) parcaCal(muzik.no + 1)
}
export function onceki() {
  if (muzik.liste.length && muzik.listeNo > 0) return oynatici?.previousVideo()
  if (muzik.no > 0) parcaCal(muzik.no - 1)
}
export function sesAyarla(n: number) {
  muzik.ses = n
  oynatici?.setVolume(n)
}
export function muzikKapat() {
  muzik.acik = false
  muzik.yuklu = false
  muzik.caliyor = false
}
/** Simge ve kart: kapalıysa açar, çalarken küçültür (video görünür kalmalı), çalmıyorsa kapatır */
export function muzikAcKapa() {
  if (!muzik.acik) Object.assign(muzik, { acik: true, boy: 'orta' })
  else if (muzik.boy === 'mini') muzik.boy = 'orta'
  else if (muzik.yuklu) muzik.boy = 'mini'
  else muzik.acik = false
}
export function parcaSil(n: number) {
  const calan = n === muzik.no
  muzik.sira.splice(n, 1)
  if (n < muzik.no || muzik.no >= muzik.sira.length) muzik.no = Math.max(0, muzik.no - 1)
  if (!muzik.sira.length) muzik.yuklu = muzik.caliyor = false
  else if (calan && muzik.yuklu) yukle()
}
/** Bağlantıyı sıraya ekler. İlk parçaysa hemen açar. false: YouTube bağlantısı değil. */
export function parcaEkle(metin: string): boolean {
  const p = cozumle(metin)
  if (!p) return false
  muzik.sira.push(p)
  const n = muzik.sira.length - 1
  if (!muzik.yuklu) parcaCal(n)
  const yeni = muzik.sira[n]!
  void adSor(parcaAdresi(p)).then((ad) => ad && (yeni.ad ??= ad))
  return true
}
