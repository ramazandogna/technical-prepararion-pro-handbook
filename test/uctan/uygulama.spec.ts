import { expect, test as temel, type Page } from '@playwright/test'

/** Her testte konsol hatası ve yatay taşma da denetlenir */
const test = temel.extend<{ temiz: void }>({
  temiz: [
    async ({ page }, kullan) => {
      const hatalar: string[] = []
      page.on('pageerror', (e) => hatalar.push(e.message))
      page.on('console', (m) => m.type() === 'error' && hatalar.push(m.text()))
      await kullan()
      expect(hatalar).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
      expect(
        await page.evaluate(() => {
          const g = document.querySelector('.govde')
          return g ? g.scrollWidth - g.clientWidth : 0
        }),
      ).toBeLessThanOrEqual(1)
    },
    { auto: true },
  ],
})
const hazir = (page: Page) => page.waitForFunction(() => document.querySelector('.os.hazir') && !document.querySelector('.perde'))
const pencere = (page: Page) => page.locator('.pencere:not(.pencere-leave-active)')

const telefonda = (page: Page) => page.viewportSize()!.width <= 860
/** Uygulamayı geniş ekranda dock’tan, telefonda alt çubuktan ya da Menü’den açar */
async function ac(page: Page, id: string) {
  if (!telefonda(page)) return page.locator(`.os > .dock [data-id=${id}]`).click()
  // Soru ekranında alt çubuğun yerini cevap düğmeleri alır, oradan üstteki geri ile çıkılır
  if (page.url().includes('/soru/')) await page.getByRole('button', { name: /^Geri dön/ }).click()
  const sekme = page.locator(`.sekmeler [data-id=${id}]`)
  if (await sekme.count()) return sekme.click()
  await page.getByRole('button', { name: 'Menü', exact: true }).click()
  await page.locator(`.menu-sayfasi [data-uygulama=${id}]`).click()
}
const adim = (page: Page, baslik: string) => expect(page.getByRole('heading', { name: baslik, level: 1 })).toBeVisible()
async function devam(page: Page, sonraki: string) {
  await page.getByRole('button', { name: 'Devam', exact: true }).click()
  await adim(page, sonraki)
}
async function adGir(page: Page) {
  await page.goto('./')
  await hazir(page)
  await page.getByRole('button', { name: 'Başlayalım' }).click()
  await page.getByLabel('Adın').fill('Ada')
}
async function kur(page: Page, bicim = /^Full stack \d/, ogretici = false) {
  await adGir(page)
  await devam(page, 'Merhaba, Ada')
  await page.getByRole('button', { name: 'Hazırlayalım' }).click()
  await adim(page, 'Rengini seç')
  await devam(page, 'Arka planını seç')
  if (!telefonda(page)) await devam(page, 'Dock nasıl tepki versin?')
  await devam(page, 'Nasıl okumak istersin?')
  await devam(page, 'Nasıl çalışmak istersin?')
  await page.getByRole('button', { name: bicim }).click()
  await page.getByRole('button', { name: 'Masamı aç' }).click()
  await expect(page.locator('.kurulum')).toHaveCount(0)
  // İlk kurulumdan sonra öğretici kendiliğinden gelir
  if (!ogretici) await page.getByRole('button', { name: 'Gerek yok' }).click()
}

test('masaüstü pencerenin arkasında kalır, pencere kapanınca öne gelir', async ({ page }) => {
  await kur(page)
  await ac(page, 'kitap')
  await expect(pencere(page)).toHaveAttribute('data-uyg', 'kitap')
  await expect(page.locator('.masa')).toHaveClass(/arkada/)
  await expect(page.locator('.masa')).toBeAttached()
  if (telefonda(page)) await ac(page, 'masa')
  else await page.getByRole('button', { name: 'Pencereyi kapat' }).click()
  await expect(page.locator('.pencere')).toHaveCount(0)
  await expect(page.locator('.masa')).not.toHaveClass(/arkada/)
})

