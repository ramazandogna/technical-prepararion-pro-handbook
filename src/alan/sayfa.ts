/** Gösterilecek sayfa numaraları. 0 üç noktadır. Uzunluk sabit kalır ki düğmeler yerinden oynamasın. */
export function sayfaNolari(simdi: number, son: number): number[] {
  if (son <= 7) return Array.from({ length: son }, (_, i) => i + 1)
  if (simdi <= 4) return [1, 2, 3, 4, 5, 0, son]
  if (simdi >= son - 3) return [1, 0, son - 4, son - 3, son - 2, son - 1, son]
  return [1, 0, simdi - 1, simdi, simdi + 1, 0, son]
}
