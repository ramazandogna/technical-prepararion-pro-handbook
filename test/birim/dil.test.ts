import { describe, expect, it } from 'vitest'
import { doldur } from '@/alan/dil'
import { EN } from '@/alan/sozluk'
import { SORULAR } from '@/alan/sorular'
import basliklar from '../../content/basliklar-en.json'

/** Kaynakta t('…') ile geçen bütün Türkçe metinler */
function anahtarlar(): string[] {
  const kaynak = import.meta.glob<string>(['/src/**/*.{vue,ts}', '!/src/alan/{dil,sozluk}.ts'], {
    query: '?raw',
    import: 'default',
    eager: true,
  })
  const hepsi = new Set<string>()
  for (const metin of Object.values(kaynak))
    for (const m of metin.matchAll(/(?<![\w$.])t\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g))
      hepsi.add((m[1] ?? m[2])!.replace(/\\(['"\\])/g, '$1'))
  return [...hepsi].sort()
}

describe('dil', () => {
  it('kaynaktaki her metnin İngilizcesi var, sözlükte artık metin yok', () => {
    const kaynak = anahtarlar()
    expect(kaynak.length).toBeGreaterThan(600)
    expect(Object.keys(EN).sort()).toEqual(kaynak)
  })
  it('çevirilerde aynı boşluklar doldurulur', () => {
    const sayilar = (m: string) => [...new Set([...m.matchAll(/\{(\d)/g)].map((x) => x[1]))].sort().join()
    for (const [tr, en] of Object.entries(EN)) expect(sayilar(en), tr).toBe(sayilar(tr))
  })
  it('tekil, çoğul ve ayırt edici', () => {
    expect(doldur('{0} {0|question|questions}', [1])).toBe('1 question')
    expect(doldur('{0} {0|question|questions}', [5])).toBe('5 questions')
    expect(doldur('Ara#ay', [])).toBe('Ara')
  })
  it('her sorunun İngilizce başlığı var', () => {
    expect(Object.keys(basliklar).sort()).toEqual(SORULAR.map((q) => q.id).sort())
  })
})