test('künye ayarlarda ekranda kalır', async ({ page }) => {
  await kur(page)
  // Telefonda bölümler tam ekrandır, künye bölüm listesinin altındadır
  for (const b of telefonda(page) ? [''] : ['kimlik', 'gorunum', 'davranis', 'veri', 'hakkinda']) {
    await page.goto(`./ayarlar/${b}`)
    await hazir(page)
    await page.locator('.govde').evaluate((g) => g.scrollTo(0, g.scrollHeight))
    await expect(page.locator('.kunye')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.kunye')).toContainText('Ramazan Doğan')
  }
})

test('yol düzenlenir, kaydedilmeden değişmez, başka yola geçilir', async ({ page }) => {
  await kur(page)
  await ac(page, 'yol')
  await page.locator('.atlas .yurunen').click()
  const ozet = page.locator('.ekran-basi p')
  const once = await ozet.innerText()
  await page.getByRole('button', { name: 'Düzenle' }).click()
  await page.locator('.seviyeler > div').filter({ hasText: 'React' }).first().getByRole('button').first().click()
  await page.getByRole('button', { name: 'Vazgeç' }).click()
  await expect(ozet).toHaveText(once)
  await page.getByRole('button', { name: 'Düzenle' }).click()
  await page.locator('.seviyeler > div').filter({ hasText: 'React' }).first().getByRole('button').first().click()
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await expect(ozet).not.toHaveText(once)
  await page.getByRole('button', { name: 'Geri dön: Yollar' }).click()
  await page.locator('.atlas button').nth(3).click()
  await page.getByRole('button', { name: 'Bu yolla devam et' }).first().click()
  await page.getByRole('button', { name: 'Geri dön: Yollar' }).click()
  await expect(page.locator('.atlas button').nth(3)).toContainText('Bu yoldasın')
})

test('çizim kalemle çizilir ve sayfa yenilenince durur', async ({ page }) => {
  await kur(page)
  await page.getByRole('button', { name: 'Başla', exact: true }).click()
  await page.getByRole('button', { name: 'Çiz', exact: true }).click()
  const t = page.locator('.tahta')
  await t.scrollIntoViewIfNeeded()
  const k = (await t.boundingBox())!
  await page.mouse.move(k.x + 40, k.y + 40)
  await page.mouse.down()
  await page.mouse.move(k.x + 160, k.y + 120, { steps: 8 })
  await page.mouse.up()
  await expect(page.getByRole('button', { name: 'Çizimi sil' })).toBeEnabled()
  await page.waitForTimeout(300)
  await page.reload()
  await hazir(page)
  await expect(page.getByRole('button', { name: 'Çizimi sil' })).toBeEnabled()
})

test('ad ve şifre iki cihazı birleştirir, sunucuya yalnızca şifreli metin gider', async ({ page, browser }, bilgi) => {
  const depo = new Map<string, string>()
  const sahte = (p: Page) =>
    p.route('https://textdb.dev/**', async (r) => {
      const u = r.request().url()
      if (r.request().method() === 'POST' || r.request().method() === 'PUT') depo.set(u, r.request().postData() ?? '')
      await r.fulfill({ status: 200, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: depo.get(u) ?? '' })
    })
  await sahte(page)
  await kur(page)
  // Şifresiz kurulan cihaz hiçbir yere bir şey göndermez
  expect(depo.size).toBe(0)
  await page.goto('./ayarlar/kimlik')
  await hazir(page)
  const ac = page.getByRole('button', { name: 'Eşitlemeyi aç' })
  await page.getByLabel('Şifre', { exact: true }).fill('kisa1')
  await ac.click()
  await expect(page.locator('#sifre-not')).toHaveText('En az 8 karakter olmalı.')
  await page.getByLabel('Şifre', { exact: true }).fill('mavi-deniz-42')
  await ac.click()
  await expect(page.locator('dd[role=status]')).toContainText('Eşitlendi', { timeout: 10_000 })
  // Tırnak şifreli metinde geçemez, rastgele harfler yanıltmasın
  expect([...depo.values()].join()).not.toMatch(/\\?"(ad|tercih|muhurler)\\?"/)

  const ikinci = await (await browser.newContext({ ...bilgi.project.use })).newPage()
  await sahte(ikinci)
  await adGir(ikinci)
  await ikinci.getByRole('button', { name: /^Bütün cihazlarımda/ }).click()
  await ikinci.getByLabel('Şifre', { exact: true }).fill('mavi-deniz-42')
  await ikinci.getByRole('button', { name: 'Devam', exact: true }).click()
  await ikinci.getByRole('button', { name: 'Evet, benim' }).click({ timeout: 10_000 })
  await adim(ikinci, 'Yeniden hoş geldin, Ada')
  await ikinci.getByRole('button', { name: 'Masamı aç' }).click()
  await expect(ikinci.locator('.kart-yol')).toContainText('Full stack')
  await ikinci.context().close()
})

test('soru bağlantısı kurulumsuz açılır, arama ve koyu görünüm çalışır', async ({ page }) => {
  await page.goto('./kitaplik')
  await hazir(page)
  await page.getByRole('button', { name: /^React, \d+ soru/ }).click()
  await page.locator('.satirlar .satir').first().click()
  await expect(page.locator('.metin').first()).toBeVisible()
  await page.getByRole('button', { name: 'Ara', exact: true }).click()
  await page.getByRole('combobox').fill('koyu')
  await page.keyboard.press('Enter')
  await expect(page.locator('html')).toHaveClass(/dark/)
})

test('hazır sayfa JavaScript olmadan da okunur', async ({ browser, baseURL }, bilgi) => {
  const b = await browser.newContext({ ...bilgi.project.use, javaScriptEnabled: false, baseURL })
  const p = await b.newPage()
  await p.goto('./kitaplik/')
  const bag = p.locator('a[href*="/soru/"]').first()
  await expect(bag).toBeVisible()
  await bag.click()
  await expect(p.locator('h1')).toBeVisible()
  await b.close()
})

test('yol seçmeden, Kitaplık’tan kurulan listeyle çalışılır', async ({ page }) => {
  await kur(page, /^Kendim seçerim/)
  await expect(page).toHaveURL(/\/kitaplik/)
  await page.getByRole('button', { name: /^React, \d+ soru/ }).click()
  await page
    .getByRole('button', { name: /^Listeye ekle/ })
    .nth(2)
    .click()
  await page
    .getByRole('button', { name: /^Listeye ekle/ })
    .nth(4)
    .click()
  await ac(page, 'masa')
  await expect(page.locator('.kart-yol')).toContainText('0 / 2 soru')
  await page.getByRole('button', { name: 'Başla', exact: true }).click()
  await expect(page.getByRole('button', { name: /^Geri dön/ })).toHaveAccessibleName(/listem/i)
  await ac(page, 'yol')
  await page.locator('.atlas button').first().click()
  await expect(page.locator('.z-yaprak')).toHaveCount(2)
  await page
    .getByRole('button', { name: /^Listeden çıkar/ })
    .first()
    .click()
  await expect(page.locator('.z-yaprak')).toHaveCount(1)
  // Hazır yola geçmek listeyi silmez
  const kartlar = page.locator('.atlas button')
  await page.getByRole('button', { name: 'Geri dön: Yollar' }).click()
  await kartlar.nth(3).click()
  await page.getByRole('button', { name: 'Bu yolla devam et' }).first().click()
  await page.getByRole('button', { name: 'Geri dön: Yollar' }).click()
  await expect(kartlar.nth(3)).toContainText('Bu yoldasın')
  await expect(kartlar.first()).toContainText('1 soru')
})

test('kurulumda seçilen görünüm anında uygulanır ve kalır', async ({ page }) => {
  const kok = page.locator('html')
  await page.route('https://textdb.dev/**', (r) =>
    r.fulfill({ status: 200, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: '' }),
  )
  await adGir(page)
  // İlk kez şifre belirleyen de aynı akışta sürer
  await page.getByRole('button', { name: /^Bütün cihazlarımda/ }).click()
  await page.getByRole('button', { name: 'Güçlü bir şifre öner' }).click()
  await devam(page, 'Merhaba, Ada')
  await page.getByRole('button', { name: 'Hazırlayalım' }).click()
  await page.getByRole('button', { name: 'Sakura' }).click()
  await page.getByRole('button', { name: 'Koyu', exact: true }).click()
  await expect(kok).toHaveAttribute('data-palette', 'sakura')
  await devam(page, 'Arka planını seç')
  await page.getByRole('button', { name: 'İzmir' }).click()
  await expect(page.locator('.os > .canli .yelken')).toBeAttached()
  if (!telefonda(page)) {
    await devam(page, 'Dock nasıl tepki versin?')
    await page.getByRole('button', { name: /^Eğilme/ }).click()
  }
  await devam(page, 'Nasıl okumak istersin?')
  await page.getByRole('button', { name: /Source Serif/ }).click()
  await page.getByRole('button', { name: 'Çok büyük' }).click()
  await devam(page, 'Nasıl çalışmak istersin?')
  await page.getByRole('button', { name: 'Masamı aç' }).click()
  await page.reload()
  await hazir(page)
  await expect(kok).toHaveClass(/dark/)
  if (!telefonda(page)) await expect(page.locator('.os > .dock')).toHaveAttribute('data-efekt', 'egil')
  await expect(kok).toHaveAttribute('data-yazi', 'kitap')
  await expect(kok).toHaveAttribute('data-boy', 'cokbuyuk')
  await expect(page.locator('.os > .canli .yelken')).toBeAttached()
})

test('telefon: alt çubuk, menü ve mülakat düğmesi her ekrana götürür', async ({ page }, bilgi) => {
  test.skip(bilgi.project.name !== 'telefon', 'telefon düzeni')
  await kur(page)
  await expect(page.locator('.os > .dock')).toHaveCount(0)
  for (const [id, yol] of [
    ['yol', /\/yollar/],
    ['kitap', /\/kitaplik/],
    ['not', /\/notlar/],
    ['gecmis', /\/gecmis/],
    ['ayar', /\/ayarlar$/],
    ['calis', /\/soru\//],
  ] as const) {
    await ac(page, id)
    await expect(page).toHaveURL(yol)
  }
  // Ayarlar önce bölüm listesidir, bölümden listeye dönülür
  await ac(page, 'ayar')
  await page.getByRole('button', { name: 'Görünüm', exact: true }).click()
  await expect(page).toHaveURL(/ayarlar\/gorunum/)
  await page.getByRole('button', { name: 'Geri dön: Ayarlar' }).click()
  await expect(page).toHaveURL(/\/ayarlar$/)
})

test('hiçbir ekranda yana kaydırılan bölüm yok', async ({ page }, bilgi) => {
  test.skip(bilgi.project.name !== 'telefon', 'telefon düzeni')
  test.slow()
  await kur(page)
  for (const y of ['', 'yollar', 'yollar/fs', 'yollar/fs/2', 'kitaplik', 'kitaplik/react', 'notlar', 'gecmis', 'ayarlar/gorunum']) {
    await page.goto(`./${y}`)
    await hazir(page)
    expect(
      await page.evaluate(() =>
        [...document.querySelectorAll('.os *')]
          .filter((e) => e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX))
          .map((e) => e.className),
      ),
      y,
    ).toEqual([])
  }
})

test('pencere: geri, ileri ve açıklama balonu', async ({ page }, bilgi) => {
  test.skip(bilgi.project.name !== 'masaüstü', 'fare')
  await kur(page)
  await ac(page, 'kitap')
  const ileri = page.getByRole('button', { name: 'İleri', exact: true })
  await expect(ileri).toBeDisabled()
  await page.getByRole('button', { name: /^React, \d+ soru/ }).click()
  await page.getByRole('button', { name: 'Geri dön: Kitaplık' }).click()
  await expect(page).toHaveURL(/\/kitaplik$/)
  await ileri.click()
  await expect(page).toHaveURL(/\/kitaplik\/react/)
  // Geri düğmesi kapat düğmelerinin yanında, yer çubuğu sol alttadır
  const [kapat, geri, yer, kutu] = await Promise.all(
    [
      page.getByRole('button', { name: 'Pencereyi kapat' }),
      page.getByRole('button', { name: /^Geri dön/ }),
      page.getByRole('navigation', { name: 'Bulunduğun yer' }).locator('ol'),
      pencere(page),
    ].map(async (x) => (await x.boundingBox())!),
  )
  expect(geri!.x - kapat!.x).toBeLessThan(140)
  expect(Math.abs(geri!.y + geri!.height / 2 - kapat!.y - kapat!.height / 2)).toBeLessThan(6)
  expect(yer!.x - kutu!.x).toBeLessThan(60)
  expect(yer!.y).toBeGreaterThan(kutu!.y + kutu!.height - 60)
  await page
    .getByRole('button', { name: /^Listeye ekle/ })
    .first()
    .hover()
  await expect(page.getByRole('tooltip')).toHaveText('Listeme ekle')
  await page.locator('.kitap-basi, .govde h1').first().hover()
  await expect(page.getByRole('tooltip')).toHaveCount(0)
})

test('müzik: bağlantı çentikten eklenir, sıra yönetilir ve kalır', async ({ page }) => {
  await page.route('https://www.youtube.com/iframe_api', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: `window.YT={Player:class{constructor(e,o){this.o=o.events;setTimeout(()=>this.o.onReady())}
        d(n){setTimeout(()=>this.o.onStateChange({data:n}))} loadVideoById(i){this.i=i;this.d(1)} loadPlaylist(o){this.i=o.list;this.d(1)}
        playVideo(){this.d(1)} pauseVideo(){this.d(2)} nextVideo(){} getPlaylist(){return null} getPlaylistIndex(){return 0}
        getVideoData(){return{title:'Parça '+this.i.slice(0,3)}} setVolume(){} destroy(){}}};onYouTubeIframeAPIReady()`,
    }),
  )
  await page.route('https://www.youtube.com/oembed**', (r) =>
    r.fulfill({
      status: 200,
      headers: { 'access-control-allow-origin': '*' },
      contentType: 'application/json',
      body: '{"title":"Sakin liste"}',
    }),
  )
  await kur(page)
  await page.locator('[data-muzik]').click()
  const panel = page.getByRole('region', { name: 'Müzik', exact: true })
  const giris = panel.getByLabel('YouTube bağlantısı')
  await giris.fill('https://example.com/x')
  await giris.press('Enter')
  await expect(panel.getByRole('alert')).toBeVisible()
  await giris.fill('https://youtu.be/M7lc1UVf-VE?t=3')
  await giris.press('Enter')
  await expect(panel.locator('.mz-ust b')).toHaveText('Parça M7l')
  await expect
    .poll(async () => {
      const k = await page.locator('.muzik-pencere').boundingBox()
      return k ? Math.min(k.width, k.height) : 0
    })
    .toBeGreaterThanOrEqual(200)
  await giris.fill('https://www.youtube.com/playlist?list=PLrAXtmErZgOeiKm4')
  await giris.press('Enter')
  await expect(panel.locator('.mz-sira li')).toHaveText(['Parça M7l', 'Sakin liste'])
  await panel.getByRole('button', { name: 'Durdur' }).click()
  await panel.getByRole('button', { name: 'Çal', exact: true }).click()
  await panel.getByRole('button', { name: 'Sonraki' }).click()
  await expect(panel.locator('.mz-ust small')).toHaveText('2 / 2 sırada')
  // Uygulama değişince müzik sürer
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await ac(page, 'kitap')
  await expect(page.locator('.muzik-pencere')).toBeVisible()
  await expect(page.locator('.raf').first()).toBeVisible()
  await page.reload()
  await hazir(page)
  await page.locator('.ce-govde').click()
  await expect(panel.locator('.mz-sira li')).toHaveCount(2)
  await panel
    .getByRole('button', { name: /^Sıradan çıkar/ })
    .first()
    .click()
  await expect(panel.locator('.mz-sira li')).toHaveCount(1)
})

