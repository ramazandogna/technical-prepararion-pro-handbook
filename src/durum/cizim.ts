import { openDB, type DBSchema } from 'idb'

/** Çizimler büyüyebildiği için ayrı depoda, yalnızca bu cihazda durur. Nokta: x, y (genişliğe oranla), basınç. */
export type Cizgi = [number, number, number][]
interface Db extends DBSchema {
  cizim: { key: string; value: Cizgi[] }
}
const ac = () => openDB<Db>('temrin', 1, { upgrade: (d) => void d.createObjectStore('cizim') })
export async function cizimOku(q: string): Promise<Cizgi[]> {
  try {
    return (await (await ac()).get('cizim', q)) ?? []
  } catch {
    return []
  }
}
export async function cizimYaz(q: string, c: Cizgi[]) {
  const d = await ac()
  if (c.length) await d.put('cizim', c, q)
  else await d.delete('cizim', q)
}
export async function cizimleriSil() {
  try {
    await (await ac()).clear('cizim')
  } catch {
    /* depo yoksa silinecek bir şey de yok */
  }
}
