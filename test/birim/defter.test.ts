import { describe, expect, it } from 'vitest'
import { defterOku, etiketYolu, gorunur, metinDuzelt, metinSorunu, sirala, tepkiVer, type Satir } from '@/alan/defter'
import { kotuMu } from '@/alan/suzgec'

const simdi = 1_800_000_000_000
const s = (n: number, d: Partial<Satir> = {}): Satir => ({
  i: `satir${n}`,
  a: 'Ada',
  m: 'Selam.',
  e: [],
  z: simdi - n * 1000,
  o: [0, 0, 0, 0, 0],
  ...d,
})
const oku = (...l: unknown[]) => defterOku(JSON.stringify({ l }), simdi)

describe('hatıra defteri', () => {
  it('yazı sadeleşir: cümle başı büyük, gerisi küçük, özel karakter yok', () => {
    expect(metinDuzelt('  SELAM   herkese!!! bugün REACT çözdüm :) 🎉 <b>', 'tr')).toBe('Selam herkese! Bugün react çözdüm b')
    expect(metinDuzelt('iyi çalışmalar', 'tr')).toBe('İyi çalışmalar')
    expect(metinDuzelt('I LIKE IT', 'en')).toBe('I like it')
  })
  it('boş, uzun, bağlantılı ve kaba yazı gönderilmez', () => {
    for (const m of ['', '!!', 'a'.repeat(91), 'Gel ornek.com', 'Siktir git']) expect(metinSorunu(m), m).not.toBe('')
    expect(metinSorunu('Kolay gelsin. Yarın mülakatım var')).toBe('')
  })
  it('uzaktan gelen satıra güvenilmez', () => {
    const kotu = [
      null,
      s(1, { m: '<img src=x>' }),
      s(1, { a: 'Ada Lovelace' }),
      s(1, { a: 'amk' }),
      s(1, { z: simdi + 3_600_000 }),
      s(1, { i: '../x' }),
      s(1, { e: [{ t: 'linkedin', d: 'a/../b"' }] }),
      s(1, { e: [{ t: 'toString' as 'x', d: 'ada' }] }),
      s(1, { e: [{ t: 'soru', d: 'olmayan-soru' }] }),
    ]
    expect(oku(...kotu, s(2))).toEqual([s(2)])
    expect(oku(s(3, { o: [-4, 1e9, 'x' as unknown as number] }))[0]!.o).toEqual([0, 9999, 0, 0, 0])
    for (const x of ['', 'bozuk', '[]', '{"l":3}']) expect(defterOku(x)).toEqual([])
  })
  it('yirmi satır kalır, en eskisi düşer, aynı satır bir kez görünür', () => {
    const l = sirala([...Array.from({ length: 24 }, (_, i) => s(i)), s(0, { m: 'Eski.' })])
    expect([l.length, l[0]!.i, l[0]!.m, l.at(-1)!.i]).toEqual([20, 'satir0', 'Selam.', 'satir19'])
  })
  it('tepki tektir: değişir ya da geri alınır', () => {
    expect(tepkiVer([0, 0, 0, 0, 0], undefined, 0)).toEqual([[1, 0, 0, 0, 0], 0])
    expect(tepkiVer([1, 0, 0, 0, 0], 0, 2)).toEqual([[0, 0, 1, 0, 0], 2])
    expect(tepkiVer([1, 0, 0, 0, 0], 0, 0)).toEqual([[0, 0, 0, 0, 0], undefined])
    expect([gorunur(s(1)), gorunur(s(1, { o: [0, 3, 0, 0, 2] }))]).toEqual([true, false])
  })
  it('etiketler doğru yere götürür', () => {
    expect(etiketYolu({ t: 'linkedin', d: 'ramazandogna' })).toBe('https://www.linkedin.com/in/ramazandogna')
    expect(etiketYolu({ t: 'yer', d: 'haberler' })).toBe('/haberler')
  })
  it('kötü söz her kılığıyla yakalanır, benzeyen temiz söz geçer', () => {
    for (const m of [
      'siktir git',
      'S.İ.K.T.İ.R',
      's i k t i r',
      'siiiktir',
      '$iktir',
      '0r0spu',
      'amk ya',
      'bu ne AMK',
      'orospuçocuğu',
      'fuuuck',
      'sh1t',
      'salak mısın',
      'şerefsizler',
      'göt',
      'merhaba,siktir',
      'geri zekalı',
      'hassiktir',
      'piçler',
      'SIKTIR',
    ])
      expect(kotuMu(m), m).toBe(true)
    for (const m of [
      'Mülakatım sıkıntılı geçti ama öğrendim',
      'Sıkça soruyorlar',
      'Sıkıldım ama devam',
      'Anne ve babama selam',
      'Götürdüm bile',
      'gotik yazı tipi',
      'a b c d',
      'Picture this',
      'I picked Rust',
      'Assassin’s class pass',
      'Event loop’u sonunda anladım!',
      'Boks maçı',
      'Bugün 3 soru çözdüm',
      'Sıkı çalış',
      'klasik bir soru',
      'fiziksel',
      'I got it',
      'great book',
      'Bu pic güzel',
      'SIKI ÇALIŞ',
      'şık çözüm',
      'sikinti yok',
      'şikayetim yok',
      'class fuse',
    ])
      expect(kotuMu(m), m).toBe(false)
  })
})
