import { t } from './dil'
import { eskidenCevir, type EskiYedek } from './goc'
import { kayitOku, type Kayit } from './kayit'

/**
 * Kodla eşitleme. Hesap ve sunucumuz yok.
 *   yuva    = SHA-256(ön ek + kod)          kopyanın durduğu adres
 *   anahtar = PBKDF2(kod, 210 bin tur)      AES-GCM-256 anahtarı
 * Veri tarayıcıda şifrelenir. textdb.dev yalnızca şifreli metni görür. Ücretsiz ve garantisizdir,
 * bu yüzden asıl kayıt hep cihazdadır.
 */
const ADRES = 'https://textdb.dev/api/data/'
const SURUM = {
  yeni: { app: 'temrin', yuva: 'temrin/yuva/v1:', tuz: 'temrin/esitleme/v1' },
  // Eski Interview OS kodları da çalışsın diye okunur, üstüne hiç yazılmaz
  eski: { app: 'interview-os-sync', yuva: 'interview-os/slot/v1:', tuz: 'interview-os/sync/v1' },
} as const
type Surum = keyof typeof SURUM

const yaz = new TextEncoder()
const b64 = (b: Uint8Array) => {
  let s = ''
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000))
  return btoa(s)
}
const coz64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

export const EN_AZ_KOD = 6
const HARF = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'
/** XXXX-XXXX-XXXX, 58 bit */
export function sifreUret(): string {
  let r = ''
  while (r.length < 12) for (const x of crypto.getRandomValues(new Uint8Array(24))) if (x < 240 && r.length < 12) r += HARF[x % HARF.length]
  return [r.slice(0, 4), r.slice(4, 8), r.slice(8)].join('-')
}
/** Ad ile şifre tek bir eşitleme koduna döner. Aynı ikili her cihazda aynı kopyayı açar. */
export const sifredenKod = (ad: string, sifre: string) => `${ad.normalize('NFC').toLocaleUpperCase('tr')}-${sifre.normalize('NFC').trim()}`
export const kodUret = (ad: string) => sifredenKod(ad, sifreUret())
/** Şifre hem adres hem anahtar olduğu için kolay tahmin edilen kabul edilmez. Sorun yoksa boş döner. */
export function sifreSorunu(ad: string, sifre: string): string {
  const s = sifre.trim()
  if (s.length < 8) return t('En az 8 karakter olmalı.')
  if (!/\p{L}/u.test(s) || !/\d/.test(s)) return t('Hem harf hem sayı içermeli.')
  if (new Set(s).size < 5) return t('Aynı karakterleri çok tekrarlama.')
  if (ad.length > 2 && s.toLocaleLowerCase('tr').includes(ad.toLocaleLowerCase('tr'))) return t('Adını içermesin.')
  return ''
}
export const kodDuzelt = (k: string) => k.trim()

async function anahtarlar(kod: string, s: Surum) {
  const { yuva, tuz } = SURUM[s]
  const ozet = new Uint8Array(await crypto.subtle.digest('SHA-256', yaz.encode(yuva + kod)))
  const ham = await crypto.subtle.importKey('raw', yaz.encode(kod), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: yaz.encode(tuz), iterations: 210_000, hash: 'SHA-256' },
    ham,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
  return { adres: ADRES + [...ozet].map((b) => b.toString(16).padStart(2, '0')).join(''), key, app: SURUM[s].app }
}
const onbellek = new Map<string, ReturnType<typeof anahtarlar>>()
const anahtar = (kod: string, s: Surum) => {
  const k = `${s}:${kod}`
  let a = onbellek.get(k)
  if (!a) onbellek.set(k, (a = anahtarlar(kod, s)))
  return a
}

async function iste(adres: string, init?: RequestInit): Promise<Response> {
  for (let deneme = 0; ; deneme++)
    try {
      const r = await fetch(adres, { ...init, cache: 'no-store', signal: AbortSignal.timeout(20_000) })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r
    } catch {
      if (deneme) throw new Error(t('Eşitleme servisine ulaşılamadı. Kayıtların bu cihazda duruyor.'))
    }
}

async function oku(kod: string, s: Surum): Promise<unknown> {
  const { adres, key, app } = await anahtar(kod, s)
  const metin = (await (await iste(adres)).text()).trim()
  if (!metin) return null
  try {
    const z = JSON.parse(metin) as { app: string; iv: string; ct: string }
    if (z.app !== app) throw new Error('biçim')
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: coz64(z.iv) }, key, coz64(z.ct))))
  } catch {
    throw new Error(t('Bu koddaki kopya okunamadı.'))
  }
}

/** Koddaki kopyayı getirir. Yeni kopya yoksa aynı kodun eski uygulamadaki kopyasına bakar. */
export async function indir(kod: string, eskiyeBak: boolean): Promise<Kayit | null> {
  const ham = await oku(kod, 'yeni')
  if (ham !== null) {
    const k = kayitOku(ham)
    if (!k) throw new Error(t('Bu koddaki kopya okunamadı.'))
    return k
  }
  if (!eskiyeBak) return null
  const eski = await oku(kod, 'eski')
  return eski ? eskidenCevir(eski as EskiYedek) : null
}

export async function yukle(kod: string, k: Kayit): Promise<void> {
  const { adres, key, app } = await anahtar(kod, 'yeni')
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, yaz.encode(JSON.stringify(k))))
  await iste(adres, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ app, v: 1, iv: b64(iv), ct: b64(ct) }),
  })
}
