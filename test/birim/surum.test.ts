import { describe, expect, it } from 'vitest'
import { ates, enUzunSeri } from '@/alan/zaman'
import surumler from '../../content/surumler.json'
import paket from '../../package.json'
import degisiklikler from '../../CHANGELOG.md?raw'
// @ts-expect-error betiğin tip dosyası yok
import { metin } from '../../scripts/surum-yaz.mjs'

describe('sürüm', () => {
  it('uygulamanın, notların ve CHANGELOG dosyasının sürümü aynıdır', () => {
    expect(surumler[0]!.no).toBe(paket.version)
    expect(degisiklikler).toBe(metin)
  })
  it('sürümler yeniden eskiye gider, her notun iki dili var', () => {
    const nolar = surumler.map((s) => s.no.split('.').reduce((a, n) => a * 1000 + Number(n), 0))
    expect(nolar).toEqual([...nolar].sort((a, b) => b - a))
    for (const s of surumler) {
      expect(s.ad.filter(Boolean)).toHaveLength(2)
      for (const [tur, ...m] of s.notlar) {
        expect(['yeni', 'iyilestirme', 'duzeltme', 'kaldirildi']).toContain(tur)
        expect(m.filter(Boolean)).toHaveLength(2)
      }
    }
  })
})
describe('seri', () => {
  it('en uzun seri ay sonunu ve boşluğu bilir', () => {
    expect(enUzunSeri([])).toBe(0)
    expect(enUzunSeri(['2026-03-02', '2026-02-28', '2026-03-01', '2026-03-09', '2026-03-10'])).toBe(3)
  })
  it('ateş hedefte büyür, halka hedefe kadar dolar', () => {
    expect([0, 1, 3, 7, 50, 365, 900].map((n) => ates(n).basamak)).toEqual([0, 1, 2, 3, 6, 9, 9])
    expect(ates(5).oran).toBe(0.5)
    for (const n of [0, 2, 29, 364, 365, 399, 400, 1234]) {
      expect(ates(n).oran).toBeGreaterThanOrEqual(0)
      expect(ates(n).oran).toBeLessThan(1)
    }
  })
})