test('dil: arayüz İngilizce olur, soru dili ayrı seçilir', async ({ page }) => {
  await kur(page)
  await page.goto('./soru/fe-react-components')
  await hazir(page)
  await page.getByRole('group', { name: 'Soru dili' }).getByRole('button', { name: 'English' }).click()
  // Başlık Türkçe kalır, soru İngilizce olur, Türkçesi kapalı durur
  await expect(page.locator('.soru h1')).toHaveText(/Component nedir/)
  await expect(page.locator('.metin').first()).toContainText('What is a component')
  await page.goto('./ayarlar/dil')
  await hazir(page)
  await page.getByRole('group', { name: 'Arayüz dili' }).getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await hazir(page)
  await expect(page.locator('.govde h1')).toHaveText('Language')
  await page.goto('./soru/fe-react-components')
  await hazir(page)
  await expect(page.locator('.soru h1')).toHaveText(/^What is a component/)
  await page.goto('./ayarlar/dil')
  await hazir(page)
  await page.getByRole('group', { name: 'Interface language' }).getByRole('button', { name: 'Türkçe' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
})

test('/en paylaşılan İngilizce girişi açar, Türkçeye dönülebilir', async ({ page }) => {
  await page.goto('./en/')
  await hazir(page)
  await expect(page.getByRole('button', { name: 'Let’s start' })).toBeVisible()
  await expect(page).toHaveTitle('Temrin: practise for software interviews')
  await page.getByRole('button', { name: 'Türkçe' }).click()
  await expect(page.getByRole('button', { name: 'Başlayalım' })).toBeVisible({ timeout: 10_000 })
  await expect(page).not.toHaveURL(/\/en/)
})

test('sekme başlığı başka sekmedeyken geri çağırır', async ({ page }) => {
  await kur(page)
  const gizle = (v: boolean) =>
    page.evaluate((x) => {
      Object.defineProperty(document, 'hidden', { value: x, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }, v)
  const once = await page.title()
  await gizle(true)
  await expect(page).toHaveTitle('⏳ Bir soru, beş dakika. Bekliyorum')
  await gizle(false)
  await expect(page).toHaveTitle(once)
})

test('arama motoru sayfaları: başlık, kalıcı adres, yapısal veri ve site haritası', async ({ request }, bilgi) => {
  test.skip(bilgi.project.name !== 'masaüstü', 'bir kez yeter')
  const al = async (y: string) => (await request.get(`./${y}`)).text()
  const harita = [...(await al('sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!)
  const kok = harita.find((a) => a.endsWith('/en/'))!.slice(0, -3)
  expect(harita.length).toBeGreaterThan(590)
  for (const [y, baslik] of [
    ['', 'Temrin: yazılım mülakatlarına çalış'],
    ['en/', 'Temrin: practise for software interviews'],
    ['kitaplik/react/', 'React mülakat soruları · Temrin'],
    ['yollar/fe/', 'Frontend mülakatına hazırlık yolu · Temrin'],
    ['soru/fe-react-components/', null],
  ] as const) {
    const h = await al(y)
    if (baslik) expect(h).toContain(`<title>${baslik}</title>`)
    expect(h).toContain(`<link rel="canonical" href="${kok}${y}">`)
    expect(harita).toContain(kok + y)
    const veri = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(h)![1]!
    expect(JSON.parse(veri)['@graph'].length).toBeGreaterThan(0)
  }
  expect(await al('notlar/')).toContain('content="noindex"')
  expect(await al('llms.txt')).toContain('React mülakat soruları')
  expect((await request.get('./og-tr.png')).headers()['content-type']).toBe('image/png')
})

test('yer çubuğu: sorudan kitaba, aynı sayfaya ve aynı yere dönülür', async ({ page }) => {
  await kur(page)
  await page.goto('./kitaplik')
  await hazir(page)
  await page.getByRole('button', { name: /^JavaScript, \d+ soru/ }).click()
  await page.getByRole('button', { name: /^Orta, \d+ soru/ }).click()
  await expect(page.locator('.satirlar .dag-karo').first()).toHaveText('Orta')
  await expect(page.locator('.satirlar li')).toHaveCount(10)
  await page.getByRole('button', { name: '5', exact: true }).click()
  await expect(page.locator('.satirlar li')).toHaveCount(5)
  await page.getByRole('button', { name: '2. sayfa' }).click()
  await expect(page).toHaveURL(/kitaplik\/javascript\?.*sayfa=2/)
  const adres = page.url()
  const satir = page.locator('.satirlar .satir').nth(4)
  const baslik = await satir.locator('b').innerText()
  await satir.click()
  await expect(page.locator('.soru h1')).toHaveText(baslik)
  const yer = page.getByRole('navigation', { name: 'Bulunduğun yer' })
  // Telefonda yer çubuğunun işini üstteki geri düğmesi görür
  if (!telefonda(page)) await expect(yer.locator('li')).toHaveText(['Ada', 'Kitaplık', 'JavaScript', baslik])
  await expect(pencere(page)).toHaveClass(/z-orta/)
  await page.getByRole('button', { name: 'Geri dön: JavaScript' }).click()
  await expect(page).toHaveURL(adres)
  await expect(satir.locator('b')).toHaveText(baslik)
  await expect(satir).toBeInViewport()
  // Basamakların her biri tıklanır
  const cik = (ad: string) =>
    telefonda(page)
      ? page.getByRole('button', { name: `Geri dön: ${ad}` }).click()
      : yer.getByRole('button', { name: ad, exact: true }).click()
  await cik('Kitaplık')
  await expect(page.locator('.raf')).toHaveCount(5)
  await cik('Ada')
  await expect(page.locator('.pencere')).toHaveCount(0)
})

test('harita: duraktan soruya gidilir, aynı durağa dönülür', async ({ page }) => {
  await kur(page)
  await page.goto('./yollar/fs')
  await hazir(page)
  await expect(page.locator('.durak.simdi')).toHaveCount(1)
  await page.locator('.durak button').nth(2).click()
  await expect(page).toHaveURL(/yollar\/fs\/3/)
  const yaprak = page.locator('.z-yaprak')
  expect(await page.locator('.zihin > svg path').count()).toBe(await yaprak.count())
  await yaprak.nth(1).locator('.satir').click()
  await expect(page).toHaveURL(/\/soru\//)
  await page.getByRole('button', { name: /^Geri dön/ }).click()
  await expect(page).toHaveURL(/yollar\/fs\/3/)
})

/** Öbür testler hareketsiz koşar, bunlar kullanıcının gördüğü gibi hareketli */
test.describe('hareketli', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  test('kurulumdan mühre kadar bütün akış çalışır ve kayıt kalıcıdır', async ({ page }) => {
    await kur(page)
    await page.getByRole('button', { name: 'Başla', exact: true }).click()
    await expect(page).toHaveURL(/\/soru\//)
    const adres = page.url()
    const baslik = await page.locator('.soru h1').innerText()

    await expect(page.locator('.metin').first()).toBeVisible()
    if (!(await page.locator('.not').isVisible())) await page.getByRole('button', { name: 'Not yaz' }).click()
    await page.locator('.not').fill('Kendi cümlemle cevap')
    await page.locator('.not').press('ControlOrMeta+a')
    await page.getByRole('button', { name: 'Vurgula, yeşil' }).click()
    await expect(page.locator('.not mark[data-renk=positive]')).toHaveText('Kendi cümlemle cevap')

    await page.getByRole('button', { name: /^İpucu al/ }).click()
    await expect(page.locator('.ipucu')).toHaveCount(1)
    await expect(page.locator('.cevap')).toHaveCount(0)
    await page.getByRole('button', { name: 'Cevabın kilidini aç' }).click()
    await expect(page.getByRole('button', { name: /saniye sonra açılacak/ })).toBeDisabled()
    await page.getByRole('button', { name: 'Cevabı göster' }).click({ timeout: 8000 })
    await page.getByRole('button', { name: 'Evet, göster' }).click()
    await page.getByRole('button', { name: /^Öğrendim/ }).click()
    await expect(page.locator('.damga')).toBeVisible()
    await expect(page.locator('.c-seri')).toHaveAttribute('aria-label', 'Seri, 1 gün')

    // Yeniden yüklenince mühür, not ve bulunulan soru yerinde
    await page.reload()
    await hazir(page)
    await expect(page.locator('.soru h1')).toHaveText(baslik)
    await expect(page.locator('.damga')).toBeVisible()
    await expect(page.locator('.not mark')).toHaveText('Kendi cümlemle cevap')
    // Kökten açılınca kaldığın ekran gelir
    await page.goto('./')
    await hazir(page)
    await expect(page).toHaveURL(adres)
    await page.getByRole('button', { name: 'Sonraki soru' }).click()
    await expect(page.locator('.soru h1')).not.toHaveText(baslik)
    await ac(page, 'gecmis')
    await expect(page.locator('.akis li')).toHaveCount(1)
    await ac(page, 'not')
    // Yazılan not ile örnek not
    await expect(page.locator('.not-listesi button')).toHaveCount(2)
  })

  test('dock: her efekt tepki verir, titremez ve imleç gidince eski haline döner', async ({ page }, bilgi) => {
    test.skip(bilgi.project.name !== 'masaüstü', 'fare')
    // Altı efektin her biri için iki saniye beklenir
    test.slow()
    await kur(page)
    const dock = page.locator('.os > .dock')
    const k = (await dock.boundingBox())!
    const hal = () =>
      dock.locator('button .svg').evaluateAll((l) => l.map((x) => getComputedStyle(x).transform + getComputedStyle(x).opacity).join())
    // Ayarlar açıkken sırayla denenir, her efekt için sayfa yeniden yüklenmez
    await page.goto('./ayarlar/gorunum')
    await hazir(page)
    const durgun = await hal()
    for (const ad of ['Büyüteç', 'Dalga', 'Yay', 'Eğilme', 'Işık', 'Sakin']) {
      await page
        .getByRole('group', { name: 'Dock efekti' })
        .getByRole('button', { name: new RegExp(`^${ad}`) })
        .click()
      await page.mouse.move(k.x + 150, k.y + 30)
      await page.mouse.move(k.x + 165, k.y + 32, { steps: 4 })
      await expect(dock.locator('.uzerinde')).toHaveCount(1)
      // Yavaş makinede yay geç durur: süre değil, durması beklenir
      await expect
        .poll(
          async () => {
            const once = await hal()
            await page.waitForTimeout(250)
            return (await hal()) === once && (ad === 'Sakin' || once !== durgun)
          },
          { message: `${ad} tepki verir ve imleç dururken kımıldamaz` },
        )
        .toBe(true)
      await page.mouse.move(700, 300)
      await expect.poll(hal, { message: `${ad} eski haline döner` }).toBe(durgun)
    }
  })

  test('öğretici örnek soruyla baştan sona yürür ve ilerlemeye karışmaz', async ({ page }) => {
    test.slow()
    await kur(page, undefined, true)
    const kart = page.getByRole('dialog', { name: 'Öğretici' })
    const bas = (ad: string) => kart.getByRole('button', { name: ad }).click()
    await bas('Başlayalım')
    await expect(page).toHaveURL(/\/yollar\/fs$/)
    await expect(page.locator('.r-isik')).toBeVisible()
    await bas('Devam')
    await expect(page).toHaveURL(/\/kitaplik$/)
    await bas('Örnek soruyu aç')
    await expect(page.locator('.soru h1')).toHaveText('Hello world')
    await bas('Devam')
    await expect(kart).toContainText('Cevabını sen yaz')
    await page.locator('.not').press('End')
    await page.locator('.not').pressSequentially('denedim ')
    await expect(kart).toContainText('Takılırsan ipucu al')
    await page.getByRole('button', { name: /^İpucu al/ }).click()
    await expect(kart).toContainText('Cevabın kilidini aç')
    await page.getByRole('button', { name: 'Cevabın kilidini aç' }).click()
    await page.getByRole('button', { name: 'Cevabı göster' }).click({ timeout: 9000 })
    await page.getByRole('button', { name: 'Evet, göster' }).click()
    await expect(kart).toContainText('mührü bas')
    await page.getByRole('button', { name: /^Öğrendim/ }).click()
    await expect(kart).toContainText('Nerede olduğun')
    await bas('Devam')
    await expect(page.locator('.akis li')).toHaveCount(1)
    await bas('Devam')
    await bas('Bitir')
    await expect(kart).toHaveCount(0)
    await expect(page.locator('.c-seri')).toHaveAttribute('aria-label', 'Seri, 0 gün')
    // Menüden yeniden açılır, kapanır
    if (telefonda(page)) {
      await page.getByRole('button', { name: 'Menü', exact: true }).click()
      await page.getByRole('button', { name: 'Öğretici' }).click()
    } else {
      await page.getByRole('button', { name: 'Temrin menüsü' }).click()
      await page.getByRole('menuitem', { name: 'Öğretici' }).click()
    }
    await expect(kart).toContainText('1 / 11')
    await bas('Gerek yok')
    await expect(kart).toHaveCount(0)
  })

  test('her arka plan bir şehirdir: imzası ve oynayan kedisi var', async ({ page }) => {
    await kur(page)
    for (const [ad, imza] of [
      ['İstanbul', 'İstanbul'],
      ['İzmir', 'İzmir'],
      ['Şanlıurfa', 'Şanlıurfa'],
      ['Van', 'Van'],
      ['Kapadokya', 'Kapadokya'],
    ] as const) {
      await page.goto('./ayarlar/gorunum')
      await hazir(page)
      await page.getByRole('group', { name: 'Arka plan' }).getByRole('button', { name: ad }).click()
      await ac(page, 'masa')
      await expect(page.locator('.imza')).toHaveText(imza)
    }
    const kedi = page.getByRole('button', { name: 'Kediyle oyna' })
    await expect(kedi).toBeInViewport({ ratio: 0.9 })
    await expect(kedi.locator('.ke-oyuncak')).toHaveCSS('opacity', '0')
    if (telefonda(page)) await kedi.tap()
    else await kedi.hover()
    await expect(kedi.locator('.ke-oyuncak')).toHaveCSS('opacity', '1')
    if (!telefonda(page)) await page.mouse.move(300, 200)
    await expect(kedi.locator('.ke-oyuncak')).toHaveCSS('opacity', '0', { timeout: 7000 })
  })

  test('canlı arka plan pencere açılınca durur, ayardan kapanır', async ({ page }) => {
    await kur(page)
    const oynayan = () =>
      page.evaluate(
        () =>
          document
            .querySelector('.canli')!
            .getAnimations({ subtree: true })
            .filter((a) => a.playState === 'running').length,
      )
    expect(await oynayan()).toBeGreaterThan(4)
    await page.goto('./ayarlar/gorunum')
    await hazir(page)
    expect(await oynayan()).toBe(0)
    await page.getByRole('switch', { name: /^Hafif hareket/ }).click()
    await expect(page.locator('.canli')).toHaveCount(0)
  })

  test('çentik: mühürden sonra seri haberi gelir, sonra kapanır', async ({ page }) => {
    await kur(page)
    await page.goto('./soru/fe-react-components')
    await hazir(page)
    await page.getByRole('button', { name: 'Cevabın kilidini aç' }).click()
    await page.getByRole('button', { name: 'Cevabı göster' }).click({ timeout: 8000 })
    await page.getByRole('button', { name: 'Evet, göster' }).click()
    await page.getByRole('button', { name: /^Öğrendim/ }).click()
    const haber = page.locator('.centik .bildirim')
    await expect(haber.last()).toContainText('Mühürlendi, +2 puan')
    await expect(haber.last()).toContainText('Seri 1 gün oldu', { timeout: 9000 })
    await expect(haber).toHaveCount(0, { timeout: 9000 })
  })
})
