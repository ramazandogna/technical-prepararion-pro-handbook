import { haberOku, oneCikan } from '@/durum/haber'
import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import { describe, expect, it, vi } from 'vitest'
import { indir, kodUret, sifredenKod, sifreSorunu, yukle } from '@/alan/esitleme'
import { hedef, it as it_, yaylan } from '@/alan/dock'
import { haritaKur } from '@/alan/harita'
import { amblem, RAFLAR } from '@/alan/kimlik'
import { ORNEK, ORNEK_NOT } from '@/alan/ornek'
import { sayfaNolari } from '@/alan/sayfa'
import { eskidenCevir, eskiVeriOku } from '@/alan/goc'
import { adGecerli, adSuz, birlestir, bosKayit, kayitOku, type Kayit } from '@/alan/kayit'
import { renklendir, tamamla } from '@/alan/kod'
import { DOCK } from '@/alan/secenekler'
import { KONULAR, SORULAR, soru } from '@/alan/sorular'
import { temizle } from '@/alan/temizle'
import { hazirSeviyeler, KILITLI, YOL_IDLER, yolKur, type Seviye, type Seviyeler } from '@/alan/yollar'
import { cozumle } from '@/alan/youtube'
import { gunAnahtari, gunEkle, seriHesapla, sonrakiHedef, vakitBul } from '@/alan/zaman'

describe('içerik', () => {
  it('her sorunun kimliği tek, başlığı ve konusu dolu', () => {
    expect(new Set(SORULAR.map((q) => q.id)).size).toBe(SORULAR.length)
    expect(SORULAR.filter((q) => !q.baslik || !KONULAR.includes(q.konu) || q.dakika <= 0)).toEqual([])
  })
})

describe('yollar', () => {
  const ayarlar = Array.from({ length: 60 }, (_, n): Seviyeler =>
    Object.fromEntries(KONULAR.map((k, i) => [k, ((i * 7 + n * 3 + ((i * n) >> 2)) % 4) as Seviye])),
  )
  it.each(YOL_IDLER)('%s: her ağırlık ayarında tam ve tekrarsız kurulur', (y) => {
    for (const sev of [hazirSeviyeler(y), ...ayarlar]) {
      const d = yolKur(y, sev)
      const ids = d.flatMap((x) => x.ids)
      expect(new Set(ids).size).toBe(ids.length)
      expect(ids.every((i) => soru(i))).toBe(true)
      expect(d.every((x) => x.ids.length)).toBe(true)
      for (const k of KONULAR) expect(d.some((x) => x.konu === k)).toBe(!!sev[k] || KILITLI.includes(k))
    }
  })
  it('ağırlık azalınca bitmiş soru yoldan düşmez', () => {
    const sev = hazirSeviyeler('ffs')
    const react = yolKur('ffs', sev)
      .filter((d) => d.konu === 'react')
      .flatMap((d) => d.ids)
    const bitti = new Set(react.slice(-3))
    const az = yolKur('ffs', { ...sev, react: 1 }, bitti).flatMap((d) => d.ids)
    for (const b of bitti) expect(az).toContain(b)
  })
  it('"çok" denen konu öne geçer', () => {
    expect(yolKur('fe', { ...hazirSeviyeler('fe'), react: 2, javascript: 2, spring: 3 })[0]?.konu).toBe('spring')
  })
})

