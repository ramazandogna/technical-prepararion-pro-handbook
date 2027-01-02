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
  await devam(page, 'Dock nasıl tepki versin?')
  await devam(page, 'Nasıl okumak istersin?')
  await devam(page, 'Nasıl çalışmak istersin?')
  await page.getByRole('button', { name: bicim }).click()
  await page.getByRole('button', { name: 'Masamı aç' }).click()
  await expect(page.locator('.kurulum')).toHaveCount(0)
  // İlk kurulumdan sonra öğretici kendiliğinden gelir
  if (!ogretici) await page.getByRole('button', { name: 'Gerek yok' }).click()
}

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
  await page.locator('.dock [data-id=gecmis]').click()
  await expect(page.locator('.akis li')).toHaveCount(1)
  await page.locator('.dock [data-id=not]').click()
  // Yazılan not ile örnek not
  await expect(page.locator('.not-listesi button')).toHaveCount(2)
})

test('masaüstü pencerenin arkasında kalır, pencere kapanınca öne gelir', async ({ page }, bilgi) => {
  await kur(page)
  await page.locator('.dock [data-id=kitap]').click()
  await expect(pencere(page)).toHaveAttribute('data-uyg', 'kitap')
  await expect(page.locator('.masa')).toHaveClass(/arkada/)
  await expect(page.locator('.masa')).toBeAttached()
  if (bilgi.project.name === 'masaüstü') await page.getByRole('button', { name: 'Pencereyi kapat' }).click()
  else await page.locator('.dock [data-id=masa]').click()
  await expect(page.locator('.pencere')).toHaveCount(0)
  await expect(page.locator('.masa')).not.toHaveClass(/arkada/)
})

test('künye ayarların her bölümünde ekranda kalır', async ({ page }) => {
  await kur(page)
  for (const b of ['kimlik', 'gorunum', 'davranis', 'veri', 'hakkinda']) {
    await page.goto(`./ayarlar/${b}`)
    await hazir(page)
    await page.locator('.govde').evaluate((g) => g.scrollTo(0, g.scrollHeight))
    await expect(page.locator('.kunye')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.kunye')).toContainText('Ramazan Doğan')
  }
})

test('yol düzenlenir, kaydedilmeden değişmez, başka yola geçilir', async ({ page }) => {
  await kur(page)
  await page.locator('.dock [data-id=yol]').click()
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
  await page.locator('.dock [data-id=masa]').click()
  await expect(page.locator('.kart-yol')).toContainText('0 / 2 soru')
  await page.getByRole('button', { name: 'Başla', exact: true }).click()
  await expect(page.locator('.iz')).toContainText('Listem')
  await page.locator('.dock [data-id=yol]').click()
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
  await page.getByRole('button', { name: 'Deniz' }).click()
  await expect(page.locator('.os > .canli .yelken')).toBeAttached()
  await devam(page, 'Dock nasıl tepki versin?')
  await page.getByRole('button', { name: /^Eğilme/ }).click()
  await devam(page, 'Nasıl okumak istersin?')
  await page.getByRole('button', { name: /Source Serif/ }).click()
  await page.getByRole('button', { name: 'Çok büyük' }).click()
  await devam(page, 'Nasıl çalışmak istersin?')
  await page.getByRole('button', { name: 'Masamı aç' }).click()
  await page.reload()
  await hazir(page)
  await expect(kok).toHaveClass(/dark/)
  await expect(page.locator('.os > .dock')).toHaveAttribute('data-efekt', 'egil')
  await expect(kok).toHaveAttribute('data-yazi', 'kitap')
  await expect(kok).toHaveAttribute('data-boy', 'cokbuyuk')
  await expect(page.locator('.os > .canli .yelken')).toBeAttached()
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

test('dock: parmak kaydırılıp bırakılınca altındaki uygulama açılır', async ({ page, browserName }, bilgi) => {
  test.skip(bilgi.project.name !== 'telefon' || browserName !== 'chromium', 'gerçek dokunma yalnızca Chromium’da üretilebiliyor')
  await kur(page)
  const yer = async (id: string) => {
    const r = (await page.locator(`.os > .dock [data-id=${id}]`).boundingBox())!
    return { x: r.x + r.width / 2, y: r.y + 20 }
  }
  const c = await page.context().newCDPSession(page)
  const dokun = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) =>
    c.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] })
  const [a, b] = [await yer('calis'), await yer('not')]
  await dokun('touchStart', a)
  for (let i = 1; i <= 8; i++) await dokun('touchMove', { x: a.x + ((b.x - a.x) * i) / 8, y: a.y })
  await expect(page.locator('.os > .dock .uzerinde')).toHaveAttribute('data-id', 'not')
  await dokun('touchEnd')
  await expect(page).toHaveURL(/\/notlar/)
  // Yukarı kaçırıp bırakmak vazgeçmektir
  const g = await yer('gecmis')
  await dokun('touchStart', g)
  await dokun('touchMove', { x: g.x - 20, y: g.y - 200 })
  await dokun('touchEnd')
  await page.waitForTimeout(300)
  await expect(page).toHaveURL(/\/notlar/)
  // Uzun basıp bırakmak da açar
  await dokun('touchStart', a)
  await page.waitForTimeout(900)
  await dokun('touchEnd')
  await expect(page).toHaveURL(/\/soru\//)
  // Düz dokunuş çalışmayı sürdürür
  await page.locator('.os > .dock [data-id=gecmis]').tap()
  await expect(page).toHaveURL(/\/gecmis/)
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
  await expect(yer.locator('li')).toHaveText(['Ada', 'Kitaplık', 'JavaScript', baslik])
  await expect(pencere(page)).toHaveClass(/z-orta/)
  await page.getByRole('button', { name: 'Geri dön: JavaScript' }).click()
  await expect(page).toHaveURL(adres)
  await expect(satir.locator('b')).toHaveText(baslik)
  await expect(satir).toBeInViewport()
  // Basamakların her biri tıklanır
  await yer.getByRole('button', { name: 'Kitaplık', exact: true }).click()
  await expect(page.locator('.raf')).toHaveCount(5)
  await yer.getByRole('button', { name: 'Ada', exact: true }).click()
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
  await page.getByRole('button', { name: 'Temrin menüsü' }).click()
  await page.getByRole('menuitem', { name: 'Öğretici' }).click()
  await expect(kart).toContainText('1 / 11')
  await bas('Gerek yok')
  await expect(kart).toHaveCount(0)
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
