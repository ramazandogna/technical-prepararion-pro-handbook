import { onBeforeUnmount, ref, watch, type Ref } from 'vue'

/** Ögenin iç ölçüsü. Değişiklik bir sonraki karede yazılır, yoksa ölçüm kendini yeniden tetikler. */
export function olcu(oge: Ref<HTMLElement | undefined>, ilk: { en: number; boy: number }) {
  const o = ref(ilk)
  let kare = 0
  const izle = new ResizeObserver(([e]) => {
    cancelAnimationFrame(kare)
    kare = requestAnimationFrame(() => (o.value = { en: e!.contentRect.width, boy: e!.contentRect.height }))
  })
  watch(oge, (e) => (izle.disconnect(), e && izle.observe(e)), { flush: 'post' })
  onBeforeUnmount(() => (izle.disconnect(), cancelAnimationFrame(kare)))
  return o
}