describe('kayıt', () => {
  const q = SORULAR[0]!.id
  const kur = (f: (k: Kayit) => void) => {
    const k = bosKayit()
    f(k)
    return k
  }
  it('iki cihaz her sırada aynı sonuca birleşir', () => {
    const a = kur((k) => {
      k.muhurler[`${q}@1`] = { q, t: 1 }
      k.notlar[q] = { h: 'eski', z: 1 }
      k.tercih.z = 5
      k.tercih.ad = 'Ali'
    })
    const b = kur((k) => {
      k.muhurler[`${q}@1`] = { q, t: 1, sil: 9 }
      k.notlar[q] = { h: 'yeni', z: 2 }
      k.tercih.z = 2
    })
    expect(birlestir(a, b)).toEqual(birlestir(b, a))
    expect(birlestir(a, b)).toMatchObject({ notlar: { [q]: { h: 'yeni' } }, tercih: { ad: 'Ali' }, muhurler: { [`${q}@1`]: { sil: 9 } } })
    expect(birlestir(a, a)).toEqual(a)
  })
  it('listeden çıkarılan soru öbür cihazdan geri gelmez', () => {
    const a = kur((k) => (k.liste[q] = { var: true, z: 1 }))
    const b = kur((k) => (k.liste[q] = { var: false, z: 2 }))
    expect(birlestir(a, b).liste[q]?.var).toBe(false)
    expect(birlestir(b, a)).toEqual(birlestir(a, b))
  })
  it('bu sürümden önceki kaydı eksik alanları tamamlayarak okur', () => {
    const k = kayitOku({ v: 1, tercih: { ad: 'Ali', aktif: 'fe', z: 1 } })!
    expect(k.liste).toEqual({})
    expect(k.tercih).toMatchObject({ ad: 'Ali', aktif: 'fe', serbest: false, duvar: 'sehir', yazi: 'sistem', boy: 'normal' })
    expect(kayitOku({ v: 1, tercih: { duvar: 'sade' } })!.tercih.duvar).toBe('ankara')
  })
  it('bozuk ve kötü niyetli veriyi ayıklar', () => {
    expect(kayitOku(null)).toBeNull()
    expect(kayitOku({ v: 2 })).toBeNull()
    const k = kayitOku({
      v: 1,
      muhurler: { x: { q: 'yok', t: 1 }, y: { q, t: 'a' } },
      notlar: { [q]: { h: '<img src=x onerror=alert(1)>selam', z: 1 } },
      planlar: { ffs: { sev: {}, duraklar: [{ konu: 'react', ids: ['silinmis'] }], bas: 0, z: 1 } },
      tercih: { ad: '<b>', aktif: 'x', palet: '"><script>' },
    })!
    expect(k.muhurler).toEqual({})
    expect(k.notlar[q]?.h).toBe('selam')
    expect(k.planlar).toEqual({})
    expect(k.tercih).toMatchObject({ ad: '', aktif: null, palet: 'rei' })
  })
  it('kendi yazdığını aynen okur', () => {
    const k = kur((x) => {
      x.muhurler[`${q}@5`] = { q, t: 5 }
      x.planlar.fe = { sev: hazirSeviyeler('fe'), duraklar: yolKur('fe', hazirSeviyeler('fe')), bas: 0, z: 3 }
      x.tercih.ad = 'Ramazan'
    })
    expect(kayitOku(JSON.parse(JSON.stringify(k)))).toEqual(k)
  })
  it('ad kuralı', () => {
    for (const ad of ['Ramazan', 'Şule7', 'a']) expect(adGecerli(ad)).toBe(true)
    for (const ad of ['', 'Ali Can', 'a-b', 'x'.repeat(16)]) expect(adGecerli(ad)).toBe(false)
    expect(adSuz('Ra ma-zan!')).toBe('Ramazan')
  })
})

describe('YouTube bağlantısı', () => {
  it('videoyu ve listeyi tanır, yabancı adresi almaz', () => {
    const v = { tur: 'video', id: 'M7lc1UVf-VE' }
    for (const a of [
      'https://www.youtube.com/watch?v=M7lc1UVf-VE&t=3',
      'youtu.be/M7lc1UVf-VE',
      'https://m.youtube.com/shorts/M7lc1UVf-VE',
      'https://www.youtube.com/watch?v=M7lc1UVf-VE&list=RDM7lc1UVf-VE',
      'M7lc1UVf-VE',
    ])
      expect(cozumle(a), a).toEqual(v)
    expect(cozumle('https://music.youtube.com/playlist?list=PLrAXtmErZgOeiKm4')).toEqual({ tur: 'liste', id: 'PLrAXtmErZgOeiKm4' })
    for (const a of [
      '',
      'https://example.com/watch?v=M7lc1UVf-VE',
      'https://youtube.com.kotu.site/watch?v=M7lc1UVf-VE',
      'https://youtube.com/',
    ])
      expect(cozumle(a), a).toBeNull()
  })
})
describe('mülakat dili', () => {
  it('kayıtta korunur, bilinmeyen değer varsayılana döner', () => {
    expect(kayitOku({ v: 1, tercih: { soruDili: 'en' } })!.tercih.soruDili).toBe('en')
    expect(kayitOku({ v: 1, tercih: { soruDili: 'xx' } })!.tercih.soruDili).toBe('tr')
  })
})
describe('not temizliği', () => {
  it('biçimi korur, gerisini atar', () => {
    expect(temizle('<b>a</b><mark data-renk="positive" style="x" onclick="y">b</mark>')).toBe('<b>a</b><mark data-renk="positive">b</mark>')
    expect(temizle('<a href="javascript:alert(1)">bağ</a><script>x</script><svg onload=x></svg>')).toBe('bağ')
  })
})

