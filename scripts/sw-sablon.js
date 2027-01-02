/* Çevrimdışı kullanım. Derlemede scripts/cevrimdisi.mjs doldurur, dist/sw.js olur. */
const SURUM = '__SURUM__'
/** Uygulamanın kendisi: açılış sayfası, kod, stil ve Latin yazı tipleri */
const KABUK = __KABUK__
/** Bütün sorular tek dosyada, adı içeriğiyle değişir */
const PAKET = '__PAKET__'
const GORSEL = __GORSEL__
const K = `temrin-kabuk-${SURUM}`
const V = 'temrin-veri'
/** Sunucunun Vary başlığı saklanan dosyayı bulmayı engellemesin */
const HER = { ignoreVary: true }

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(K).then((c) => c.addAll(KABUK.map((u) => new Request(u, u === './' ? { cache: 'reload' } : {})))))
})
// Yeni sürüm, açık sekmeler kapanınca devralır: çalışan sayfanın parçaları ayağının altından çekilmez
self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const a of await caches.keys()) if (a.startsWith('temrin-kabuk-') && a !== K) await caches.delete(a)
      await self.clients.claim()
    })(),
  )
})

async function paketIndir() {
  const c = await caches.open(V)
  if (await c.match(PAKET, HER)) return
  const r = await fetch(PAKET)
  if (!r.ok) return
  for (const [id, icerik] of Object.entries(await r.json()))
    await c.put(
      `veri/${encodeURIComponent(id)}.json`,
      new Response(JSON.stringify(icerik), { headers: { 'content-type': 'application/json' } }),
    )
  await c.addAll(GORSEL)
  // İşaret en sona konur: yarıda kesilen indirme sonraki açılışta yeniden denenir
  for (const eski of await c.keys()) if (eski.url.includes('/veri/paket-')) await c.delete(eski)
  await c.put(PAKET, new Response('1'))
}
self.addEventListener('message', (e) => {
  if (e.data === 'paket') e.waitUntil(paketIndir().catch(() => null))
})

async function sayfa(istek) {
  const sakli = () => caches.match('./', { ...HER, cacheName: K })
  let z
  try {
    // Çekmeyen bağlantıda beyaz ekranda beklenmez
    const gec = new Promise((_, r) => (z = setTimeout(r, 4000)))
    return await Promise.race([fetch(istek), gec])
  } catch {
    return (await sakli()) ?? Response.error()
  } finally {
    clearTimeout(z)
  }
}
async function soru(istek, e) {
  const c = await caches.open(V)
  const sakli = await c.match(istek, HER)
  const yeni = fetch(istek).then(async (r) => {
    if (r.ok) await c.put(istek, r.clone())
    return r
  })
  if (!sakli) return yeni
  e.waitUntil(yeni.catch(() => null))
  return sakli
}
async function dosya(istek) {
  const sakli = await caches.match(istek, HER)
  if (sakli) return sakli
  const r = await fetch(istek)
  if (r.ok && /\/(assets|img|uygulamalar)\//.test(istek.url)) {
    const k = r.clone()
    void caches.open(K).then((c) => c.put(istek, k))
  }
  return r
}
self.addEventListener('fetch', (e) => {
  const { request: r } = e
  // Eşitleme, YouTube ve başka siteler tarayıcıya kalır
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return
  if (r.mode === 'navigate') e.respondWith(sayfa(r))
  else if (/\/veri\/[^/]+\.json$/.test(r.url)) e.respondWith(soru(r, e))
  else e.respondWith(dosya(r))
})
