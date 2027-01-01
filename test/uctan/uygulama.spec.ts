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

async function kur(page: Page, yol = 'Full stack') {
  await page.goto('./')
  await hazir(page)
  await page.getByRole('button', { name: 'Kuruluma başla' }).click()
  await page.getByLabel('Adın').fill('Ada')
  await page.getByRole('button', { name: 'Devam', exact: true }).click()
  await page.locator('.kurulum .yollar button').filter({ hasText: yol }).first().click()
  await page.getByRole('button', { name: 'Masamı aç' }).click()
  await expect(page.locator('.selam')).toContainText('Ada')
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
  await expect(page.locator('.not-listesi button')).toHaveCount(1)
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
  await page.locator('.yollar button').nth(3).click()
  await page.getByRole('button', { name: 'Bu yolla devam et' }).first().click()
  await expect(page.locator('.yollar button').nth(3)).toContainText('Bu yoldasın')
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

test('eşitleme kodu iki cihazı birleştirir, sunucuya yalnızca şifreli metin gider', async ({ page, browser }, bilgi) => {
  const depo = new Map<string, string>()
  const sahte = (p: Page) =>
    p.route('https://textdb.dev/**', async (r) => {
      const u = r.request().url()
      if (r.request().method() === 'POST' || r.request().method() === 'PUT') depo.set(u, r.request().postData() ?? '')
      await r.fulfill({ status: 200, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: depo.get(u) ?? '' })
    })
  await sahte(page)
  await kur(page)
  await page.goto('./ayarlar/kimlik')
  await hazir(page)
  await page.getByRole('button', { name: 'Kod al' }).click()
  const kod = await page.locator('.kod-satiri code').innerText()
  expect(kod).toMatch(/^ADA-/)
  await expect(page.locator('dd[role=status]')).toContainText('Eşitlendi', { timeout: 10_000 })
  expect([...depo.values()].join()).not.toContain('Ada')

  const ikinci = await (await browser.newContext({ ...bilgi.project.use })).newPage()
  await sahte(ikinci)
  await ikinci.goto('./')
  await hazir(ikinci)
  await ikinci.getByRole('button', { name: 'Kuruluma başla' }).click()
  await ikinci.getByRole('button', { name: 'Eşitleme kodum var' }).click()
  await ikinci.getByLabel('Eşitleme kodu').fill(kod)
  await ikinci.getByRole('button', { name: 'Bağlan' }).click()
  await expect(ikinci.locator('.selam')).toContainText('Ada', { timeout: 10_000 })
  await ikinci.context().close()
})

test('soru bağlantısı kurulumsuz açılır, arama ve koyu görünüm çalışır', async ({ page }) => {
  await page.goto('./kitaplik')
  await hazir(page)
  await page.locator('.satirlar button').first().click()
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