describe('zaman', () => {
  const b = new Date(2027, 0, 2, 9)
  it('seri bugün boşken dünden sayılır', () => {
    const g = new Set([1, 2, 3].map((n) => gunAnahtari(gunEkle(b, -n))))
    expect(seriHesapla((k) => g.has(k), b)).toBe(3)
    g.add(gunAnahtari(b))
    expect(seriHesapla((k) => g.has(k), b)).toBe(4)
    expect(seriHesapla(() => false, b)).toBe(0)
  })
  it('hedef ve vakit', () => {
    expect([0, 7, 365, 400].map(sonrakiHedef)).toEqual([3, 14, 400, 500])
    expect([4, 5, 12, 17, 22].map(vakitBul)).toEqual(['gece', 'sabah', 'ogle', 'aksam', 'gece'])
  })
})

describe('kod yardımı', () => {
  it('etiketi kapatır ve girinti verir', () => {
    expect(tamamla('HTML', '<div>', 5)).toEqual({ metin: '<div></div>', imlec: 5 })
    expect(tamamla('HTML', '<div>\n</div>', 6)).toEqual({ metin: '<div>\n  \n</div>', imlec: 8 })
    expect(tamamla('HTML', '<br>', 4).metin).toBe('<br>')
    expect(tamamla('JS', 'f())', 3)).toEqual({ metin: 'f()', imlec: 3 })
  })
  it('kodu HTML olarak çalıştırmaz', () => expect(renklendir('<img src=x onerror=y>')).not.toMatch(/<img/))
})

describe('eski uygulamadan taşıma', () => {
  const e = SORULAR.find((q) => q.eski.length)!
  const yedek = {
    progress: [
      { questionId: e.eski[0]!, status: 'mastered', completedAt: '2026-11-20T10:00:00Z' },
      { questionId: 'yok', status: 'mastered', completedAt: '2026-11-20T10:00:00Z' },
    ],
    notes: [{ questionId: e.eski[0]!, body: 'a < b', updatedAt: '2026-11-20T10:00:00Z' }],
  }
  it('mühür ve notu çevirir', () => {
    const k = eskidenCevir(yedek)
    expect(Object.values(k.muhurler)).toEqual([{ q: e.id, t: Date.parse('2026-11-20T10:00:00Z') }])
    expect(k.notlar[e.id]?.h).toBe('a &lt; b')
  })
  it('eski veritabanını okur, yoksa oluşturmaz', async () => {
    expect(await eskiVeriOku()).toBeNull()
    expect(await indexedDB.databases()).toEqual([])
    const db = await openDB('interview-os', 1, {
      upgrade(d) {
        d.createObjectStore('progress', { keyPath: 'questionId' })
        d.createObjectStore('notes', { keyPath: 'questionId' })
      },
    })
    await db.put('progress', yedek.progress[0])
    db.close()
    expect((await eskiVeriOku())?.progress).toHaveLength(1)
  })
})

describe('eşitleme', () => {
  it('şifre kuralı', () => {
    for (const s of ['kisa1', 'hepsiharf', '12345678', 'aaaaaaa1', 'ramazan123']) expect(sifreSorunu('Ramazan', s)).not.toBe('')
    for (const s of ['mavi-deniz-42', 'AB2C-9XKM-P3QR']) expect(sifreSorunu('Ramazan', s)).toBe('')
  })
  it('ad büyük küçük yazılsa da aynı kod çıkar, şifrede ayrım sürer', () => {
    expect(sifredenKod('ali', 'Mavi-42x')).toBe(sifredenKod('Ali', ' Mavi-42x '))
    expect(sifredenKod('ali', 'Mavi-42x')).not.toBe(sifredenKod('ali', 'mavi-42x'))
  })
  it('şifreli gider, aynı kodla geri gelir, yanlış kod boş döner', async () => {
    const depo = new Map<string, string>()
    vi.stubGlobal('fetch', async (u: string, o?: RequestInit) => {
      if (o?.method === 'POST') depo.set(u, String(o.body))
      return new Response(depo.get(u) ?? '')
    })
    const kod = kodUret('Ramazan')
    expect(kod).toMatch(/^RAMAZAN(-[A-Z2-9]{4}){3}$/)
    const k = bosKayit()
    k.tercih.ad = 'Ramazan'
    await yukle(kod, k)
    expect([...depo.values()].join()).not.toContain('Ramazan')
    expect(await indir(kod, true)).toEqual(k)
    expect(await indir(kod + 'x', true)).toBeNull()
    vi.unstubAllGlobals()
  })
})

