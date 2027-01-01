import { computed, ref, watchEffect } from 'vue'
import { vakitBul } from '@/alan/zaman'
import { useKayit } from './kayit'

const saatBasi = ref(new Date())
const sistemKoyu = ref(false)
export const simdi = saatBasi

/** Palet, yüzey, yazı, açık/koyu ve günün vaktini <html> üstüne yazar. CSS gerisini halleder. */
export function useGorunum() {
  const { k } = useKayit()
  const vakit = computed(() => (k.tercih.vakit === 'oto' ? vakitBul(saatBasi.value.getHours()) : k.tercih.vakit))
  const koyu = computed(() => k.tercih.gorunum === 'koyu' || (k.tercih.gorunum === 'sistem' && sistemKoyu.value))
  return { vakit, koyu }
}
export function gorunumuBaslat() {
  const mq = matchMedia('(prefers-color-scheme: dark)')
  sistemKoyu.value = mq.matches
  mq.addEventListener('change', (e) => (sistemKoyu.value = e.matches))
  setInterval(() => (saatBasi.value = new Date()), 5000)
  const { k } = useKayit()
  const { vakit, koyu } = useGorunum()
  watchEffect(() => {
    const h = document.documentElement
    h.dataset.palette = k.tercih.palet
    h.dataset.yuzey = k.tercih.yuzey
    h.dataset.yazi = k.tercih.yazi
    h.dataset.boy = k.tercih.boy
    h.dataset.vakit = vakit.value
    h.classList.toggle('dark', koyu.value)
    h.style.colorScheme = koyu.value ? 'dark' : 'light'
  })
}