describe('dock', () => {
  const yerler = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: 38 + i * 60, en: 60 }))
  const hepsi = (imlec: number) => yerler.map((y) => hedef('buyutec', imlec - y.x, y.en))
  it('imlecin altındaki nokta yerinde kalır, hiçbir simge öbürünün üstüne binmez', () => {
    for (let m = 10; m < 430; m += 3) {
      const h = hepsi(m)
      const { kay, sol, sag } = it_(yerler, h, m)
      const sira = yerler.map((y, i) => ({ sol: y.x + kay[i]! - (h[i]!.s * y.en) / 2, sag: y.x + kay[i]! + (h[i]!.s * y.en) / 2 }))
      for (let i = 1; i < sira.length; i++) expect(sira[i]!.sol).toBeGreaterThanOrEqual(sira[i - 1]!.sag - 0.01)
      const alt = yerler.findIndex((y) => Math.abs(m - y.x) <= 30)
      if (alt >= 0) expect(sira[alt]!.sol <= m + 0.01 && sira[alt]!.sag >= m - 0.01).toBe(true)
      expect(sira[0]!.sol).toBeCloseTo(8 - sol)
      expect(sira.at(-1)!.sag).toBeCloseTo(428 + sag)
    }
  })
  it('her efekt uzaktaki simgeyi rahat bırakır ve üstündekine tepki verir', () => {
    for (const e of Object.keys(DOCK) as (keyof typeof DOCK)[]) {
      expect(hedef(e, 400, 60)).toMatchObject({ s: 1, y: 0, p: 0 })
      expect(hedef(e, 0, 60).p).toBe(1)
    }
  })
  it('yaylanma takılan karelerde de hedefe oturur', () => {
    let [d, h] = [0, 0]
    for (let i = 0; i < 60; i++) [d, h] = yaylan(d, h, 1, i % 7 ? 0.016 : 0.05, 420, 0.42)
    expect(d).toBeCloseTo(1, 2)
  })
})

describe('görsel dil', () => {
  it('her konu tam bir rafta durur ve amblemi vardır', () => {
    expect(RAFLAR.flatMap(([, k]) => k).sort()).toEqual([...KONULAR].sort())
    for (const k of KONULAR) expect(amblem(k).length).toBeGreaterThan(220)
  })
  it('harita her ende taşmaz, duraklar üst üste binmez', () => {
    for (const en of [320, 376, 619, 620, 900, 1400])
      for (const n of [1, 2, 13, 24, 40]) {
        const h = haritaKur(en, n)
        expect(h.noktalar).toHaveLength(n + 2)
        expect(h.parcalar).toHaveLength(n + 1)
        h.noktalar.forEach((a, i) => {
          expect(a.x > 60 && a.x < en - 60 && a.y > 50 && a.y < h.boy - 60).toBe(true)
          for (const b of h.noktalar.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(110)
        })
      }
  })
  it('sayfa numaraları hep yedi yer tutar ve bulunulan sayfayı içerir', () => {
    expect(sayfaNolari(1, 3)).toEqual([1, 2, 3])
    for (let s = 1; s <= 57; s++) {
      const l = sayfaNolari(s, 57)
      expect(l).toHaveLength(7)
      expect(l).toContain(s)
    }
  })
})

describe('örnek soru', () => {
  it('kitaplıkta listelenmez ama bulunur, notu temizlikten değişmeden geçer', () => {
    expect(SORULAR.some((q) => q.id === ORNEK)).toBe(false)
    expect(soru(ORNEK)?.baslik).toBe('Hello world')
    expect(temizle(ORNEK_NOT)).toBe(ORNEK_NOT)
  })
})

describe('haberler', () => {
  const h = { baslik: 'A', adres: 'https://a.dev/1', kaynak: 'K', konu: ['ai'], tarih: '2027-01-01T10:00:00Z' }
  it('bozuk kayıt ve güvensiz bağlantı ekrana çıkmaz', () => {
    const kotu = [
      { ...h, adres: 'javascript:alert(1)' },
      { ...h, adres: 'http://a.dev' },
      { ...h, tarih: 'dün' },
      { ...h, konu: ['toString'] },
      null,
      {},
    ]
    expect(haberOku({ guncel: h.tarih, haberler: [...kotu, h] })?.liste.map((x) => x.adres)).toEqual([h.adres])
    for (const x of [null, [], {}, { haberler: 'x' }, { haberler: kotu }]) expect(haberOku(x)).toBeNull()
  })
  it('öne çıkanlar ayrı konulardan seçilir, konu yetmezse sıradakiyle dolar', () => {
    const l = haberOku({ haberler: ['ai', 'ai', 'dil', 'ai'].map((k, i) => ({ ...h, adres: `https://a.dev/${i}`, konu: [k] })) })!.liste
    expect(oneCikan(l).map((x) => x.adres.at(-1))).toEqual(['0', '2', '1', '3'])
    expect(oneCikan(l, 2).map((x) => x.adres.at(-1))).toEqual(['0', '2'])
  })
})
